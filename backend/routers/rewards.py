"""Rewards, voucher marketplace, atomic redemption checkout, voucher wallet, and missions routes."""

import json
import secrets
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from database import get_db
from models import (
    Mission,
    PointTransaction,
    Reward,
    RewardRedemption,
    User,
    UserMission,
)
from realtime import realtime_manager
from schemas import RedeemRequest, UseVoucherRequest
from security import get_current_user
from services import current_period_key, format_relative_time, serialize_user, utcnow

router = APIRouter(prefix="/api/rewards", tags=["Rewards"])

ID_MONTHS = [
    "",
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
]


def _fmt_date_id(dt: datetime | None) -> str:
    if not dt:
        return "-"
    return f"{dt.day} {ID_MONTHS[dt.month]} {dt.year}"


def _parse_json_list(raw: str | None) -> list[str]:
    if not raw:
        return []
    try:
        parsed = json.loads(raw)
        if isinstance(parsed, list):
            return [str(x) for x in parsed]
    except (ValueError, TypeError):
        pass
    return []


def _resolve_voucher_status(red: RewardRedemption, now: datetime) -> tuple[str, str, int]:
    """Return normalized (status_code, status_label, days_left) for a redeemed voucher."""
    expires_at = red.expires_at or ((red.created_at or now) + timedelta(days=30))
    remaining_seconds = (expires_at - now).total_seconds()
    days_left = max(0, int((remaining_seconds + 86399) // 86400)) if remaining_seconds > 0 else 0

    if red.status == "used":
        return "used", "Terpakai", 0
    if remaining_seconds <= 0 or red.status == "expired":
        return "expired", "Kedaluwarsa", 0
    return "active", "Aktif", days_left


def _serialize_redemption(red: RewardRedemption, rew: Reward, now: datetime) -> dict:
    expires_at = red.expires_at or ((red.created_at or now) + timedelta(days=rew.validity_days or 30))
    norm_status, status_label, days_left = _resolve_voucher_status(red, now)
    return {
        "id": red.id,
        "reward_id": str(rew.id),
        "reward_title": rew.title,
        "category": rew.category or "Voucher",
        "merchant_name": rew.merchant_name or "Mitra WasteWise",
        "value_label": rew.value_label,
        "min_transaction": rew.min_transaction or "Tanpa minimum transaksi",
        "icon": rew.icon,
        "emoji": rew.emoji,
        "color": rew.color,
        "color_soft": rew.color_soft,
        "voucher_code": red.voucher_code,
        "serial_number": red.serial_number or f"SN-WW-{red.id:05d}",
        "points_spent": red.points_spent,
        "target_account": red.target_account or "",
        "redemption_note": red.redemption_note or "",
        "status": norm_status,
        "status_label": status_label,
        "days_left": days_left,
        "date": format_relative_time(red.created_at),
        "created_date": _fmt_date_id(red.created_at),
        "expires_date": _fmt_date_id(expires_at),
        "used_date": _fmt_date_id(red.used_at) if red.used_at else "",
        "terms": _parse_json_list(rew.terms_json),
        "how_to_use": _parse_json_list(rew.how_to_use_json),
    }


@router.get("")
def get_rewards_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    now = utcnow()

    user_claim_counts = dict(
        db.query(RewardRedemption.reward_id, func.count(RewardRedemption.id))
        .filter(RewardRedemption.user_id == current_user.id)
        .group_by(RewardRedemption.reward_id)
        .all()
    )

    rewards_rows = db.query(Reward).order_by(Reward.points_cost.asc()).all()
    categories_set: list[str] = ["Semua"]
    catalog = []
    for r in rewards_rows:
        cat_name = r.category or "Lainnya"
        if cat_name not in categories_set:
            categories_set.append(cat_name)

        quota = r.quota_per_user or 3
        claimed_by_user = int(user_claim_counts.get(r.id, 0))
        remaining_quota = max(0, quota - claimed_by_user)

        catalog.append({
            "id": str(r.id),
            "title": r.title,
            "category": cat_name,
            "merchant_name": r.merchant_name or "Mitra WasteWise",
            "description": r.description or f"Tukarkan {r.points_cost} Green Points untuk {r.title} ({r.value_label}).",
            "icon": r.icon,
            "emoji": r.emoji,
            "points": r.points_cost,
            "value": r.value_label,
            "min_transaction": r.min_transaction or "Tanpa minimum transaksi",
            "validity_days": r.validity_days or 30,
            "quota_per_user": quota,
            "user_claimed_count": claimed_by_user,
            "remaining_quota": remaining_quota,
            "requires_target": bool(r.requires_target),
            "target_label": r.target_label or "",
            "target_placeholder": r.target_placeholder or "",
            "featured": bool(r.featured),
            "color": r.color,
            "colorSoft": r.color_soft,
            "stock": r.stock_label if r.stock_count > 0 else "Habis",
            "stock_count": r.stock_count,
            "terms": _parse_json_list(r.terms_json),
            "how_to_use": _parse_json_list(r.how_to_use_json),
        })

    history = [
        {
            "id": tx.id,
            "emoji": tx.emoji,
            "title": tx.title,
            "pts": tx.amount,
            "date": format_relative_time(tx.created_at),
            "full_date": _fmt_date_id(tx.created_at),
            "type": tx.tx_type,
        }
        for tx in db.query(PointTransaction)
        .filter(PointTransaction.user_id == current_user.id)
        .order_by(PointTransaction.created_at.desc())
        .limit(50)
        .all()
    ]

    redemptions_raw = (
        db.query(RewardRedemption, Reward)
        .join(Reward, RewardRedemption.reward_id == Reward.id)
        .filter(RewardRedemption.user_id == current_user.id)
        .order_by(RewardRedemption.created_at.desc())
        .all()
    )
    redemptions = [_serialize_redemption(red, rew, now) for red, rew in redemptions_raw]
    active_vouchers_count = sum(1 for item in redemptions if item["status"] == "active")
    expiring_soon_count = sum(
        1 for item in redemptions if item["status"] == "active" and item["days_left"] <= 7
    )

    missions_out = []
    for m in db.query(Mission).order_by(Mission.id.asc()).all():
        pkey = current_period_key(m.period_type)
        um = (
            db.query(UserMission)
            .filter(
                UserMission.user_id == current_user.id,
                UserMission.mission_id == m.id,
                UserMission.period_key == pkey,
            )
            .first()
        )
        done = round(float(um.progress), 2) if um else 0
        missions_out.append({
            "id": m.id,
            "code": m.code,
            "period_type": m.period_type,
            "emoji": m.emoji,
            "title": m.title,
            "pts": m.points_reward,
            "done": done,
            "total": m.target_value,
            "completed": bool(um.completed) if um else False,
            "color": m.color,
        })

    return {
        "user": serialize_user(current_user),
        "categories": categories_set,
        "stats": {
            "available_points": current_user.green_points or 0,
            "total_earned": current_user.total_points_earned or 0,
            "total_spent": current_user.total_points_spent or 0,
            "claimed_count": len(redemptions),
            "active_vouchers_count": active_vouchers_count,
            "expiring_soon_count": expiring_soon_count,
        },
        "catalog": catalog,
        "history": history,
        "redemptions": redemptions,
        "missions": missions_out,
    }


@router.post("/redeem", status_code=status.HTTP_201_CREATED)
async def redeem_reward(
    payload: RedeemRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    reward = db.query(Reward).filter(Reward.id == payload.reward_id).first()
    if not reward:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voucher tidak ditemukan.")

    qty = payload.quantity
    target_account = payload.target_account.strip()
    redemption_note = payload.redemption_note.strip()

    if reward.requires_target and not target_account:
        label = reward.target_label or "nomor tujuan"
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Mohon lengkapi {label} sebelum menukar voucher ini.",
        )

    quota = reward.quota_per_user or 3
    claimed_by_user = (
        db.query(func.count(RewardRedemption.id))
        .filter(
            RewardRedemption.user_id == current_user.id,
            RewardRedemption.reward_id == reward.id,
        )
        .scalar()
        or 0
    )
    if claimed_by_user + qty > quota:
        sisa = max(0, quota - claimed_by_user)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Kuota penukaran voucher ini maksimal {quota}x per akun (sisa kuota kamu: {sisa}).",
        )

    total_cost = reward.points_cost * qty
    if reward.stock_count < qty:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Stok voucher tidak mencukupi.")
    if (current_user.green_points or 0) < total_cost:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Saldo Green Points kamu belum mencukupi.")

    # Atomic conditional SQL updates to prevent concurrent double-spend or negative stock
    stock_updated = (
        db.query(Reward)
        .filter(Reward.id == reward.id, Reward.stock_count >= qty)
        .update({Reward.stock_count: Reward.stock_count - qty}, synchronize_session=False)
    )
    if stock_updated != 1:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Stok voucher habis.")

    points_updated = (
        db.query(User)
        .filter(User.id == current_user.id, func.coalesce(User.green_points, 0) >= total_cost)
        .update(
            {
                User.green_points: func.coalesce(User.green_points, 0) - total_cost,
                User.total_points_spent: func.coalesce(User.total_points_spent, 0) + total_cost,
            },
            synchronize_session=False,
        )
    )
    if points_updated != 1:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Saldo Green Points kamu belum mencukupi.")

    now = utcnow()
    validity_days = reward.validity_days or 30
    expires_at = now + timedelta(days=validity_days)
    code_prefix = (reward.emoji or "VCR").upper()[:4]
    date_tag = now.strftime("%Y%m%d")

    created_vouchers: list[RewardRedemption] = []
    for _ in range(qty):
        rand_hex = secrets.token_hex(3).upper()
        v_code = f"WW-{code_prefix}-{rand_hex}"
        s_num = f"SN-{date_tag}-{secrets.token_hex(3).upper()}"
        redemption = RewardRedemption(
            user_id=current_user.id,
            reward_id=reward.id,
            points_spent=reward.points_cost,
            voucher_code=v_code,
            serial_number=s_num,
            target_account=target_account,
            redemption_note=redemption_note,
            status="active",
            created_at=now,
            expires_at=expires_at,
        )
        db.add(redemption)
        created_vouchers.append(redemption)

    db.flush()

    qty_suffix = f" ({qty}x)" if qty > 1 else ""
    db.add(
        PointTransaction(
            user_id=current_user.id,
            tx_type="spend",
            amount=total_cost,
            title=f"Redeem: {reward.title}{qty_suffix}",
            emoji=reward.emoji,
            reference_type="redeem",
            reference_id=created_vouchers[0].id,
            created_at=now,
        )
    )
    db.commit()
    db.refresh(current_user)
    db.refresh(reward)

    serialized_vouchers = [_serialize_redemption(v, reward, now) for v in created_vouchers]
    primary = serialized_vouchers[0]

    await realtime_manager.broadcast(
        "data_updated",
        {"source": "reward", "user_id": current_user.id, "redemption_id": primary["id"]},
    )
    return {
        "message": f"{reward.title}{qty_suffix} berhasil di-redeem!",
        "voucher_code": primary["voucher_code"],
        "serial_number": primary["serial_number"],
        "reward_title": reward.title,
        "merchant_name": reward.merchant_name or "Mitra WasteWise",
        "value_label": reward.value_label,
        "quantity": qty,
        "points_spent": total_cost,
        "target_account": target_account,
        "expires_date": primary["expires_date"],
        "vouchers": serialized_vouchers,
        "user": serialize_user(current_user),
    }


@router.post("/redemptions/{redemption_id}/use")
async def mark_voucher_used(
    redemption_id: int,
    payload: UseVoucherRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(RewardRedemption, Reward)
        .join(Reward, RewardRedemption.reward_id == Reward.id)
        .filter(
            RewardRedemption.id == redemption_id,
            RewardRedemption.user_id == current_user.id,
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Voucher tidak ditemukan di akun Anda.")

    red, rew = row
    now = utcnow()
    norm_status, _, _ = _resolve_voucher_status(red, now)
    if norm_status == "used":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Voucher ini sudah ditandai terpakai.")
    if norm_status == "expired":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Masa berlaku voucher sudah berakhir.")

    red.status = "used"
    red.used_at = now
    if payload and payload.note.strip():
        red.redemption_note = payload.note.strip()
    db.commit()
    db.refresh(red)

    await realtime_manager.broadcast(
        "data_updated",
        {"source": "reward_use", "user_id": current_user.id, "redemption_id": red.id},
    )
    return {
        "message": f"Voucher {rew.title} berhasil ditandai sudah digunakan.",
        "voucher": _serialize_redemption(red, rew, now),
    }
