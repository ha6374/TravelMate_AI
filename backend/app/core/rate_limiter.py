import time
from collections import defaultdict
from threading import Lock
from typing import Dict, List, Tuple
from fastapi import HTTPException, status

class InMemoryRateLimiter:
    """
    Thread-safe sliding-window rate limiter for sensitive endpoints
    such as /login, /forgot-password, /verify-otp, and /resend-otp.
    """
    def __init__(self):
        self._records: Dict[str, List[float]] = defaultdict(list)
        self._lock = Lock()

    def is_allowed(self, key: str, max_attempts: int, window_seconds: int) -> Tuple[bool, int]:
        """
        Checks if the request under `key` is allowed within `window_seconds`.
        Returns (is_allowed: bool, retry_after_seconds: int).
        """
        now = time.time()
        with self._lock:
            # Purge timestamps outside the active window
            valid_timestamps = [t for t in self._records[key] if now - t < window_seconds]
            self._records[key] = valid_timestamps

            if len(valid_timestamps) >= max_attempts:
                oldest = valid_timestamps[0]
                retry_after = max(1, int(window_seconds - (now - oldest)))
                return False, retry_after

            self._records[key].append(now)
            return True, 0

    def enforce(self, key: str, max_attempts: int, window_seconds: int, action_name: str = "requests"):
        allowed, retry_after = self.is_allowed(key, max_attempts, window_seconds)
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Too many {action_name}. Please wait {retry_after} seconds before trying again.",
                headers={"Retry-After": str(retry_after)}
            )

    def reset(self, key: str):
        """Clears records for a key upon successful action (e.g. login)."""
        with self._lock:
            if key in self._records:
                del self._records[key]

rate_limiter = InMemoryRateLimiter()
