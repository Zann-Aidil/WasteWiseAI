"""Dashboard route aggregating real-time user and community metrics for HomeScreen."""

from datetime import timedelta

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models import PickupSchedule, PointTransaction, ScanLog, User, WasteCategory
from security import get_current_user
from services import format_relative_time, serialize_user, utcnow

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("")
def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    now = utcnow()
    seven_days_ago = now - timedelta(days=7)
    fourteen_days_ago = now - timedelta(days=14)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    user_scans = (
        db.query(ScanLog, WasteCategory)
        .join(WasteCategory, ScanLog.category_id == WasteCategory.id)
        .filter(ScanLog.user_id == current_user.id)
        .order_by(ScanLog.created_at.desc())
        .all()
    )

    week_kg = sum(s.weight_kg for s, _ in user_scans if s.created_at >= seven_days_ago)
    prev_week_kg = sum(
        s.weight_kg
        for s, _ in user_scans
        if fourteen_days_ago <= s.created_at < seven_days_ago
    )
    if prev_week_kg > 0:
        waste_change_pct = round(((week_kg - prev_week_kg) / prev_week_kg) * 100)
    else:
        waste_change_pct = 100 if week_kg > 0 else 0

    total_co2 = round(sum(s.co2_saved for s, _ in user_scans), 2)
    today_points = (
        db.query(PointTransaction)
        .filter(
            PointTransaction.user_id == current_user.id,
            PointTransaction.tx_type == "earn",
            PointTransaction.created_at >= today_start,
        )
        .all()
    )
    points_today = sum(tx.amount for tx in today_points)

    # Community target insight based on live DB scans this week
    community_week_kg = sum(
        row[0]
        for row in db.query(ScanLog.weight_kg)
        .filter(ScanLog.created_at >= seven_days_ago)
        .all()
    )
    target_kg = 25.0
    progress_pct = min(100, round((community_week_kg / target_kg) * 100)) if target_kg else 0

    recent_scans = [
        {
            "id": s.id,
            "item_name": s.item_name,
            "category_title": cat.short_label,
            "emoji": cat.emoji,
            "color": cat.color,
            "color_soft": cat.color_soft,
            "weight_kg": s.weight_kg,
            "points_earned": s.points_earned,
            "scan_method": s.scan_method,
            "time_label": format_relative_time(s.created_at),
        }
        for s, cat in user_scans[:5]
    ]

    pickups = [
        {
            "id": str(p.id),
            "type": p.waste_type,
            "icon": p.icon,
            "color": p.color,
            "colorSoft": p.color_soft,
            "driver": p.driver,
            "status": p.status,
            "statusLabel": p.status_label,
            "points": p.points,
            "time": p.time_label,
            "weight": p.weight_label,
        }
        for p in db.query(PickupSchedule).order_by(PickupSchedule.id.asc()).all()
    ]

    return {
        "user": serialize_user(current_user),
        "weekly_stats": {
            "waste_kg": round(week_kg, 2),
            "waste_change_pct": waste_change_pct,
            "co2_saved": total_co2,
            "points_today": points_today,
            "total_scans": len(user_scans),
        },
        "insight": {
            "title": "Ringkasan Pintar Hari Ini",
            "message": (
                f"{current_user.kelurahan or 'Komunitas'} telah mengumpulkan {round(community_week_kg, 1)} kg "
                f"({progress_pct}% dari target mingguan {int(target_kg)} kg). "
                "Lakukan 1 scan lagi untuk langsung menaikkan peringkat RT dan progres misimu!"
            ),
        },
        "pickups": pickups,
        "recent_scans": recent_scans,
    }
