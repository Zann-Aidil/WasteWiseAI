"""FastAPI entrypoint for WasteWise backend with MySQL (XAMPP) and WebSocket realtime."""

from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from config import DATABASE_URL, MYSQL_DATABASE
from database import Base, SessionLocal, engine, ensure_mysql_database, ensure_schema_columns
from realtime import realtime_manager
from routers import analytics, auth, community, dashboard, map_markers, rewards, scans
from seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Ensure MySQL database exists, create tables, and seed initial data on startup."""
    ensure_mysql_database()
    Base.metadata.create_all(bind=engine)
    ensure_schema_columns(engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="WasteWise API",
    description="Backend real-time terintegrasi MySQL (XAMPP) untuk aplikasi WasteWise.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(scans.router)
app.include_router(map_markers.router)
app.include_router(community.router)
app.include_router(rewards.router)
app.include_router(analytics.router)


@app.get("/api/health")
def health_check():
    db_type = "mysql" if DATABASE_URL.startswith("mysql") else "sqlite"
    return {
        "status": "ok",
        "service": "WasteWise API",
        "database": db_type,
        "database_name": MYSQL_DATABASE if db_type == "mysql" else "sqlite",
    }


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await realtime_manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        realtime_manager.disconnect(websocket)
    except Exception:
        realtime_manager.disconnect(websocket)
