import asyncio
from datetime import date
from types import SimpleNamespace

import pytest
import requests

from app.config import EMBEDDING_DIMENSIONS, EMBEDDING_MODEL, PINECONE_NAMESPACE
from app.services import embeddings
from app.services.backfill import backfill, weeks

LISTING = '<listing-titles-only article-url-or-link-absolute="https://www.defense.gov/Article/{0}/"></listing-titles-only>'
PAGE = ('<h1 class="maintitle">Contracts For Feb. 24, 2025</h1><div class="body">'
        '<p style="text-align: center"><strong>NAVY</strong></p><p>Envision Technology, $249,000,000.</p></div>')


@pytest.fixture
def site(monkeypatch):
    def get(url, **kwargs):
        if site.down:
            return SimpleNamespace(status_code=403, text="")
        if site.replies:
            return SimpleNamespace(status_code=200, text=site.replies.pop(0))
        text = LISTING.format(url.split("StartDate/")[1][:10]) if "StartDate" in url else PAGE
        return SimpleNamespace(status_code=200, text=text)

    site = SimpleNamespace(down=False, replies=[])
    monkeypatch.setattr(requests, "get", get)
    return site


@pytest.fixture
def services(monkeypatch):
    calls = SimpleNamespace(embedded=[], stored=[])

    async def embed_content(**kwargs):
        calls.embedded.append(kwargs)
        return SimpleNamespace(embeddings=[SimpleNamespace(values=[0.1])])

    index = SimpleNamespace(upsert=lambda **kwargs: calls.stored.append(kwargs))
    monkeypatch.setattr(embeddings, "pinecone_index", lambda: index)
    monkeypatch.setattr(embeddings, "gemini_client",
                        lambda: SimpleNamespace(aio=SimpleNamespace(models=SimpleNamespace(embed_content=embed_content))))
    return calls


def run(dry_run, start=date(2025, 2, 1), end=date(2025, 2, 10)):
    return asyncio.run(backfill(start, end, dry_run))


def test_weeks_cover_every_day_once():
    assert list(weeks(date(2025, 2, 1), date(2025, 2, 10))) == [
        (date(2025, 2, 1), date(2025, 2, 7)), (date(2025, 2, 8), date(2025, 2, 10))]


def test_dry_run_stores_nothing(site, services, capsys):
    assert run(dry_run=True) == 0
    assert services.embedded == services.stored == []
    assert "Would store 2 records from 2 pages" in capsys.readouterr().out


def test_stores_in_the_new_namespace(site, services):
    assert run(dry_run=False) == 0
    assert [call["namespace"] for call in services.stored] == [PINECONE_NAMESPACE] * 2
    first = services.embedded[0]
    assert first["model"] == EMBEDDING_MODEL
    assert first["config"].output_dimensionality == EMBEDDING_DIMENSIONS
    assert first["contents"] == "title: NAVY | text: Envision Technology, $249,000,000."


def test_stops_when_the_site_refuses(site, services, capsys):
    site.down = True
    assert run(dry_run=True) == 1
    assert "Continue with --from 2025-02-01 --to 2025-02-10" in capsys.readouterr().out


@pytest.mark.parametrize("replies, problem", [
    (["<h1>Access Denied</h1>"], "No announcements were listed from 2025-02-01 to 2025-02-07"),
    ([LISTING.format("a"), "<h1>Access Denied</h1>"], "No contracts could be read on https://www.defense.gov/Article/a/"),
    ([LISTING.format("a"), PAGE.replace("Feb.", "Fxb.")], "No date could be read on https://www.defense.gov/Article/a/"),
])
def test_unreadable_pages_are_not_called_a_success(site, services, capsys, replies, problem, tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)  # an empty listing is saved to a file for a closer look
    site.replies = replies
    assert run(dry_run=True) == 1
    assert problem in capsys.readouterr().out


def test_a_long_section_is_stored_whole(site, services):
    words = " ".join(f"word{n}" for n in range(8000))
    site.replies = [LISTING.format("a"), PAGE.replace("Envision Technology, $249,000,000.", words).replace("NAVY", "NAVY\u00a0YARD")]
    assert run(dry_run=False, end=date(2025, 2, 7)) == 0
    pieces = [call["contents"].split("| text: ")[1] for call in services.embedded]
    assert len(pieces) == 3 and " ".join(pieces) == words
    assert [vector["id"] for vector in services.stored[0]["vectors"]] == ["a_NAVY_YARD", "a_NAVY_YARD_2", "a_NAVY_YARD_3"]
