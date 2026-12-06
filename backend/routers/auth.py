"""Authentication routes: register, login, and current user profile."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import User
from schemas import AuthResponse, LoginRequest, RegisterRequest, UserPublic
from security import create_access_token, get_current_user, hash_password, verify_password
from services import generate_avatar, serialize_user, utcnow

router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email_key = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == email_key).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email sudah terdaftar. Silakan login.",
        )

    user = User(
        name=payload.name.strip(),
        email=email_key,
        phone=payload.phone.strip(),
        password_hash=hash_password(payload.password),
        avatar=generate_avatar(payload.name),
        kelurahan=payload.kelurahan.strip() or "Kel. Medan Baru",
        rt=payload.rt.strip() or "RT.05",
        last_login=utcnow(),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id)
    return {"token": token, "user": serialize_user(user)}


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email_key = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email_key).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email atau password salah.",
        )

    user.last_login = utcnow()
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id)
    return {"token": token, "user": serialize_user(user)}


@router.get("/me", response_model=UserPublic)
def me(current_user: User = Depends(get_current_user)):
    return serialize_user(current_user)
