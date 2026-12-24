"""
Fetch a range of contract announcements and store them for the current embedding model.

    python -m app.services.backfill --from 2025-02-01 --dry-run
    python -m app.services.backfill --from 2025-02-01

A dry run needs no keys: it reads the pages and counts what would be stored.
Stored records keep the same ids, so running a week twice replaces it.
"""
import argparse
import asyncio
import sys
from datetime import date, timedelta

from app.routes.contracts import process_contract_embeddings


def weeks(start: date, end: date):
    while start <= end:
        yield start, min(start + timedelta(days=6), end)
        start += timedelta(days=7)


async def backfill(start: date, end: date, dry_run: bool) -> int:
    pages = records = characters = 0
    problems = []
    for first, last in weeks(start, end):
        result = await process_contract_embeddings(first, last, dry_run)
        stats = result.get("stats", {})
        if result["status"] != "success" or stats["errors"] or stats["not_stored"]:
            reason = result.get("message") or f"{stats['errors']} errors, {stats['not_stored']} records not stored"
            print(f"Stopped at {first}: {reason}")
            print(f"Earlier weeks are done. Continue with --from {first} --to {end}")
            return 1
        print(f"{first} to {last}: {stats['successfully_processed']} pages, {stats['records']} records")
        pages += stats["successfully_processed"]
        records += stats["records"]
        characters += stats["characters"]
        problems += result["problems"]

    # About four characters to a token
    print(f"{'Would store' if dry_run else 'Stored'} {records} records from {pages} pages, about {characters // 4:,} tokens.")
    if problems:
        print(f"Check these {len(problems)} before relying on the result:")
        for problem in problems:
            print(f"  {problem}")
    return 1 if problems or not records else 0


def main():
    parser = argparse.ArgumentParser(description="Store past contract announcements for the current embedding model")
    parser.add_argument("--from", dest="start", type=date.fromisoformat, required=True, metavar="YYYY-MM-DD")
    parser.add_argument("--to", dest="end", type=date.fromisoformat, default=date.today() - timedelta(days=1), metavar="YYYY-MM-DD")
    parser.add_argument("--dry-run", action="store_true", help="read and count only, no keys needed")
    args = parser.parse_args()
    if args.start > args.end:
        parser.error("--from must not be after --to")
    sys.exit(asyncio.run(backfill(args.start, args.end, args.dry_run)))


if __name__ == "__main__":
    main()
