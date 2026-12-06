"""Idempotent initial database seeding for WasteWise."""

import json
from datetime import timedelta

from sqlalchemy.orm import Session

from models import (
    CommunityPost,
    MapMarker,
    Mission,
    PickupSchedule,
    PointTransaction,
    PostComment,
    PostLike,
    Reward,
    ScanLog,
    User,
    WasteCategory,
)
from security import hash_password
from services import apply_xp_and_points, current_period_key, utcnow


def seed_database(db: Session) -> None:
    """Populate initial master data and demo records if database is empty."""
    # 1. Waste categories
    if db.query(WasteCategory).count() == 0:
        categories = [
            WasteCategory(
                slug="organik",
                title="Sampah Organik",
                short_label="Organik",
                subtitle="Sisa Makanan, Sayur & Daun",
                description="Sampah yang berasal dari bahan alami dan dapat terurai menjadi kompos atau eco-enzyme.",
                emoji="🥬",
                color="#2D7A3A",
                color_soft="#E8F5E9",
                points_per_kg=50,
                xp_per_kg=80,
                co2_per_kg=0.75,
                water_per_kg=8.0,
                energy_per_kg=1.2,
                steps_json=json.dumps([
                    {"icon": "✂️", "label": "Cacah Kecil"},
                    {"icon": "🍂", "label": "Pisah Basah"},
                    {"icon": "🌱", "label": "Kompos"},
                ]),
                step_desc="Pisahkan dari plastik pembungkus, potong kecil-kecil, lalu setor ke komposter atau Bank Sampah.",
            ),
            WasteCategory(
                slug="plastik",
                title="Plastik PET & Kemasan",
                short_label="Plastik",
                subtitle="Botol Minum, Gelas & Kemasan Bersih",
                description="Plastik daur ulang bernilai ekonomi tinggi untuk diolah kembali menjadi bijih plastik.",
                emoji="🧴",
                color="#2563EB",
                color_soft="#EFF6FF",
                points_per_kg=100,
                xp_per_kg=140,
                co2_per_kg=1.5,
                water_per_kg=18.0,
                energy_per_kg=5.0,
                steps_json=json.dumps([
                    {"icon": "💦", "label": "Bilas"},
                    {"icon": "🗜️", "label": "Pipihkan"},
                    {"icon": "♻️", "label": "Daur Ulang"},
                ]),
                step_desc="Kosongkan isi, bilas ringan hingga kering, lepaskan label bila perlu, lalu pipihkan.",
            ),
            WasteCategory(
                slug="kertas",
                title="Kertas & Kardus",
                short_label="Kertas",
                subtitle="Kardus, Koran & Kertas HVS",
                description="Serat selulosa kering yang dapat didaur ulang menjadi bubur kertas dan kemasan baru.",
                emoji="📦",
                color="#F59E0B",
                color_soft="#FFFBEB",
                points_per_kg=75,
                xp_per_kg=100,
                co2_per_kg=0.9,
                water_per_kg=14.0,
                energy_per_kg=3.0,
                steps_json=json.dumps([
                    {"icon": "🧻", "label": "Jaga Kering"},
                    {"icon": "📐", "label": "Lipat Rapi"},
                    {"icon": "📦", "label": "Ikat"},
                ]),
                step_desc="Pastikan kertas tidak terkena minyak atau air, lipat kardus agar ringkas sebelum disetor.",
            ),
            WasteCategory(
                slug="elektronik",
                title="Elektronik & B3",
                short_label="B3",
                subtitle="Baterai, Kabel, Lampu & E-Waste",
                description="Limbah bahan berbahaya dan beracun serta perangkat elektronik yang butuh penanganan khusus.",
                emoji="⚡",
                color="#EF4444",
                color_soft="#FEF2F2",
                points_per_kg=350,
                xp_per_kg=400,
                co2_per_kg=2.4,
                water_per_kg=25.0,
                energy_per_kg=9.0,
                steps_json=json.dumps([
                    {"icon": "🔋", "label": "Pisahkan"},
                    {"icon": "🧤", "label": "Bungkus Aman"},
                    {"icon": "🏭", "label": "Drop-Point"},
                ]),
                step_desc="Jangan dibuang ke tempat sampah biasa; serahkan ke Drop-Point B3 / Bank Sampah Induk.",
            ),
        ]
        db.add_all(categories)
        db.flush()

    # 2. Rewards
    if db.query(Reward).count() == 0:
        db.add_all([
            Reward(title="Diskon Tagihan PLN", icon="zap", emoji="⚡", points_cost=500, value_label="Rp25.000", color="#F59E0B", color_soft="#FFFBEB", stock_label="Tersedia", stock_count=40),
            Reward(title="Voucher Belanja", icon="shopping-bag", emoji="🛍️", points_cost=800, value_label="Rp40.000", color="#2D7A3A", color_soft="#E8F5E9", stock_label="Tersedia", stock_count=30),
            Reward(title="Beasiswa Anak", icon="book", emoji="📚", points_cost=300, value_label="Donasi sosial", color="#2563EB", color_soft="#EFF6FF", stock_label="Donasi", stock_count=99),
            Reward(title="Tanam 1 Pohon", icon="feather", emoji="🌱", points_cost=200, value_label="Kawasan kritis", color="#00897B", color_soft="#E0F2F1", stock_label="Hijau", stock_count=99),
            Reward(title="Transportasi Umum", icon="navigation", emoji="🚌", points_cost=1500, value_label="Diskon 30%", color="#7C3AED", color_soft="#F5F3FF", stock_label="Terbatas", stock_count=15),
            Reward(title="Kuota Internet", icon="wifi", emoji="📡", points_cost=1000, value_label="5 GB gratis", color="#EF4444", color_soft="#FEF2F2", stock_label="Tersedia", stock_count=25),
        ])
        db.flush()

    # 3. Missions
    if db.query(Mission).count() == 0:
        db.add_all([
            Mission(code="daily_scan_3", period_type="daily", emoji="📸", title="Scan 3 item sampah hari ini", points_reward=30, target_value=3, metric_type="scan_count", color="#2D7A3A"),
            Mission(code="daily_like_2", period_type="daily", emoji="🤝", title="Like 2 postingan komunitas", points_reward=10, target_value=2, metric_type="like_count", color="#00897B"),
            Mission(code="daily_organik_1", period_type="daily", emoji="🌿", title="Catat 1 sampah organik", points_reward=25, target_value=1, metric_type="organik_count", color="#16A34A"),
            Mission(code="weekly_kg_3", period_type="weekly", emoji="🏆", title="Kumpulkan total 3 kg sampah pilah", points_reward=100, target_value=3, metric_type="total_kg", color="#F59E0B"),
            Mission(code="weekly_post_1", period_type="weekly", emoji="📣", title="Bagikan 1 info di forum warga", points_reward=50, target_value=1, metric_type="post_count", color="#7C3AED"),
        ])
        db.flush()

    # 4. Pickup schedules
    if db.query(PickupSchedule).count() == 0:
        db.add_all([
            PickupSchedule(waste_type="Sampah Organik", icon="leaf", color="#2D7A3A", color_soft="#E8F5E9", driver="Armada A-07 · Pak Wahyu", status="scheduled", status_label="Terjadwal", points=45, time_label="Besok 07:15", weight_label=None),
            PickupSchedule(waste_type="Plastik & Kertas", icon="recycle", color="#2563EB", color_soft="#EFF6FF", driver="Bank Sampah Digital RT.05", status="processing", status_label="Diproses", points=70, time_label="Hari ini", weight_label="1,2 kg"),
            PickupSchedule(waste_type="Elektronik & B3", icon="cpu", color="#F59E0B", color_soft="#FFFBEB", driver="Drop-point KLHK · 0,4 km", status="done", status_label="Selesai", points=150, time_label="3 hari lalu", weight_label="0,4 kg"),
        ])
        db.flush()

    # 5. Map markers
    if db.query(MapMarker).count() == 0:
        db.add_all([
            MapMarker(name="Bank Sampah Induk RT.05", marker_type="bank", address="Jl. Dr. Mansyur No. 12, Medan Baru", x=0.18, y=0.62, latitude=3.5621, longitude=98.6562, urgent=False, status="active", description="Menerima setoran Organik, Plastik, Kertas, dan penukaran Green Points."),
            MapMarker(name="TPS 3R Sudirman", marker_type="bank", address="Jl. Jend. Sudirman No. 45", x=0.72, y=0.30, latitude=3.5712, longitude=98.6725, urgent=False, status="active", description="Fasilitas pemilahan terpadu & kompos skala lingkungan."),
            MapMarker(name="Hotspot: Pasar Lama", marker_type="hotspot", address="Area belakang Pasar Lama, RT.03", x=0.55, y=0.55, latitude=3.5680, longitude=98.6650, urgent=False, status="active", description="Timbulan sampah pasar terdeteksi meningkat pada jam sore."),
            MapMarker(name="Hotspot Kritis: Gang Buntu", marker_type="critical", address="Gang Buntu, RT.02", x=0.35, y=0.20, latitude=3.5640, longitude=98.6610, urgent=True, status="active", description="Tumpukan sampah liar dilaporkan warga dan perlu pengangkutan segera."),
            MapMarker(name="Armada A-07 (Pak Wahyu)", marker_type="truck", address="Sedang melintas Jl. Patimura", x=0.62, y=0.70, latitude=3.5665, longitude=98.6680, urgent=False, status="active", description="Armada penjemputan sampah organik terjadwal."),
            MapMarker(name="Armada B-03 (Bank Sampah)", marker_type="truck", address="Area Medan Baru Timur", x=0.82, y=0.38, latitude=3.5700, longitude=98.6760, urgent=False, status="active", description="Armada khusus pengumpulan plastik & kertas."),
        ])
        db.flush()

    # 6. Demo users, scan history, community posts (so analytics & leaderboard feel alive)
    if db.query(User).count() == 0:
        pw_hash = hash_password("123456")
        demo_users = [
            User(name="Budi Santoso", email="budi@wastewise.id", phone="081234567890", password_hash=pw_hash, avatar="BS", kelurahan="Kel. Medan Baru", rt="RT.05", green_points=1450, total_points_earned=1950, total_points_spent=500, xp=1550, level=3, level_name="Eco Hero", xp_max=3000),
            User(name="Rina Wulandari", email="rina@wastewise.id", phone="081234567891", password_hash=pw_hash, avatar="RW", kelurahan="Kel. Medan Baru", rt="RT.05", green_points=2420, total_points_earned=2420, total_points_spent=0, xp=2800, level=3, level_name="Eco Hero", xp_max=3000),
            User(name="Ahmad Fauzi", email="ahmad@wastewise.id", phone="081234567892", password_hash=pw_hash, avatar="AF", kelurahan="Kel. Medan Baru", rt="RT.06", green_points=1890, total_points_earned=1890, total_points_spent=0, xp=2100, level=3, level_name="Eco Hero", xp_max=3000),
            User(name="Sari Rahayu", email="sari@wastewise.id", phone="081234567893", password_hash=pw_hash, avatar="SR", kelurahan="Kel. Medan Baru", rt="RT.05", green_points=1620, total_points_earned=1620, total_points_spent=0, xp=1700, level=3, level_name="Eco Hero", xp_max=3000),
            User(name="Dewi Lestari", email="dewi@wastewise.id", phone="081234567894", password_hash=pw_hash, avatar="DL", kelurahan="Kel. Medan Baru", rt="RT.06", green_points=1210, total_points_earned=1210, total_points_spent=0, xp=1250, level=3, level_name="Eco Hero", xp_max=3000),
        ]
        db.add_all(demo_users)
        db.flush()

        cats = {c.slug: c for c in db.query(WasteCategory).all()}
        now = utcnow()
        budi, rina, ahmad, sari, dewi = demo_users

        sample_scans = [
            (budi, cats["organik"], "Sisa Sayuran Dapur", "photo", 0.9, 1),
            (budi, cats["plastik"], "Botol Air Mineral PET", "barcode", 0.6, 2),
            (budi, cats["kertas"], "Kardus Paket Belanja", "manual", 1.1, 3),
            (budi, cats["organik"], "Daun Kering Halaman", "photo", 0.8, 5),
            (budi, cats["elektronik"], "Baterai & Charger Bekas", "qr", 0.3, 6),
            (budi, cats["plastik"], "Galon & Kemasan HDPE", "barcode", 1.2, 12),
            (budi, cats["organik"], "Sisa Makanan Organik", "photo", 1.5, 19),
            (rina, cats["plastik"], "Botol PET Kumpulan RT", "qr", 2.8, 1),
            (rina, cats["elektronik"], "Lampu LED & Kabel Bekas", "qr", 1.1, 2),
            (rina, cats["organik"], "Kompos Rumah Tangga", "photo", 3.4, 4),
            (ahmad, cats["kertas"], "Tumpukan Arsip Kertas", "manual", 3.2, 2),
            (ahmad, cats["plastik"], "Botol Minuman Plastik", "barcode", 2.1, 3),
            (sari, cats["organik"], "Sampah Dapur RT.05", "photo", 2.9, 1),
            (dewi, cats["plastik"], "Kemasan Plastik Bersih", "barcode", 1.8, 2),
        ]
        for u, c, item, method, kg, days_ago in sample_scans:
            pts = round(kg * c.points_per_kg)
            xp = round(kg * c.xp_per_kg)
            co2 = round(kg * c.co2_per_kg, 2)
            ts = now - timedelta(days=days_ago)
            db.add(
                ScanLog(
                    user_id=u.id,
                    category_id=c.id,
                    item_name=item,
                    scan_method=method,
                    weight_kg=kg,
                    points_earned=pts,
                    xp_earned=xp,
                    co2_saved=co2,
                    created_at=ts,
                )
            )
            if u.id == budi.id:
                db.add(
                    PointTransaction(
                        user_id=u.id,
                        tx_type="earn",
                        amount=pts,
                        title=f"Scan {item} ({kg} kg)",
                        emoji=c.emoji,
                        reference_type="scan",
                        created_at=ts,
                    )
                )

        db.add(
            PointTransaction(
                user_id=budi.id,
                tx_type="spend",
                amount=500,
                title="Tukar: Diskon Tagihan PLN",
                emoji="⚡",
                reference_type="redeem",
                created_at=now - timedelta(days=4),
            )
        )

        # Community posts
        p1 = CommunityPost(
            user_id=sari.id,
            content="Warga RT.05, besok jadwal pengambilan sampah elektronik! Kumpulkan HP rusak, charger, atau lampu LED sebelum jam 07.00. Setiap transaksi langsung tercatat di WasteWise!",
            tag="Pengumuman",
            trending=True,
            created_at=now - timedelta(hours=2),
        )
        p2 = CommunityPost(
            user_id=rina.id,
            content="Barusan scan dan setor 2,8 kg botol PET ke Bank Sampah Induk. Poin langsung masuk ke Reward dan Leaderboard RT.05 ikut naik!",
            tag="Berbagi Aksi",
            trending=False,
            created_at=now - timedelta(hours=5),
        )
        p3 = CommunityPost(
            user_id=budi.id,
            content="Sudah tukar 500 Green Points jadi diskon tagihan PLN Rp25.000! Kodenya langsung keluar di aplikasi.",
            tag="Reward",
            trending=False,
            created_at=now - timedelta(days=1),
        )
        db.add_all([p1, p2, p3])
        db.flush()

        db.add_all([
            PostLike(post_id=p1.id, user_id=budi.id),
            PostLike(post_id=p1.id, user_id=rina.id),
            PostLike(post_id=p2.id, user_id=budi.id),
            PostComment(post_id=p1.id, user_id=budi.id, content="Siap Bu RT, sudah saya pilah dari kemarin!", created_at=now - timedelta(hours=1)),
        ])

    db.commit()
