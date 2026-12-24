import asyncio
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from types import SimpleNamespace

import pytest
from google import genai

from app.services import embeddings


def test_an_empty_store_is_an_error_not_an_answer(monkeypatch):
    async def embed(text):
        return [0.1]

    index = SimpleNamespace(query=lambda **kwargs: SimpleNamespace(matches=[]))
    monkeypatch.setattr(embeddings, "generate_gemini_embedding", embed)
    monkeypatch.setattr(embeddings, "initialize_pinecone", lambda: index)
    with pytest.raises(RuntimeError, match="Nothing is stored"):
        asyncio.run(embeddings.search_with_gemini("navy"))


def test_storing_waits_when_gemini_is_busy(monkeypatch):
    replies = [429, 200]

    class Gemini(BaseHTTPRequestHandler):
        def do_POST(self):
            self.rfile.read(int(self.headers["content-length"]))
            body = b'{"embeddings": [{"values": [0.5]}], "embedding": {"values": [0.5]}}'
            self.send_response(replies.pop(0))
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *args):
            pass

    server = HTTPServer(("127.0.0.1", 0), Gemini)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    client = genai.Client(api_key="test", http_options={"base_url": f"http://127.0.0.1:{server.server_port}"})
    monkeypatch.setattr(embeddings, "gemini_client", lambda: client)
    monkeypatch.setattr(embeddings.STORE_RETRIES.retry_options, "initial_delay", 0.01)
    monkeypatch.setattr(embeddings.STORE_RETRIES.retry_options, "jitter", 0)
    try:
        assert asyncio.run(embeddings.generate_gemini_embedding("text", embeddings.STORE_RETRIES)) == [0.5]
    finally:
        server.shutdown()
    assert replies == []
