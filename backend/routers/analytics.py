"""Analytics routes calculating verifiable metrics across selectable periods."""

from datetime import timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from database import get_db
from models import ScanLog, User, WasteCategory
from security import get_current_user
from services import utcnow

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])

DAY_NAMES_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]
PERIOD_CONFIG = {
    "7 Hari": {"days": 7, "buckets": 7, "mode": "daily"},
    "30 Hari": {"days": 30, "buckets": 5, "mode": "weekly"},
    "3 Bulan": {"days": 90, "buckets": 3, "mode": "monthly"},
    "1 Tahun": {"days": 365, "buckets": 6, "mode": "bimonthly"},
}


@router.get("")
def get_analytics(
    period: str = Query("7 Hari"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cfg = PERIOD_CONFIG.get(period, PERIOD_CONFIG["7 Hari"])
    now = utcnow()
    cutoff = now - timedelta(days=cfg["days"])

    categories = db.query(WasteCategory).order_by(WasteCategory.id.asc()).all()
    cat_map = {c.id: c for c in categories}

    period_scans = (
        db.query(ScanLog)
        .filter(ScanLog.user_id == current_user.id, ScanLog.created_at >= cutoff)
        .order_by(ScanLog.created_at.asc())
        .all()
    )

    all_user_scans = (
        db.query(ScanLog)
        .filter(ScanLog.user_id == current_user.id)
        .all()
    )

    # 1. Chart buckets (portable across MySQL and SQLite)
    chart = []
    if cfg["mode"] == "daily":
        today = now.date()
        for offset in range(6, -1, -1):
            d = today - timedelta(days=offset)
            kg = round(sum(s.weight_kg for s in period_scans if s.created_at.date() == d), 2)
            chart.append({
                "label": DAY_NAMES_ID[d.weekday()],
                "kg": kg,
                "color": "#1E6B34" if kg >= 0.7 else "#6CA97B",
            })
    elif cfg["mode"] == "weekly":
        for idx in range(5):
            end_d = now - timedelta(days=idx * 6)
            start_d = end_d - timedelta(days=6)
            kg = round(
                sum(s.weight_kg for s in period_scans if start_d <= s.created_at <= end_d),
                2,
            )
            chart.insert(0, {
                "label": f"M-{5 - idx}",
                "kg": kg,
                "color": "#1E6B34" if kg >= 1.5 else "#6CA97B",
            })
    else:
        bucket_days = cfg["days"] // cfg["buckets"]
        for idx in range(cfg["buckets"]):
            end_d = now - timedelta(days=idx * bucket_days)
            start_d = end_d - timedelta(days=bucket_days)
            kg = round(
                sum(s.weight_kg for s in period_scans if start_d <= s.created_at <= end_d),
                2,
            )
            chart.insert(0, {
                "label": f"P{cfg['buckets'] - idx}",
                "kg": kg,
                "color": "#1E6B34" if kg >= 2.0 else "#6CA97B",
            })

    total_period_kg = round(sum(s.weight_kg for s in period_scans), 2)

    # 2. Waste composition for selected period
    comp_totals = {c.id: 0.0 for c in categories}
    comp_counts = {c.id: 0 for c in categories}
    comp_points = {c.id: 0 for c in categories}
    for s in period_scans:
        comp_totals[s.category_id] = comp_totals.get(s.category_id, 0.0) + s.weight_kg
        comp_counts[s.category_id] = comp_counts.get(s.category_id, 0) + 1
        comp_points[s.category_id] = comp_points.get(s.category_id, 0) + s.points_earned

    composition = []
    for c in categories:
        pct = round((comp_totals[c.id] / total_period_kg) * 100) if total_period_kg > 0 else 0
        composition.append({
            "label": c.short_label,
            "kg": round(comp_totals[c.id], 2),
            "count": comp_counts[c.id],
            "points": comp_points[c.id],
            "pct": pct,
            "color": c.color,
        })

    # 3. Real cumulative records + clearly labeled CO2/water/energy estimates
    total_kg_all = round(sum(s.weight_kg for s in all_user_scans), 2)
    total_co2 = round(sum(s.co2_saved for s in all_user_scans), 2)
    total_water = round(
        sum(s.weight_kg * (cat_map[s.category_id].water_per_kg if s.category_id in cat_map else 10.0) for s in all_user_scans)
    )
    total_energy = round(
        sum(s.weight_kg * (cat_map[s.category_id].energy_per_kg if s.category_id in cat_map else 2.0) for s in all_user_scans)
    )
    days_joined = max(1, (now - (current_user.created_at or now)).days + 1)
    avg_per_scan = round(total_kg_all / len(all_user_scans), 2) if all_user_scans else 0.0

    impact_stats = [
        {"value": f"{total_kg_all} kg", "label": "Total dipilah", "color": "#1E6B34"},
        {"value": f"{len(all_user_scans)} kali", "label": "Jumlah scan", "color": "#1E6B34"},
        {"value": f"{avg_per_scan} kg", "label": "Rata-rata per scan", "color": "#1D4ED8"},
        {"value": f"{total_co2} kg", "label": "Estimasi CO₂", "color": "#1E6B34"},
        {"value": f"{total_water} L", "label": "Estimasi air", "color": "#1D4ED8"},
        {"value": f"{total_energy} kWh", "label": "Estimasi energi", "color": "#9A5B00"},
        {"value": f"{days_joined} hari", "label": "Lama bergabung", "color": "#142217"},
    ]

    # 4. Community comparison (user vs real average across all users)
    total_users = max(1, db.query(User).count())
    all_community_scans = db.query(ScanLog).all()
    avg_kg = round(sum(s.weight_kg for s in all_community_scans) / total_users, 1)
    avg_pts = round(sum((u.green_points or 0) for u in db.query(User).all()) / total_users)
    avg_scans = round(len(all_community_scans) / total_users)
    avg_co2 = round(sum(s.co2_saved for s in all_community_scans) / total_users, 1)

    comparison = [
        {"label": "Sampah dipilah", "you": total_kg_all, "avg": avg_kg, "unit": "kg"},
        {"label": "Poin saat ini", "you": current_user.green_points or 0, "avg": avg_pts, "unit": "pts"},
        {"label": "Scan dilakukan", "you": len(all_user_scans), "avg": avg_scans, "unit": "kali"},
        {"label": "Estimasi CO₂", "you": total_co2, "avg": avg_co2, "unit": "kg"},
    ]

    summary_msg = (
        f"Dalam {period.lower()} terakhir tercatat {total_period_kg} kg sampah dari {len(period_scans)} kali scan. "
        "Angka estimasi CO₂, air, dan energi dihitung langsung dari berat per kategori di database."
    )

    return {
        "period": period,
        "total_kg": total_period_kg,
        "scan_count": len(period_scans),
        "cumulative": {
            "total_kg": total_kg_all,
            "scan_count": len(all_user_scans),
            "co2_saved": total_co2,
        },
        "chart": chart,
        "composition": composition,
        "impact_stats": impact_stats,
        "insight": {
            "title": f"Ringkasan Periode {period}",
            "message": summary_msg,
        },
        "comparison": comparison,
    }
