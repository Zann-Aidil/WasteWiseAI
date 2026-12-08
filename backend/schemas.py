"""Pydantic schemas for WasteWise API requests and responses."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: str = Field(..., min_length=3, max_length=160)
    password: str = Field(..., min_length=6, max_length=128)
    phone: str = ""
    kelurahan: str = "Kel. Medan Baru"
    rt: str = "RT.05"


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=160)
    password: str = Field(..., min_length=1, max_length=128)


class UserPublic(BaseModel):
    id: int
    name: str
    email: str
    phone: str
    avatar: str
    level: int
    level_name: str
    next_level: str
    xp: int
    xp_max: int
    green_points: int
    total_points_earned: int
    total_points_spent: int
    kelurahan: str
    rt: str


class AuthResponse(BaseModel):
    token: str
    user: UserPublic


class ScanCreateRequest(BaseModel):
    category_id: int
    item_name: str = Field(..., min_length=1, max_length=140)
    weight_kg: float = Field(..., gt=0, le=500)
    scan_method: str = "photo"  # qr | barcode | photo | manual
    scan_code: str = ""
    notes: str = ""
    report_hotspot: bool = False
    hotspot_name: Optional[str] = None
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    share_to_community: bool = False


class MapMarkerCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=140)
    marker_type: str = "hotspot"  # bank | hotspot | critical | truck
    address: str = ""
    description: str = ""
    urgent: bool = False
    x: Optional[float] = None
    y: Optional[float] = None
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)


class PostCreateRequest(BaseModel):
    content: str = Field(..., min_length=2, max_length=1000)
    tag: str = "Diskusi"


class CommentCreateRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=500)


class RedeemRequest(BaseModel):
    reward_id: int
    quantity: int = Field(1, ge=1, le=5)
    target_account: str = Field("", max_length=120)
    redemption_note: str = Field("", max_length=200)


class UseVoucherRequest(BaseModel):
    note: str = Field("", max_length=200)


class ScanCreatedSummary(BaseModel):
    scan_id: int
    item_name: str
    category_title: str
    weight_kg: float
    points_earned: int
    xp_earned: int
    co2_saved: float
    leveled_up: bool
    completed_missions: list[str]
    hotspot_created: bool
    post_created: bool
    user: UserPublic
    created_at: datetime
