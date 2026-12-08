"""SQLAlchemy database engine, session dependency, and MySQL auto-creation."""

from collections.abc import Generator

import pymysql
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import Session, declarative_base, sessionmaker

from config import (
    DATABASE_URL,
    MYSQL_DATABASE,
    MYSQL_HOST,
    MYSQL_PASSWORD,
    MYSQL_PORT,
    MYSQL_USER,
)


def ensure_mysql_database() -> None:
    """Create the target MySQL database on XAMPP if it does not exist yet."""
    if not DATABASE_URL.startswith("mysql+pymysql://"):
        return
    conn = pymysql.connect(
        host=MYSQL_HOST,
        port=MYSQL_PORT,
        user=MYSQL_USER,
        password=MYSQL_PASSWORD,
        charset="utf8mb4",
        autocommit=True,
    )
    try:
        with conn.cursor() as cursor:
            cursor.execute(
                f"CREATE DATABASE IF NOT EXISTS `{MYSQL_DATABASE}` "
                "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
            )
    finally:
        conn.close()


def create_app_engine(db_url: str = DATABASE_URL):
    """Create a configured SQLAlchemy engine for MySQL or SQLite."""
    if db_url.startswith("sqlite"):
        return create_engine(
            db_url,
            connect_args={"check_same_thread": False},
        )
    return create_engine(
        db_url,
        pool_pre_ping=True,
        pool_recycle=3600,
    )


engine = create_app_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """Yield a request-scoped SQLAlchemy session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_schema_columns(target_engine=engine) -> None:
    """Safely add newly introduced voucher columns to existing SQLite/SQL tables without data loss."""
    inspector = inspect(target_engine)
    table_names = set(inspector.get_table_names())

    migrations: dict[str, list[tuple[str, str]]] = {
        "katalog_voucher": [
            ("kategori", "VARCHAR(40) DEFAULT 'Tagihan'"),
            ("nama_mitra", "VARCHAR(100) DEFAULT 'Mitra WasteWise'"),
            ("deskripsi", "TEXT NULL"),
            ("min_transaksi", "VARCHAR(80) DEFAULT 'Tanpa minimum transaksi'"),
            ("masa_berlaku_hari", "INTEGER DEFAULT 30"),
            ("kuota_per_pengguna", "INTEGER DEFAULT 3"),
            ("wajib_tujuan", "BOOLEAN DEFAULT 0"),
            ("label_tujuan", "VARCHAR(80) DEFAULT ''"),
            ("contoh_tujuan", "VARCHAR(100) DEFAULT ''"),
            ("syarat_ketentuan_json", "TEXT NULL"),
            ("cara_pakai_json", "TEXT NULL"),
            ("unggulan", "BOOLEAN DEFAULT 0"),
        ],
        "penukaran_voucher": [
            ("nomor_seri", "VARCHAR(40) DEFAULT ''"),
            ("akun_tujuan", "VARCHAR(120) DEFAULT ''"),
            ("catatan_penukaran", "VARCHAR(200) DEFAULT ''"),
            ("berlaku_sampai", "DATETIME NULL"),
            ("dipakai_pada", "DATETIME NULL"),
        ],
    }

    with target_engine.begin() as conn:
        for table_name, cols in migrations.items():
            if table_name not in table_names:
                continue
            existing_cols = {c["name"] for c in inspector.get_columns(table_name)}
            for col_name, col_ddl in cols:
                if col_name not in existing_cols:
                    conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_ddl}"))
