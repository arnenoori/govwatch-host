import time
from collections import deque
from ipaddress import ip_address, ip_network

from fastapi import Request


def client_address(request: Request) -> str:
    """
    The visitor's address. Render sits behind Cloudflare, which sets
    cf-connecting-ip itself, so a visitor cannot fake it there.
    """
    address = request.headers.get("cf-connecting-ip") or (request.client.host if request.client else "")
    try:
        # One home or phone gets a whole /64 of IPv6 addresses, so count those as one visitor
        if ip_address(address).version == 6:
            return str(ip_network(f"{address}/64", strict=False))
    except ValueError:
        pass
    return address


class RateLimiter:
    """
    Counts requests per key over a sliding window, in memory.
    The server runs as one process, so no shared store is needed.
    """

    def __init__(self, limit: int, window_seconds: float):
        self.limit = limit
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = {}

    def has_room(self, key: str, now: float | None = None) -> bool:
        cutoff = (time.monotonic() if now is None else now) - self.window_seconds
        # Forget addresses whose last request has left the window
        for old in [k for k, hits in self._hits.items() if hits[-1] <= cutoff]:
            del self._hits[old]

        hits = self._hits.get(key, deque())
        while hits and hits[0] <= cutoff:
            hits.popleft()
        return len(hits) < self.limit

    def record(self, key: str, now: float | None = None) -> None:
        self._hits.setdefault(key, deque()).append(time.monotonic() if now is None else now)
