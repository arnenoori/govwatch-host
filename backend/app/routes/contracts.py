from fastapi import APIRouter, HTTPException, Request
from typing import List, Dict, Any
from datetime import date, timedelta
import requests
import re
from bs4 import BeautifulSoup
import logging
from app.services.scraper import ContractScraper, REQUEST_TIMEOUT_SECONDS
from app.services.embeddings import generate_embeddings, search_with_gemini, split_text
from app.services.rate_limit import RateLimiter, client_address

# Optional: Import your vector embedding service
# from app.services.embeddings import generate_embeddings

router = APIRouter(
    prefix="/contracts",
    tags=["contracts"]
)

logger = logging.getLogger(__name__)

MIN_QUERY_LENGTH = 3
MAX_QUERY_LENGTH = 500

# Every search costs two Gemini calls
per_address_limit = RateLimiter(limit=10, window_seconds=60)
total_limit = RateLimiter(limit=60, window_seconds=60)

async def process_contract_embeddings(start_date: date | None = None, end_date: date | None = None, dry_run: bool = False):
    """
    Process contracts and generate embeddings for a range of days, by default the last week.
    A dry run reads and splits the pages but calls neither Gemini nor Pinecone.
    """
    try:
        # Default date range (yesterday to 7 days ago)
        end_date = end_date or date.today() - timedelta(days=1)
        start_date = start_date or end_date - timedelta(days=6)
        
        # Format dates for URL
        start_date_str = start_date.strftime("%Y-%m-%d")
        end_date_str = end_date.strftime("%Y-%m-%d")

        # Construct URL
        url = f"https://www.defense.gov/News/Contracts/StartDate/{start_date_str}/EndDate/{end_date_str}/"

        print(url)
        
        logger.info(f"Processing contracts from {url} for embeddings")

        headers = {
            'User-Agent': 'Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Mobile Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1',
        }
        
        # Fetch the contracts listing page
        response = requests.get(url, headers=headers, timeout=REQUEST_TIMEOUT_SECONDS)
        if response.status_code != 200:
            logger.error(f"Failed to retrieve contracts listing. Status code: {response.status_code}")
            return {"status": "error", "message": f"Failed to retrieve contracts listing. Status code: {response.status_code}"}
        
        # Parse the page to find contract links
        soup = BeautifulSoup(response.text, 'html.parser')
        contract_links = []

        for elem in soup.find_all("listing-titles-only"):
            # Try to get the absolute URL attribute first
            url = elem.get("article-url-or-link-absolute")
            # Fallback to relative URL if needed
            if not url:
                url = elem.get("article-url-or-link")
                if url and not url.startswith("http"):
                    url = f"https://www.defense.gov{url}"
            
            # Extract the publish date for constructing the title if needed
            publish_date = elem.get("publish-date-ap", "").strip()
            # Sometimes article-title may be empty for contracts, so we build a title
            title = elem.get("article-title", "").strip()
            if not title and publish_date:
                title = f"Contracts For {publish_date}"
            
            if url:
                print(f"Found contract: {title} at {url}")
                contract_links.append(url)


        logger.info(f"Processing {len(contract_links)} contracts for embeddings")

        # Debug output if no contracts found
        if not contract_links:
            logger.error("No contracts found. HTML structure:")
            html_sample = soup.prettify()  # Print the whole HTML (or part of it)
            with open("debug_html_sample.html", "w", encoding="utf-8") as f:
                f.write(html_sample)
            print("HTML structure saved to debug_html_sample.html")

            # Look for any links that might be contract related
            all_links = soup.find_all("a")
            contract_related = [link for link in all_links if "contract" in link.get("href", "").lower()]
            print(f"Found {len(contract_related)} potentially contract-related links:")
            for link in contract_related[:5]:
                print(f"  - {link.get('href')}: {link.get_text(strip=True)}")
        
        # Initialize scraper
        scraper = ContractScraper()
        
        # Process each contract
        contract_data = []
        problems = []
        processed_count = 0
        error_count = 0
        
        for url in contract_links:
            try:
                # Scrape the contract
                contract_info = scraper.scrape(url)
                
                # A page can load and still not hold a readable announcement
                if "error" not in contract_info:
                    if not any(text.strip() for text in contract_info["sections"].values()):
                        problems.append(f"No contracts could be read on {url}")
                    elif contract_info["date"] == "Unknown Date":
                        problems.append(f"No date could be read on {url}")

                # Add to our collection
                contract_data.append({
                    "url": url,
                    "date": contract_info["date"],
                    "sections": contract_info["sections"]
                })
                
                logger.info(f"Successfully processed contract: {url}")
                processed_count += 1
                
            except Exception as e:
                logger.error(f"Error processing contract {url}: {str(e)}")
                error_count += 1
        
        # No weekday goes by without an announcement, apart from a few holidays
        days = [start_date + timedelta(days=n) for n in range((end_date - start_date).days + 1)]
        if not contract_links and any(day.weekday() < 5 for day in days):
            problems.append(f"No announcements were listed from {start_date_str} to {end_date_str}")

        records = [piece for contract in contract_data for text in contract["sections"].values() for piece in split_text(text)]
        embedding_stats = {"successful_embeddings": 0, "failed_embeddings": 0}

        # Generate and store embeddings
        if contract_data and not dry_run:
            try:
                embedding_stats = await generate_embeddings(contract_data)
                logger.info(f"Embedding stats: {embedding_stats}")
            except Exception as e:
                logger.error(f"Error generating embeddings: {str(e)}")
                error_count += 1
        
        logger.info(f"Completed processing {len(contract_data)} contracts for embeddings")
        
        return {
            "status": "success",
            "date_range": {
                "start_date": start_date_str,
                "end_date": end_date_str
            },
            "problems": problems,
            "stats": {
                "total_links_found": len(contract_links),
                "successfully_processed": processed_count,
                "errors": error_count,
                "records": len(records),
                "characters": sum(len(text) for text in records),
                "stored": embedding_stats["successful_embeddings"],
                "not_stored": embedding_stats["failed_embeddings"]
            }
        }
        
    except Exception as e:
        error_msg = f"Error in contract embedding process: {str(e)}"
        logger.error(error_msg)
        return {"status": "error", "message": error_msg}

@router.post("/search")
async def search_contracts(query: str, request: Request):
    """
    Search for contracts using a natural language query
    
    Args:
        query: The search query
        
    Returns:
        Dict: Response containing the answer and sources
    """
    query = query.strip()
    if len(query) < MIN_QUERY_LENGTH:
        raise HTTPException(status_code=400, detail=f"Ask a question of at least {MIN_QUERY_LENGTH} characters.")
    if len(query) > MAX_QUERY_LENGTH:
        raise HTTPException(status_code=400, detail=f"Keep the question under {MAX_QUERY_LENGTH} characters.")

    # Record only when both have room, so a busy minute does not use up a visitor's own searches
    address = client_address(request)
    if not per_address_limit.has_room(address) or not total_limit.has_room("all"):
        raise HTTPException(status_code=429, detail="Too many searches in a short time. Wait a minute and try again.")
    per_address_limit.record(address)
    total_limit.record("all")

    try:
        return await search_with_gemini(query)
    except Exception:
        logger.exception("Error searching contracts")
        raise HTTPException(status_code=503, detail="Search is not available right now.")
