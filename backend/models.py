"""SQLAlchemy ORM models for WasteWise MySQL database."""

from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from database import Base


def utcnow() -> datetime:
    """Return a naive UTC timestamp compatible with MySQL DATETIME columns."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(120), nullable=False)
    email = Column(String(160), unique=True, index=True, nullable=False)
    phone = Column(String(30), default="")
    password_hash = Column(String(255), nullable=False)
    avatar = Column(String(10), default="")
    level = Column(Integer, default=1)
    level_name = Column(String(50), default="Eco Starter")
    xp = Column(Integer, default=0)
    xp_max = Column(Integer, default=500)
    green_points = Column(Integer, default=0)
    total_points_earned = Column(Integer, default=0)
    total_points_spent = Column(Integer, default=0)
    kelurahan = Column(String(120), default="Kel. Medan Baru")
    rt = Column(String(30), default="RT.05")
    created_at = Column(DateTime, default=utcnow)
    last_login = Column(DateTime, nullable=True)

    scans = relationship("ScanLog", back_populates="user")
    posts = relationship("CommunityPost", back_populates="user")


class WasteCategory(Base):
    __tablename__ = "waste_categories"

    id = Column(Integer, primary_key=True, autoincrement=True)
    slug = Column(String(50), unique=True, nullable=False)
    title = Column(String(100), nullable=False)
    short_label = Column(String(40), nullable=False)
    subtitle = Column(String(120), default="")
    description = Column(Text, default="")
    emoji = Column(String(16), default="♻️")
    color = Column(String(20), default="#2D7A3A")
    color_soft = Column(String(20), default="#E8F5E9")
    points_per_kg = Column(Integer, default=50)
    xp_per_kg = Column(Integer, default=80)
    co2_per_kg = Column(Float, default=0.75)
    water_per_kg = Column(Float, default=10.0)
    energy_per_kg = Column(Float, default=1.5)
    steps_json = Column(Text, default="[]")
    step_desc = Column(Text, default="")

    scans = relationship("ScanLog", back_populates="category")


class ScanLog(Base):
    __tablename__ = "scan_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    category_id = Column(Integer, ForeignKey("waste_categories.id"), index=True, nullable=False)
    item_name = Column(String(140), nullable=False)
    scan_method = Column(String(30), default="photo")
    scan_code = Column(String(120), default="")
    weight_kg = Column(Float, nullable=False)
    points_earned = Column(Integer, nullable=False)
    xp_earned = Column(Integer, nullable=False)
    co2_saved = Column(Float, nullable=False)
    notes = Column(Text, default="")
    report_hotspot = Column(Boolean, default=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    created_at = Column(DateTime, default=utcnow, index=True)

    user = relationship("User", back_populates="scans")
    category = relationship("WasteCategory", back_populates="scans")


class PointTransaction(Base):
    __tablename__ = "point_transactions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    tx_type = Column(String(20), nullable=False)  # earn | spend
    amount = Column(Integer, nullable=False)
    title = Column(String(180), nullable=False)
    emoji = Column(String(16), default="🪙")
    reference_type = Column(String(40), default="scan")
    reference_id = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=utcnow, index=True)


class Reward(Base):
    __tablename__ = "rewards"

    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String(120), nullable=False)
    icon = Column(String(40), default="gift")
    emoji = Column(String(16), default="🎁")
    points_cost = Column(Integer, nullable=False)
    value_label = Column(String(80), nullable=False)
    color = Column(String(20), default="#2D7A3A")
    color_soft = Column(String(20), default="#E8F5E9")
    stock_label = Column(String(40), default="Tersedia")
    stock_count = Column(Integer, default=50)


class RewardRedemption(Base):
    __tablename__ = "reward_redemptions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    reward_id = Column(Integer, ForeignKey("rewards.id"), nullable=False)
    points_spent = Column(Integer, nullable=False)
    voucher_code = Column(String(40), unique=True, nullable=False)
    status = Column(String(30), default="claimed")
    created_at = Column(DateTime, default=utcnow)


class Mission(Base):
    __tablename__ = "missions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(60), unique=True, nullable=False)
    period_type = Column(String(20), nullable=False)  # daily | weekly
    emoji = Column(String(16), default="🎯")
    title = Column(String(160), nullable=False)
    points_reward = Column(Integer, nullable=False)
    target_value = Column(Float, nullable=False)
    metric_type = Column(String(30), nullable=False)
    color = Column(String(20), default="#2D7A3A")


class UserMission(Base):
    __tablename__ = "user_missions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    mission_id = Column(Integer, ForeignKey("missions.id"), index=True, nullable=False)
    period_key = Column(String(20), nullable=False)
    progress = Column(Float, default=0.0)
    completed = Column(Boolean, default=False)
    reward_claimed = Column(Boolean, default=False)
    updated_at = Column(DateTime, default=utcnow)


class MapMarker(Base):
    __tablename__ = "map_markers"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(140), nullable=False)
    marker_type = Column(String(30), nullable=False)  # bank | hotspot | critical | truck
    address = Column(String(200), default="")
    x = Column(Float, default=0.5)
    y = Column(Float, default=0.5)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    urgent = Column(Boolean, default=False)
    status = Column(String(30), default="active")
    description = Column(Text, default="")
    reported_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=utcnow)


class PickupSchedule(Base):
    __tablename__ = "pickup_schedules"

    id = Column(Integer, primary_key=True, autoincrement=True)
    waste_type = Column(String(120), nullable=False)
    icon = Column(String(30), default="leaf")
    color = Column(String(20), default="#2D7A3A")
    color_soft = Column(String(20), default="#E8F5E9")
    driver = Column(String(140), nullable=False)
    status = Column(String(30), default="scheduled")
    status_label = Column(String(40), default="Terjadwal")
    points = Column(Integer, default=45)
    time_label = Column(String(60), default="Besok 07:15")
    weight_label = Column(String(40), nullable=True)


class CommunityPost(Base):
    __tablename__ = "community_posts"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    content = Column(Text, nullable=False)
    tag = Column(String(40), default="Diskusi")
    trending = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)

    user = relationship("User", back_populates="posts")


class PostLike(Base):
    __tablename__ = "post_likes"

    id = Column(Integer, primary_key=True, autoincrement=True)
    post_id = Column(Integer, ForeignKey("community_posts.id"), index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)


class PostComment(Base):
    __tablename__ = "post_comments"

    id = Column(Integer, primary_key=True, autoincrement=True)
    post_id = Column(Integer, ForeignKey("community_posts.id"), index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utcnow)
