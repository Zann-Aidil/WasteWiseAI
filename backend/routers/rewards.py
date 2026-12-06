"""Rewards, point history, redemptions, and missions routes."""

import secrets

from fastapi import APIRouter, Depends, HTTPException, status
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
from schemas import RedeemRequest
from security import get_current_user
from services import current_period_key, format_relative_time, serialize_user

router = APIRouter(prefix="/api/rewards", tags=["Rewards"])


@router.get("")
def get_rewards_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    catalog = [
        {
            "id": str(r.id),
            "title": r.title,
            "icon": r.icon,
            "emoji": r.emoji,
            "points": r.points_cost,
            "value": r.value_label,
            "color": r.color,
            "colorSoft": r.color_soft,
            "stock": r.stock_label if r.stock_count > 0 else "Habis",
            "stock_count": r.stock_count,
        }
        for r in db.query(Reward).order_by(Reward.points_cost.asc()).all()
    ]

    history = [
        {
            "id": tx.id,
            "emoji": tx.emoji,
            "title": tx.title,
            "pts": tx.amount,
            "date": format_relative_time(tx.created_at),
            "type": tx.tx_type,
        }
        for tx in db.query(PointTransaction)
        .filter(PointTransaction.user_id == current_user.id)
        .order_by(PointTransaction.created_at.desc())
        .limit(40)
        .all()
    ]

    redemptions = [
        {
            "id": red.id,
            "reward_title": rew.title,
            "voucher_code": red.voucher_code,
            "points_spent": red.points_spent,
            "date": format_relative_time(red.created_at),
        }
        for red, rew in db.query(RewardRedemption, Reward)
        .join(Reward, RewardRedemption.reward_id == Reward.id)
        .filter(RewardRedemption.user_id == current_user.id)
        .order_by(RewardRedemption.created_at.desc())
        .all()
    ]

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
        "stats": {
            "available_points": current_user.green_points or 0,
            "total_earned": current_user.total_points_earned or 0,
            "total_spent": current_user.total_points_spent or 0,
            "claimed_count": len(redemptions),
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
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reward tidak ditemukan.")
    if reward.stock_count <= 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Stok reward habis.")
    if (current_user.green_points or 0) < reward.points_cost:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Green Points kamu belum mencukupi.")

    voucher_code = f"WW-{secrets.token_hex(3).upper()}"
    current_user.green_points -= reward.points_cost
    current_user.total_points_spent = (current_user.total_points_spent or 0) + reward.points_cost
    reward.stock_count -= 1

    redemption = RewardRedemption(
        user_id=current_user.id,
        reward_id=reward.id,
        points_spent=reward.points_cost,
        voucher_code=voucher_code,
        status="claimed",
    )
    db.add(redemption)
    db.flush()

    db.add(
        PointTransaction(
            user_id=current_user.id,
            tx_type="spend",
            amount=reward.points_cost,
            title=f"Tukar: {reward.title}",
            emoji=reward.emoji,
            reference_type="redeem",
            reference_id=redemption.id,
        )
    )
    db.commit()
    db.refresh(current_user)

    await realtime_manager.broadcast(
        "data_updated",
        {"source": "reward", "user_id": current_user.id, "redemption_id": redemption.id},
    )
    return {
        "message": f"{reward.title} berhasil ditukar!",
        "voucher_code": voucher_code,
        "reward_title": reward.title,
        "user": serialize_user(current_user),
    }
