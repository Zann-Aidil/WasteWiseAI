"""WebSocket manager to broadcast real-time updates when database mutations occur."""

import json
from typing import Any

from fastapi import WebSocket


class RealtimeManager:
    """Tracks connected WebSocket clients and broadcasts JSON events."""

    def __init__(self) -> None:
        self._connections: set[WebSocket] = set()

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self._connections.add(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        self._connections.discard(websocket)

    async def broadcast(self, event: str, payload: dict[str, Any] | None = None) -> None:
        """Send an event payload to all connected clients, dropping dead sockets."""
        if not self._connections:
            return
        message = json.dumps({"event": event, "payload": payload or {}})
        stale: list[WebSocket] = []
        for ws in list(self._connections):
            try:
                await ws.send_text(message)
            except Exception:
                stale.append(ws)
        for ws in stale:
            self.disconnect(ws)


realtime_manager = RealtimeManager()
