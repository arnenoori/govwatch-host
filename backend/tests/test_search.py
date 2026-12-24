import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.routes import contracts
from app.services.rate_limit import RateLimiter

ANSWER = {"answer": "Navy, $43,500,000", "sources": []}


@pytest.fixture
def client(monkeypatch):
    async def search(query):
        return ANSWER

    monkeypatch.setattr(contracts, "search_with_gemini", search)
    monkeypatch.setattr(contracts, "per_address_limit", RateLimiter(10, 60))
    monkeypatch.setattr(contracts, "total_limit", RateLimiter(60, 60))
    return TestClient(app)


def ask(client, query="navy ships", **kwargs):
    return client.post("/contracts/search", params={"query": query}, **kwargs)


def test_answers_a_question(client):
    response = ask(client)
    assert response.status_code == 200
    assert response.json() == ANSWER


@pytest.mark.parametrize("query, status", [("ab", 400), ("  a  ", 400), ("a" * 500, 200), ("a" * 501, 400)])
def test_question_length(client, query, status):
    assert ask(client, query).status_code == status


def test_failure_hides_the_cause(client, monkeypatch):
    async def broken(query):
        raise RuntimeError("secret detail")

    monkeypatch.setattr(contracts, "search_with_gemini", broken)
    response = ask(client)
    assert response.status_code == 503
    assert "secret detail" not in response.text


def test_limit_is_per_address(client):
    first = {"cf-connecting-ip": "203.0.113.1"}
    assert [ask(client, headers=first).status_code for _ in range(11)] == [200] * 10 + [429]
    assert ask(client, headers={"cf-connecting-ip": "203.0.113.2"}).status_code == 200


def test_one_ipv6_network_counts_as_one_visitor(client):
    codes = [ask(client, headers={"cf-connecting-ip": f"2001:db8::{n:x}"}).status_code for n in range(1, 12)]
    assert codes == [200] * 10 + [429]
    assert ask(client, headers={"cf-connecting-ip": "2001:db8:0:1::1"}).status_code == 200


def test_a_busy_server_does_not_use_up_a_visitors_searches(client, monkeypatch):
    monkeypatch.setattr(contracts, "total_limit", RateLimiter(0, 60))
    assert [ask(client).status_code for _ in range(10)] == [429] * 10
    monkeypatch.setattr(contracts, "total_limit", RateLimiter(60, 60))
    assert ask(client).status_code == 200


def test_limit_ends_with_the_window():
    limiter = RateLimiter(limit=2, window_seconds=60)
    limiter.record("a", now=0)
    limiter.record("a", now=30)
    assert not limiter.has_room("a", now=59)
    assert limiter.has_room("a", now=60)


def test_scraping_cannot_be_started_from_outside(client):
    assert client.get("/contracts/test/process-embeddings").status_code == 404
