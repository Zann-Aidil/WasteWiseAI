"""SQLAlchemy ORM models for WasteWise MySQL database (db_bank_sampah)."""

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
    __tablename__ = "pengguna"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    name = Column("nama", String(120), nullable=False)
    email = Column("email", String(160), unique=True, index=True, nullable=False)
    phone = Column("no_hp", String(30), default="")
    password_hash = Column("kata_sandi_hash", String(255), nullable=False)
    avatar = Column("inisial_avatar", String(10), default="")
    level = Column("level", Integer, default=1)
    level_name = Column("nama_level", String(50), default="Eco Starter")
    xp = Column("xp", Integer, default=0)
    xp_max = Column("xp_maksimal", Integer, default=500)
    green_points = Column("poin_hijau", Integer, default=0)
    total_points_earned = Column("total_poin_masuk", Integer, default=0)
    total_points_spent = Column("total_poin_keluar", Integer, default=0)
    kelurahan = Column("kelurahan", String(120), default="Kel. Medan Baru")
    rt = Column("rt", String(30), default="RT.05")
    created_at = Column("dibuat_pada", DateTime, default=utcnow)
    last_login = Column("terakhir_masuk", DateTime, nullable=True)

    scans = relationship("ScanLog", back_populates="user")
    posts = relationship("CommunityPost", back_populates="user")


class WasteCategory(Base):
    __tablename__ = "kategori_sampah"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    slug = Column("kode_kategori", String(50), unique=True, nullable=False)
    title = Column("nama_kategori", String(100), nullable=False)
    short_label = Column("label_singkat", String(40), nullable=False)
    subtitle = Column("subjudul", String(120), default="")
    description = Column("deskripsi", Text, default="")
    emoji = Column("kode_ikon", String(16), default="♻️")
    color = Column("warna", String(20), default="#2D7A3A")
    color_soft = Column("warna_lembut", String(20), default="#E8F5E9")
    points_per_kg = Column("poin_per_kg", Integer, default=50)
    xp_per_kg = Column("xp_per_kg", Integer, default=80)
    co2_per_kg = Column("co2_per_kg", Float, default=0.75)
    water_per_kg = Column("air_per_kg", Float, default=10.0)
    energy_per_kg = Column("energi_per_kg", Float, default=1.5)
    steps_json = Column("langkah_json", Text, default="[]")
    step_desc = Column("panduan_kelola", Text, default="")

    scans = relationship("ScanLog", back_populates="category")


class ScanLog(Base):
    __tablename__ = "riwayat_scan"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    user_id = Column("id_pengguna", Integer, ForeignKey("pengguna.id"), index=True, nullable=False)
    category_id = Column("id_kategori", Integer, ForeignKey("kategori_sampah.id"), index=True, nullable=False)
    item_name = Column("nama_barang", String(140), nullable=False)
    scan_method = Column("metode_scan", String(30), default="photo")
    scan_code = Column("kode_scan", String(120), default="")
    weight_kg = Column("berat_kg", Float, nullable=False)
    points_earned = Column("poin_didapat", Integer, nullable=False)
    xp_earned = Column("xp_didapat", Integer, nullable=False)
    co2_saved = Column("co2_dihemat", Float, nullable=False)
    notes = Column("catatan", Text, default="")
    report_hotspot = Column("lapor_hotspot", Boolean, default=False)
    latitude = Column("lintang", Float, nullable=True)
    longitude = Column("bujur", Float, nullable=True)
    created_at = Column("dibuat_pada", DateTime, default=utcnow, index=True)

    user = relationship("User", back_populates="scans")
    category = relationship("WasteCategory", back_populates="scans")


class PointTransaction(Base):
    __tablename__ = "transaksi_poin"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    user_id = Column("id_pengguna", Integer, ForeignKey("pengguna.id"), index=True, nullable=False)
    tx_type = Column("jenis_transaksi", String(20), nullable=False)  # earn | spend
    amount = Column("jumlah_poin", Integer, nullable=False)
    title = Column("judul", String(180), nullable=False)
    emoji = Column("kode_ikon", String(16), default="🪙")
    reference_type = Column("jenis_referensi", String(40), default="scan")
    reference_id = Column("id_referensi", Integer, nullable=True)
    created_at = Column("dibuat_pada", DateTime, default=utcnow, index=True)


class Reward(Base):
    __tablename__ = "katalog_voucher"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    title = Column("judul", String(120), nullable=False)
    category = Column("kategori", String(40), default="Tagihan")
    merchant_name = Column("nama_mitra", String(100), default="Mitra WasteWise")
    description = Column("deskripsi", Text, default="")
    icon = Column("ikon_brand", String(40), default="gift")
    emoji = Column("kode_prefix", String(16), default="VCR")
    points_cost = Column("biaya_poin", Integer, nullable=False)
    value_label = Column("nilai_voucher", String(80), nullable=False)
    min_transaction = Column("min_transaksi", String(80), default="Tanpa minimum transaksi")
    validity_days = Column("masa_berlaku_hari", Integer, default=30)
    quota_per_user = Column("kuota_per_pengguna", Integer, default=3)
    requires_target = Column("wajib_tujuan", Boolean, default=False)
    target_label = Column("label_tujuan", String(80), default="")
    target_placeholder = Column("contoh_tujuan", String(100), default="")
    terms_json = Column("syarat_ketentuan_json", Text, default="[]")
    how_to_use_json = Column("cara_pakai_json", Text, default="[]")
    featured = Column("unggulan", Boolean, default=False)
    color = Column("warna", String(20), default="#1E6B34")
    color_soft = Column("warna_lembut", String(20), default="#E7F3EA")
    stock_label = Column("label_stok", String(40), default="Tersedia")
    stock_count = Column("jumlah_stok", Integer, default=50)


