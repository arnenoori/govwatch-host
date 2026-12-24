"""Store the last week of contract announcements: python -m app.services.run_embeddings"""
import asyncio
import sys
from datetime import date, timedelta

from app.services.backfill import backfill

if __name__ == "__main__":
    yesterday = date.today() - timedelta(days=1)
    sys.exit(asyncio.run(backfill(yesterday - timedelta(days=6), yesterday, dry_run=False)))
