import pytest
import requests
from bs4 import BeautifulSoup

from app.services.scraper import ContractScraper


def scraper_for(html):
    scraper = ContractScraper()
    scraper.soup = BeautifulSoup(html, "html.parser")
    return scraper


@pytest.mark.parametrize("title, expected", [
    ("Contracts For Feb. 24, 2025", "2025-02-24"),
    ("Contracts For Sept. 4, 2025", "2025-09-04"),
    ("Contracts for Sept 4, 2025", "2025-09-04"),
    ("Contracts For September 4, 2025", "2025-09-04"),
    ("Contracts For March 14, 2025", "2025-03-14"),
])
def test_reads_the_date(title, expected):
    assert scraper_for(f'<h1 class="maintitle">{title}</h1>').extract_contract_date() == expected


def test_keeps_text_from_a_repeated_heading():
    heading = '<p style="text-align: center"><strong>{}</strong></p>'
    html = ('<div class="body">' + heading.format("NAVY") + "<p>First.</p>" + heading.format("ARMY").replace(": ", ":")
            + "<p>Second.</p>" + heading.format("NAVY") + "<p>Third.</p></div>")
    assert scraper_for(html).extract_sections() == {"NAVY": "First. Third.", "ARMY": "Second."}


def test_gives_up_on_a_page_that_never_answers(monkeypatch):
    def no_answer(url, timeout=None, **kwargs):
        assert timeout
        raise requests.Timeout

    monkeypatch.setattr(requests, "get", no_answer)
    assert ContractScraper().scrape("https://www.defense.gov/x") == {"error": "Failed to fetch page"}