class RewardRedemption(Base):
    __tablename__ = "penukaran_voucher"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    user_id = Column("id_pengguna", Integer, ForeignKey("pengguna.id"), index=True, nullable=False)
    reward_id = Column("id_voucher", Integer, ForeignKey("katalog_voucher.id"), nullable=False)
    points_spent = Column("poin_terpakai", Integer, nullable=False)
    voucher_code = Column("kode_voucher", String(40), unique=True, nullable=False)
    serial_number = Column("nomor_seri", String(40), default="")
    target_account = Column("akun_tujuan", String(120), default="")
    redemption_note = Column("catatan_penukaran", String(200), default="")
    status = Column("status", String(30), default="active")  # active | claimed | used | expired
    expires_at = Column("berlaku_sampai", DateTime, nullable=True)
    used_at = Column("dipakai_pada", DateTime, nullable=True)
    created_at = Column("dibuat_pada", DateTime, default=utcnow)


class Mission(Base):
    __tablename__ = "daftar_misi"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    code = Column("kode_misi", String(60), unique=True, nullable=False)
    period_type = Column("jenis_periode", String(20), nullable=False)  # daily | weekly
    emoji = Column("kode_ikon", String(16), default="🎯")
    title = Column("judul", String(160), nullable=False)
    points_reward = Column("hadiah_poin", Integer, nullable=False)
    target_value = Column("nilai_target", Float, nullable=False)
    metric_type = Column("jenis_metrik", String(30), nullable=False)
    color = Column("warna", String(20), default="#2D7A3A")


class UserMission(Base):
    __tablename__ = "progres_misi"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    user_id = Column("id_pengguna", Integer, ForeignKey("pengguna.id"), index=True, nullable=False)
    mission_id = Column("id_misi", Integer, ForeignKey("daftar_misi.id"), index=True, nullable=False)
    period_key = Column("kunci_periode", String(20), nullable=False)
    progress = Column("progres", Float, default=0.0)
    completed = Column("selesai", Boolean, default=False)
    reward_claimed = Column("hadiah_diklaim", Boolean, default=False)
    updated_at = Column("diperbarui_pada", DateTime, default=utcnow)


class MapMarker(Base):
    __tablename__ = "titik_peta"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    name = Column("nama_lokasi", String(140), nullable=False)
    marker_type = Column("jenis_titik", String(30), nullable=False)  # bank | hotspot | critical | truck
    address = Column("alamat", String(200), default="")
    x = Column("posisi_x", Float, default=0.5)
    y = Column("posisi_y", Float, default=0.5)
    latitude = Column("lintang", Float, nullable=True)
    longitude = Column("bujur", Float, nullable=True)
    urgent = Column("darurat", Boolean, default=False)
    status = Column("status", String(30), default="active")
    description = Column("keterangan", Text, default="")
    reported_by_user_id = Column("dilaporkan_oleh", Integer, ForeignKey("pengguna.id"), nullable=True)
    created_at = Column("dibuat_pada", DateTime, default=utcnow)


class PickupSchedule(Base):
    __tablename__ = "jadwal_jemput"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    waste_type = Column("jenis_sampah", String(120), nullable=False)
    icon = Column("ikon", String(30), default="leaf")
    color = Column("warna", String(20), default="#2D7A3A")
    color_soft = Column("warna_lembut", String(20), default="#E8F5E9")
    driver = Column("petugas_armada", String(140), nullable=False)
    status = Column("status", String(30), default="scheduled")
    status_label = Column("label_status", String(40), default="Terjadwal")
    points = Column("estimasi_poin", Integer, default=45)
    time_label = Column("waktu_jemput", String(60), default="Besok 07:15")
    weight_label = Column("estimasi_berat", String(40), nullable=True)


class CommunityPost(Base):
    __tablename__ = "postingan_warga"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    user_id = Column("id_pengguna", Integer, ForeignKey("pengguna.id"), index=True, nullable=False)
    content = Column("isi_postingan", Text, nullable=False)
    tag = Column("label_topik", String(40), default="Diskusi")
    trending = Column("populer", Boolean, default=False)
    created_at = Column("dibuat_pada", DateTime, default=utcnow)

    user = relationship("User", back_populates="posts")


class PostLike(Base):
    __tablename__ = "suka_postingan"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    post_id = Column("id_postingan", Integer, ForeignKey("postingan_warga.id"), index=True, nullable=False)
    user_id = Column("id_pengguna", Integer, ForeignKey("pengguna.id"), index=True, nullable=False)


class PostComment(Base):
    __tablename__ = "komentar_postingan"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    post_id = Column("id_postingan", Integer, ForeignKey("postingan_warga.id"), index=True, nullable=False)
    user_id = Column("id_pengguna", Integer, ForeignKey("pengguna.id"), index=True, nullable=False)
    content = Column("isi_komentar", Text, nullable=False)
    created_at = Column("dibuat_pada", DateTime, default=utcnow)
