"""Shared domain logic for levels, single-scan atomic updates, missions, and analytics."""

import json
import random
from datetime import datetime, timedelta, timezone

from sqlalchemy import func
from sqlalchemy.orm import Session

from models import (
    CommunityPost,
    MapMarker,
    Mission,
    PointTransaction,
    ScanLog,
    User,
    UserMission,
    WasteCategory,
)

LEVEL_TABLE = [
    {"level": 1, "min": 0, "name": "Eco Starter", "xp_max": 500},
    {"level": 2, "min": 500, "name": "Eco Mover", "xp_max": 1200},
    {"level": 3, "min": 1200, "name": "Eco Hero", "xp_max": 3000},
    {"level": 4, "min": 3000, "name": "Eco Champion", "xp_max": 6000},
    {"level": 5, "min": 6000, "name": "Eco Legend", "xp_max": 99999},
]


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def generate_avatar(name: str) -> str:
    parts = [p for p in name.strip().split(" ") if p]
    if len(parts) >= 2:
        return (parts[0][0] + parts[1][0]).upper()
    return (name.strip()[:2] or "WW").upper()


def compute_level(xp: int) -> tuple[int, str, int, str]:
    """Return (level, level_name, xp_max, next_level_name) for a given XP total."""
    for idx in range(len(LEVEL_TABLE) - 1, -1, -1):
        tier = LEVEL_TABLE[idx]
        if xp >= tier["min"]:
            next_name = (
                LEVEL_TABLE[idx + 1]["name"]
                if idx + 1 < len(LEVEL_TABLE)
                else "Max Level"
            )
            return tier["level"], tier["name"], tier["xp_max"], next_name
    return 1, "Eco Starter", 500, "Eco Mover"


def serialize_user(user: User) -> dict:
    level, level_name, xp_max, next_level = compute_level(user.xp or 0)
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "phone": user.phone or "",
        "avatar": user.avatar or generate_avatar(user.name),
        "level": level,
        "level_name": level_name,
        "next_level": next_level,
        "xp": user.xp or 0,
        "xp_max": xp_max,
        "green_points": user.green_points or 0,
        "total_points_earned": user.total_points_earned or 0,
        "total_points_spent": user.total_points_spent or 0,
        "kelurahan": user.kelurahan or "Kel. Medan Baru",
        "rt": user.rt or "RT.05",
    }


def apply_xp_and_points(user: User, xp_gain: int, points_gain: int) -> bool:
    """Apply XP and green points to a User instance and return True if leveled up."""
    prev_level = user.level or 1
    user.xp = (user.xp or 0) + xp_gain
    new_level, new_name, new_xp_max, _ = compute_level(user.xp)
    user.level = new_level
    user.level_name = new_name
    user.xp_max = new_xp_max

    if points_gain > 0:
        user.green_points = (user.green_points or 0) + points_gain
        user.total_points_earned = (user.total_points_earned or 0) + points_gain

    return new_level > prev_level


def current_period_key(period_type: str, dt: datetime | None = None) -> str:
    now = dt or utcnow()
    if period_type == "daily":
        return now.strftime("%Y-%m-%d")
    iso_year, iso_week, _ = now.isocalendar()
    return f"{iso_year}-W{iso_week:02d}"


