"""Community routes: forum posts, likes, comments, RT challenge, and live leaderboard."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import CommunityPost, PostComment, PostLike, ScanLog, User
from realtime import realtime_manager
from schemas import CommentCreateRequest, PostCreateRequest
from security import get_current_user
from services import advance_user_missions, format_relative_time, generate_avatar

router = APIRouter(prefix="/api/community", tags=["Community"])

AVATAR_COLORS = ["#00897B", "#F59E0B", "#7C3AED", "#2563EB", "#2D7A3A", "#EF4444"]


def _serialize_post(db: Session, post: CommunityPost, current_user_id: int) -> dict:
    author = db.query(User).filter(User.id == post.user_id).first()
    likes = db.query(PostLike).filter(PostLike.post_id == post.id).all()
    comments = (
        db.query(PostComment, User)
        .join(User, PostComment.user_id == User.id)
        .filter(PostComment.post_id == post.id)
        .order_by(PostComment.created_at.asc())
        .all()
    )
    liked_by_me = any(l.user_id == current_user_id for l in likes)
    color = AVATAR_COLORS[(author.id if author else post.id) % len(AVATAR_COLORS)]
    return {
        "id": str(post.id),
        "author": author.name if author else "Warga WasteWise",
        "initials": (author.avatar if author and author.avatar else generate_avatar(author.name if author else "WW")),
        "role": f"{author.level_name} · {author.rt}" if author else "Warga",
        "time": format_relative_time(post.created_at),
        "content": post.content,
        "tag": post.tag,
        "likes": len(likes),
        "liked": liked_by_me,
        "comments_count": len(comments),
        "comments": [
            {
                "id": c.id,
                "author": cu.name,
                "initials": cu.avatar or generate_avatar(cu.name),
                "content": c.content,
                "time": format_relative_time(c.created_at),
            }
            for c, cu in comments
        ],
        "trending": bool(post.trending or len(likes) >= 3),
        "avatarColor": color,
    }


@router.get("")
def get_community_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    posts = db.query(CommunityPost).order_by(CommunityPost.created_at.desc()).all()
    feed = [_serialize_post(db, p, current_user.id) for p in posts]

    # Leaderboard from real users ordered by green_points
    users = db.query(User).order_by(User.green_points.desc(), User.xp.desc()).all()
    leaderboard = []
    my_rank = 1
    for idx, u in enumerate(users, start=1):
        is_you = u.id == current_user.id
        if is_you:
            my_rank = idx
        leaderboard.append({
            "rank": idx,
            "user_id": u.id,
            "name": u.name,
            "initials": u.avatar or generate_avatar(u.name),
            "rt": u.rt or "RT.05",
            "color": AVATAR_COLORS[u.id % len(AVATAR_COLORS)],
            "pts": u.green_points or 0,
            "isYou": is_you,
        })

    # RT Competition computed dynamically from ScanLog joined with User
    rt_totals: dict[str, float] = {}
    scan_rows = db.query(ScanLog.weight_kg, User.rt).join(User, ScanLog.user_id == User.id).all()
    for kg, rt in scan_rows:
        key = rt or "RT.05"
        rt_totals[key] = round(rt_totals.get(key, 0.0) + float(kg), 2)

    user_rt = current_user.rt or "RT.05"
    if user_rt not in rt_totals:
        rt_totals[user_rt] = 0.0
    if "RT.06" not in rt_totals:
        rt_totals["RT.06"] = 0.0

    sorted_rts = sorted(rt_totals.items(), key=lambda x: x[1], reverse=True)
    challenge_teams = [
        {
            "name": f"{rt_name} (Anda)" if rt_name == user_rt else rt_name,
            "kg": kg,
            "max": 30.0,
            "isYou": rt_name == user_rt,
        }
        for rt_name, kg in sorted_rts[:3]
    ]

    # Personal community challenges derived from user's real scans
    my_scans = db.query(ScanLog).filter(ScanLog.user_id == current_user.id).all()
    my_total_kg = round(sum(s.weight_kg for s in my_scans), 2)
    my_scan_count = len(my_scans)

    return {
        "member_count": len(users),
        "user_rt": user_rt,
        "feed": feed,
        "challenge": {
            "title": "Kompetisi RT Terhijau",
            "subtitle": "Dihitung real-time dari setiap scan warga",
            "target_kg": 30.0,
            "teams": challenge_teams,
            "personal_challenges": [
                {
                    "emoji": "🌿",
                    "title": "Pilah Rutin Mingguan",
                    "desc": "Catat minimal 5 aktivitas scan sampah melalui WasteWise",
                    "pts": 200,
                    "progress": min(my_scan_count, 5),
                    "total": 5,
                    "color": "#2D7A3A",
                },
                {
                    "emoji": "♻️",
                    "title": "Pejuang Daur Ulang",
                    "desc": "Kumpulkan total 5 kg sampah terpilah yang tercatat di DB",
                    "pts": 300,
                    "progress": min(my_total_kg, 5.0),
                    "total": 5.0,
                    "color": "#2563EB",
                },
            ],
        },
        "leaderboard": {
            "rows": leaderboard,
            "my_rank": my_rank,
            "total_members": len(users),
        },
    }


@router.post("/posts", status_code=status.HTTP_201_CREATED)
async def create_post(
    payload: PostCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = CommunityPost(
        user_id=current_user.id,
        content=payload.content.strip(),
        tag=payload.tag.strip() or "Diskusi",
        trending=False,
    )
    db.add(post)
    db.flush()
    advance_user_missions(db, current_user, {"post_count": 1.0})
    db.commit()
    db.refresh(post)

    await realtime_manager.broadcast("data_updated", {"source": "community", "post_id": post.id})
    return _serialize_post(db, post, current_user.id)


@router.post("/posts/{post_id}/like")
async def toggle_like(
    post_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Postingan tidak ditemukan.")

    existing = (
        db.query(PostLike)
        .filter(PostLike.post_id == post_id, PostLike.user_id == current_user.id)
        .first()
    )
    if existing:
        db.delete(existing)
        liked = False
    else:
        db.add(PostLike(post_id=post_id, user_id=current_user.id))
        advance_user_missions(db, current_user, {"like_count": 1.0})
        liked = True

    db.commit()
    likes_count = db.query(PostLike).filter(PostLike.post_id == post_id).count()

    await realtime_manager.broadcast("data_updated", {"source": "community", "post_id": post_id})
    return {"post_id": str(post_id), "liked": liked, "likes": likes_count}


@router.post("/posts/{post_id}/comments", status_code=status.HTTP_201_CREATED)
async def add_comment(
    post_id: int,
    payload: CommentCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Postingan tidak ditemukan.")

    comment = PostComment(
        post_id=post_id,
        user_id=current_user.id,
        content=payload.content.strip(),
    )
    db.add(comment)
    db.commit()

    await realtime_manager.broadcast("data_updated", {"source": "community", "post_id": post_id})
    return _serialize_post(db, post, current_user.id)
