import asyncio
import threading
from types import SimpleNamespace

import pytest

from app.services import embeddings


def fake_gemini(monkeypatch):
    async def embed_content(**kwargs):
        return SimpleNamespace(embeddings=[SimpleNamespace(values=[0.1])])

    models = SimpleNamespace(embed_content=embed_content)
    monkeypatch.setattr(embeddings, "gemini_client", lambda: SimpleNamespace(aio=SimpleNamespace(models=models)))


def test_a_slow_index_does_not_hold_up_other_searches(monkeypatch):
    # Every query waits until all three have arrived, so running them one by one would time out
    together = threading.Barrier(3, timeout=5)

    def query(**kwargs):
        assert kwargs["timeout"]
        together.wait()
        return SimpleNamespace(matches=[SimpleNamespace(metadata={}, score=1)])

    fake_gemini(monkeypatch)
    monkeypatch.setattr(embeddings, "pinecone_index", lambda: SimpleNamespace(query=query))

    async def search_together():
        return await asyncio.gather(*[embeddings.search_with_gemini("navy") for _ in range(3)])

    assert len(asyncio.run(search_together())) == 3


def test_gives_up_when_the_index_cannot_be_found(monkeypatch):
    released = threading.Event()
    fake_gemini(monkeypatch)
    monkeypatch.setattr(embeddings, "pinecone_index", lambda: released.wait(5))
    monkeypatch.setattr(embeddings, "CONNECT_TIMEOUT_SECONDS", 0.05)

    async def search():
        try:
            await embeddings.search_with_gemini("navy")
        finally:
            released.set()

    with pytest.raises(TimeoutError):
        asyncio.run(search())