def advance_user_missions(
    db: Session,
    user: User,
    increments: dict[str, float],
) -> list[str]:
    """Increment active daily/weekly missions for matching metric types and award completion bonuses."""
    missions = db.query(Mission).all()
    completed_titles: list[str] = []

    for mission in missions:
        delta = increments.get(mission.metric_type, 0.0)
        if delta <= 0:
            continue

        pkey = current_period_key(mission.period_type)
        um = (
            db.query(UserMission)
            .filter(
                UserMission.user_id == user.id,
                UserMission.mission_id == mission.id,
                UserMission.period_key == pkey,
            )
            .first()
        )
        if not um:
            um = UserMission(
                user_id=user.id,
                mission_id=mission.id,
                period_key=pkey,
                progress=0.0,
                completed=False,
                reward_claimed=False,
            )
            db.add(um)
            db.flush()

        if um.completed:
            continue

        um.progress = round(min(float(um.progress or 0) + float(delta), float(mission.target_value)), 2)
        um.updated_at = utcnow()

        if um.progress >= mission.target_value:
            um.completed = True
            um.reward_claimed = True
            apply_xp_and_points(user, xp_gain=mission.points_reward, points_gain=mission.points_reward)
            db.add(
                PointTransaction(
                    user_id=user.id,
                    tx_type="earn",
                    amount=mission.points_reward,
                    title=f"Bonus Misi: {mission.title}",
                    emoji="MISI",
                    reference_type="mission",
                    reference_id=mission.id,
                )
            )
            completed_titles.append(mission.title)

    return completed_titles


def record_scan_transaction(
    db: Session,
    user: User,
    category: WasteCategory,
    item_name: str,
    weight_kg: float,
    scan_method: str = "photo",
    scan_code: str = "",
    notes: str = "",
    report_hotspot: bool = False,
    hotspot_name: str | None = None,
    latitude: float | None = None,
    longitude: float | None = None,
    share_to_community: bool = False,
) -> dict:
    """Persist one scan and propagate updates to points, XP, history, missions, map, and feed."""
    points_earned = max(5, round(weight_kg * category.points_per_kg))
    xp_earned = max(10, round(weight_kg * category.xp_per_kg))
    co2_saved = round(weight_kg * category.co2_per_kg, 2)

    scan = ScanLog(
        user_id=user.id,
        category_id=category.id,
        item_name=item_name.strip(),
        scan_method=scan_method,
        scan_code=scan_code.strip(),
        weight_kg=round(weight_kg, 2),
        points_earned=points_earned,
        xp_earned=xp_earned,
        co2_saved=co2_saved,
        notes=notes.strip(),
        report_hotspot=report_hotspot,
        latitude=latitude,
        longitude=longitude,
    )
    db.add(scan)
    db.flush()

    leveled_up = apply_xp_and_points(user, xp_gain=xp_earned, points_gain=points_earned)

    db.add(
        PointTransaction(
            user_id=user.id,
            tx_type="earn",
            amount=points_earned,
            title=f"Scan {item_name.strip()} ({round(weight_kg, 2)} kg)",
            emoji=category.short_label,
            reference_type="scan",
            reference_id=scan.id,
        )
    )

    increments = {
        "scan_count": 1.0,
        "total_kg": float(weight_kg),
    }
    if category.slug == "organik":
        increments["organik_count"] = 1.0

    completed_missions = advance_user_missions(db, user, increments)

    hotspot_created = False
    if report_hotspot:
        rng = random.Random(scan.id)
        marker_label = (hotspot_name or f"Hotspot: {item_name.strip()}").strip()
        db.add(
            MapMarker(
                name=marker_label,
                marker_type="hotspot",
                address=f"{user.kelurahan or 'Kel. Medan Baru'} · {user.rt or 'RT.05'}",
                x=round(rng.uniform(0.16, 0.84), 2),
                y=round(rng.uniform(0.18, 0.82), 2),
                latitude=latitude,
                longitude=longitude,
                urgent=True,
                status="active",
                description=f"Dilaporkan via Scan oleh {user.name} ({round(weight_kg, 2)} kg {category.short_label}).",
                reported_by_user_id=user.id,
            )
        )
        hotspot_created = True

    post_created = False
    if share_to_community:
        db.add(
            CommunityPost(
                user_id=user.id,
                content=(
                    f"Baru saja mencatat {round(weight_kg, 2)} kg {item_name.strip()} "
                    f"({category.short_label}) lewat WasteWise Scan! Dapat +{points_earned} Green Points "
                    f"dan hemat {co2_saved} kg CO₂."
                ),
                tag="Laporan Scan",
                trending=False,
            )
        )
        advance_user_missions(db, user, {"post_count": 1.0})
        post_created = True

    db.commit()
    db.refresh(user)
    db.refresh(scan)

    return {
        "scan_id": scan.id,
        "item_name": scan.item_name,
        "category_title": category.title,
        "weight_kg": scan.weight_kg,
        "points_earned": points_earned,
        "xp_earned": xp_earned,
        "co2_saved": co2_saved,
        "leveled_up": leveled_up,
        "completed_missions": completed_missions,
        "hotspot_created": hotspot_created,
        "post_created": post_created,
        "user": serialize_user(user),
        "created_at": scan.created_at,
    }


