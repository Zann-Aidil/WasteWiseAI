"""Scan routes: categories, barcode/QR lookup, scan history, and atomic scan creation."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from database import get_db
from models import ScanLog, User, WasteCategory
from realtime import realtime_manager
from schemas import ScanCreatedSummary, ScanCreateRequest
from security import get_current_user
from services import (
    format_relative_time,
    lookup_barcode_suggestion,
    record_scan_transaction,
    serialize_category,
)

router = APIRouter(prefix="/api", tags=["Scans"])


@router.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    cats = db.query(WasteCategory).order_by(WasteCategory.id.asc()).all()
    return [serialize_category(c) for c in cats]


@router.get("/scans/lookup")
def lookup_scan_code(
    code: str = Query("", min_length=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return lookup_barcode_suggestion(db, code)


@router.get("/scans")
def list_user_scans(
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(ScanLog, WasteCategory)
        .join(WasteCategory, ScanLog.category_id == WasteCategory.id)
        .filter(ScanLog.user_id == current_user.id)
        .order_by(ScanLog.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": scan.id,
            "item_name": scan.item_name,
            "category_id": cat.id,
            "category_title": cat.title,
            "category_short": cat.short_label,
            "emoji": cat.emoji,
            "color": cat.color,
            "color_soft": cat.color_soft,
            "weight_kg": scan.weight_kg,
            "points_earned": scan.points_earned,
            "xp_earned": scan.xp_earned,
            "co2_saved": scan.co2_saved,
            "scan_method": scan.scan_method,
            "scan_code": scan.scan_code,
            "report_hotspot": scan.report_hotspot,
            "time_label": format_relative_time(scan.created_at),
            "created_at": scan.created_at,
        }
        for scan, cat in rows
    ]


@router.post("/scans", response_model=ScanCreatedSummary, status_code=status.HTTP_201_CREATED)
async def create_scan(
    payload: ScanCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category = db.query(WasteCategory).filter(WasteCategory.id == payload.category_id).first()
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Kategori sampah tidak ditemukan.",
        )

    summary = record_scan_transaction(
        db=db,
        user=current_user,
        category=category,
        item_name=payload.item_name,
        weight_kg=payload.weight_kg,
        scan_method=payload.scan_method,
        scan_code=payload.scan_code,
        notes=payload.notes,
        report_hotspot=payload.report_hotspot,
        hotspot_name=payload.hotspot_name,
        latitude=payload.latitude,
        longitude=payload.longitude,
        share_to_community=payload.share_to_community,
    )

    await realtime_manager.broadcast(
        "data_updated",
        {
            "source": "scan",
            "user_id": current_user.id,
            "scan_id": summary["scan_id"],
            "hotspot_created": summary["hotspot_created"],
            "post_created": summary["post_created"],
        },
    )
    return summary
