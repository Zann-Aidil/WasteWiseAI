"""Map markers and area summary routes for MapScreen."""

import random

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from database import get_db
from models import MapMarker, User
from realtime import realtime_manager
from schemas import MapMarkerCreateRequest
from security import get_current_user
from services import format_relative_time

router = APIRouter(prefix="/api/map", tags=["Map"])


def serialize_marker(m: MapMarker) -> dict:
    return {
        "id": str(m.id),
        "name": m.name,
        "type": m.marker_type,
        "address": m.address or "",
        "x": m.x,
        "y": m.y,
        "latitude": m.latitude,
        "longitude": m.longitude,
        "urgent": bool(m.urgent),
        "status": m.status,
        "description": m.description or "",
        "time_label": format_relative_time(m.created_at),
    }


@router.get("/markers")
def get_map_overview(
    filter_type: str = Query("Semua"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    markers = db.query(MapMarker).order_by(MapMarker.id.desc()).all()

    def matches(m: MapMarker) -> bool:
        if filter_type == "Semua":
            return True
        if filter_type == "Bank":
            return m.marker_type == "bank"
        if filter_type == "Hotspot":
            return m.marker_type in ("hotspot", "critical")
        if filter_type == "Armada":
            return m.marker_type == "truck"
        return True

    filtered = [serialize_marker(m) for m in markers if matches(m)]
    active_hotspots = [m for m in markers if m.marker_type in ("hotspot", "critical") and m.status == "active"]

    return {
        "markers": filtered,
        "summary": {
            "bank_count": sum(1 for m in markers if m.marker_type == "bank"),
            "hotspot_count": len(active_hotspots),
            "truck_count": sum(1 for m in markers if m.marker_type == "truck"),
            "member_count": db.query(User).count(),
        },
        "alert": {
            "title": f"{len(active_hotspots)} titik hotspot aktif terpantau",
            "message": (
                active_hotspots[0].name + " — " + (active_hotspots[0].description or "Perlu penanganan armada.")
                if active_hotspots
                else "Semua titik hotspot di area terpantau aman dan terkendali."
            ),
        },
    }


@router.post("/markers", status_code=status.HTTP_201_CREATED)
async def create_marker(
    payload: MapMarkerCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rng = random.Random()
    marker = MapMarker(
        name=payload.name.strip(),
        marker_type=payload.marker_type,
        address=payload.address.strip() or f"{current_user.kelurahan} · {current_user.rt}",
        x=payload.x if payload.x is not None else round(rng.uniform(0.16, 0.84), 2),
        y=payload.y if payload.y is not None else round(rng.uniform(0.18, 0.82), 2),
        latitude=payload.latitude,
        longitude=payload.longitude,
        urgent=payload.urgent or payload.marker_type == "critical",
        status="active",
        description=payload.description.strip() or f"Dilaporkan oleh {current_user.name}",
        reported_by_user_id=current_user.id,
    )
    db.add(marker)
    db.commit()
    db.refresh(marker)

    await realtime_manager.broadcast("data_updated", {"source": "map", "marker_id": marker.id})
    return serialize_marker(marker)


@router.patch("/markers/{marker_id}/resolve")
async def resolve_marker(
    marker_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    marker = db.query(MapMarker).filter(MapMarker.id == marker_id).first()
    if not marker:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Titik peta tidak ditemukan.")

    marker.status = "resolved"
    marker.urgent = False
    db.commit()
    db.refresh(marker)

    await realtime_manager.broadcast("data_updated", {"source": "map", "marker_id": marker.id})
    return serialize_marker(marker)