def serialize_category(cat: WasteCategory) -> dict:
    try:
        steps = json.loads(cat.steps_json or "[]")
    except json.JSONDecodeError:
        steps = []
    return {
        "id": cat.id,
        "slug": cat.slug,
        "title": cat.title,
        "short_label": cat.short_label,
        "subtitle": cat.subtitle,
        "description": cat.description,
        "emoji": cat.emoji,
        "color": cat.color,
        "color_soft": cat.color_soft,
        "points_per_kg": cat.points_per_kg,
        "xp_per_kg": cat.xp_per_kg,
        "co2_per_kg": cat.co2_per_kg,
        "steps": steps,
        "step_desc": cat.step_desc,
    }


def format_relative_time(dt: datetime | None) -> str:
    if not dt:
        return "Baru saja"
    diff = utcnow() - dt
    secs = max(0, int(diff.total_seconds()))
    if secs < 60:
        return "Baru saja"
    mins = secs // 60
    if mins < 60:
        return f"{mins} menit lalu"
    hours = mins // 60
    if hours < 24:
        return f"{hours} jam lalu"
    days = hours // 24
    if days == 1:
        return "Kemarin"
    return f"{days} hari lalu"


def lookup_barcode_suggestion(db: Session, code: str) -> dict:
    """Resolve scanned QR/barcode strings into suggested waste categories & items."""
    normalized = code.strip().upper()
    categories = {c.slug: c for c in db.query(WasteCategory).all()}

    if normalized.startswith("WW-ORG") or "ORGANIK" in normalized:
        cat = categories.get("organik")
        return {
            "matched": True,
            "item_name": "Sampah Organik Terpilah",
            "suggested_weight_kg": 0.5,
            "category": serialize_category(cat) if cat else None,
            "note": "QR Drop-Point Organik terdeteksi.",
        }
    if normalized.startswith("WW-KRT") or "KERTAS" in normalized:
        cat = categories.get("kertas")
        return {
            "matched": True,
            "item_name": "Kardus / Kertas Bekas",
            "suggested_weight_kg": 0.8,
            "category": serialize_category(cat) if cat else None,
            "note": "QR Kategori Kertas terdeteksi.",
        }
    if normalized.startswith("WW-ELK") or "EWASTE" in normalized or "B3" in normalized:
        cat = categories.get("elektronik")
        return {
            "matched": True,
            "item_name": "Perangkat Elektronik / Baterai",
            "suggested_weight_kg": 0.3,
            "category": serialize_category(cat) if cat else None,
            "note": "QR Drop-Point E-Waste/B3 terdeteksi.",
        }
    if normalized.startswith("899") or normalized.startswith("WW-PLS") or "PLASTIK" in normalized:
        cat = categories.get("plastik")
        return {
            "matched": True,
            "item_name": "Kemasan Botol Plastik PET",
            "suggested_weight_kg": 0.3,
            "category": serialize_category(cat) if cat else None,
            "note": "Barcode kemasan terdeteksi: disarankan kategori Plastik.",
        }

    default_cat = categories.get("plastik") or next(iter(categories.values()), None)
    return {
        "matched": False,
        "item_name": f"Item Terpindai ({code.strip()[:24]})" if code.strip() else "Item Sampah",
        "suggested_weight_kg": 0.5,
        "category": serialize_category(default_cat) if default_cat else None,
        "note": "Kode terbaca. Silakan konfirmasi kategori & berat sampah.",
    }
