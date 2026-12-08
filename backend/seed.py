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
    RewardRedemption,
    ScanLog,
    User,
    WasteCategory,
)
from security import hash_password
from services import utcnow


def seed_database(db: Session) -> None:
    """Populate initial master data and upgrade Indonesian brand voucher catalog idempotently."""
    # 1. Waste categories (WCAG AA compliant high-contrast colors)
    if db.query(WasteCategory).count() == 0:
        categories = [
            WasteCategory(
                slug="organik",
                title="Sampah Organik",
                short_label="Organik",
                subtitle="Sisa makanan, sayur, dan daun",
                description="Sampah dari bahan alami yang bisa diolah menjadi kompos atau eco-enzyme.",
                emoji="ORG",
                color="#1E6B34",
                color_soft="#E7F3EA",
                points_per_kg=50,
                xp_per_kg=80,
                co2_per_kg=0.75,
                water_per_kg=8.0,
                energy_per_kg=1.2,
                steps_json=json.dumps([
                    {"icon": "1", "label": "Cacah Kecil"},
                    {"icon": "2", "label": "Pisah Basah"},
                    {"icon": "3", "label": "Kompos"},
                ]),
                step_desc="Pisahkan dari plastik pembungkus, potong kecil, lalu setor ke komposter atau Bank Sampah.",
            ),
            WasteCategory(
                slug="plastik",
                title="Plastik PET & Kemasan",
                short_label="Plastik",
                subtitle="Botol minum, gelas, dan kemasan bersih",
                description="Plastik daur ulang bernilai ekonomi untuk diolah kembali menjadi bijih plastik.",
                emoji="PLS",
                color="#1D4ED8",
                color_soft="#DBEAFE",
                points_per_kg=100,
                xp_per_kg=140,
                co2_per_kg=1.5,
                water_per_kg=18.0,
                energy_per_kg=5.0,
                steps_json=json.dumps([
                    {"icon": "1", "label": "Bilas"},
                    {"icon": "2", "label": "Pipihkan"},
                    {"icon": "3", "label": "Daur Ulang"},
                ]),
                step_desc="Kosongkan isi, bilas hingga kering, lepas label bila perlu, lalu pipihkan.",
            ),
            WasteCategory(
                slug="kertas",
                title="Kertas & Kardus",
                short_label="Kertas",
                subtitle="Kardus, koran, dan kertas HVS",
                description="Serat selulosa kering yang dapat didaur ulang menjadi kemasan kertas baru.",
                emoji="KRT",
                color="#9A5B00",
                color_soft="#FEF3C7",
                points_per_kg=75,
                xp_per_kg=100,
                co2_per_kg=0.9,
                water_per_kg=14.0,
                energy_per_kg=3.0,
                steps_json=json.dumps([
                    {"icon": "1", "label": "Jaga Kering"},
                    {"icon": "2", "label": "Lipat Rapi"},
                    {"icon": "3", "label": "Ikat"},
                ]),
                step_desc="Pastikan kertas tidak terkena minyak atau air, lipat kardus agar ringkas sebelum disetor.",
            ),
            WasteCategory(
                slug="elektronik",
                title="Elektronik & B3",
                short_label="B3",
                subtitle="Baterai, kabel, lampu, dan perangkat rusak",
                description="Limbah bahan berbahaya dan beracun serta elektronik yang perlu penanganan khusus.",
                emoji="B3",
                color="#B91C1C",
                color_soft="#FEE2E2",
                points_per_kg=350,
                xp_per_kg=400,
                co2_per_kg=2.4,
                water_per_kg=25.0,
                energy_per_kg=9.0,
                steps_json=json.dumps([
                    {"icon": "1", "label": "Pisahkan"},
                    {"icon": "2", "label": "Bungkus Aman"},
                    {"icon": "3", "label": "Drop-Point"},
                ]),
                step_desc="Jangan buang ke tempat sampah biasa. Serahkan ke Drop-Point B3 atau Bank Sampah Induk.",
            ),
        ]
        db.add_all(categories)
        db.flush()

    # 2. Indonesian Brand Vouchers (13 vouchers across 12 major Indonesian brands)
    reward_blueprints = [
        {
            "title": "Token & Tagihan Listrik PLN",
            "legacy_titles": ["Diskon Tagihan PLN"],
            "category": "Tagihan & Energi",
            "merchant_name": "PLN Mobile (PT PLN Persero)",
            "description": "Voucher potongan langsung pembelian token listrik prabayar atau pembayaran tagihan listrik pascabayar melalui aplikasi PLN Mobile dan loket resmi.",
            "icon": "pln",
            "emoji": "PLN",
            "points_cost": 500,
            "value_label": "Voucher Rp25.000",
            "min_transaction": "Min. transaksi Rp50.000",
            "validity_days": 30,
            "quota_per_user": 3,
            "requires_target": True,
            "target_label": "ID Pelanggan / Nomor Meter PLN",
            "target_placeholder": "Contoh: 542100991234 (11-12 digit)",
            "featured": True,
            "color": "#9A5B00",
            "color_soft": "#FEF3C7",
            "stock_label": "Tersedia",
            "stock_count": 40,
            "terms": [
                "Berlaku untuk pembelian token prabayar maupun tagihan pascabayar di aplikasi PLN Mobile.",
                "Minimum nilai transaksi pembayaran Rp50.000 untuk satu nomor meter.",
                "Satu kode e-voucher hanya berlaku untuk 1 kali transaksi dan tidak dapat diuangkan.",
                "Maksimal penukaran 3 voucher PLN per akun selama periode program.",
            ],
            "how_to_use": [
                "Masukkan ID Pelanggan atau Nomor Meter PLN saat konfirmasi checkout penukaran.",
                "Salin kode e-voucher yang terbit pada menu Voucher Saya.",
                "Buka aplikasi PLN Mobile, pilih menu Kelistrikan, lalu tempel kode voucher pada kolom Promo.",
                "Tekan Tandai Sudah Dipakai setelah potongan tagihan berhasil diterapkan.",
            ],
        },
        {
            "title": "E-Voucher Belanja Indomaret",
            "legacy_titles": ["Voucher Belanja"],
            "category": "Minimarket",
            "merchant_name": "Indomaret & Klik Indomaret",
            "description": "E-voucher potongan belanja kebutuhan harian dan sembako di seluruh gerai Indomaret serta aplikasi Indomaret Poinku.",
            "icon": "indomaret",
            "emoji": "IDM",
            "points_cost": 500,
            "value_label": "Belanja Rp25.000",
            "min_transaction": "Min. belanja Rp40.000",
            "validity_days": 30,
            "quota_per_user": 3,
            "requires_target": False,
            "target_label": "",
            "target_placeholder": "",
            "featured": True,
            "color": "#1D4ED8",
            "color_soft": "#DBEAFE",
            "stock_label": "Tersedia",
            "stock_count": 35,
            "terms": [
                "Berlaku untuk pembelian sembako dan kebutuhan rumah tangga di gerai Indomaret nasional.",
                "Tidak berlaku untuk produk rokok, susu bayi di bawah 1 tahun, pulsa, dan pembayaran virtual.",
                "Tunjukkan barcode dan kode e-voucher dari menu Voucher Saya kepada kasir sebelum pembayaran.",
            ],
            "how_to_use": [
                "Redeem voucher menggunakan saldo Green Points yang mencukupi.",
                "Buka tab Voucher Saya saat berada di kasir Indomaret.",
                "Tunjukkan layar E-Tiket ber-barcode kepada petugas kasir untuk dipindai.",
            ],
        },
        {
            "title": "E-Voucher Belanja Alfamart",
            "legacy_titles": [],
            "category": "Minimarket",
            "merchant_name": "Alfamart & Alfagift",
            "description": "Potongan langsung belanja produk kebutuhan pokok rumah tangga di seluruh gerai Alfamart maupun pesanan online Alfagift.",
            "icon": "alfamart",
            "emoji": "ALF",
            "points_cost": 500,
            "value_label": "Belanja Rp25.000",
            "min_transaction": "Min. belanja Rp40.000",
            "validity_days": 30,
            "quota_per_user": 3,
            "requires_target": False,
            "target_label": "",
            "target_placeholder": "",
            "featured": False,
            "color": "#B91C1C",
            "color_soft": "#FEE2E2",
            "stock_label": "Tersedia",
            "stock_count": 32,
            "terms": [
                "Dapat digunakan di gerai fisik Alfamart atau dimasukkan pada menu Voucher di aplikasi Alfagift.",
                "Minimum total belanja Rp40.000 dalam satu struk transaksi.",
                "Kode voucher hanya dapat dipakai satu kali sebelum tanggal kedaluwarsa.",
            ],
            "how_to_use": [
                "Tukar Green Points dan buka detail e-voucher di tab Voucher Saya.",
                "Salin kode voucher untuk dipakai di Alfagift atau tunjukkan barcode di kasir Alfamart.",
            ],
        },
        {
            "title": "Voucher Belanja Tokopedia",
            "legacy_titles": ["Paket Pupuk Kompos & Eco-Enzyme"],
            "category": "E-Commerce",
            "merchant_name": "Tokopedia Official Promo",
            "description": "Kode promo potongan harga belanja produk ramah lingkungan, kebutuhan rumah, dan sembako di marketplace Tokopedia.",
            "icon": "tokopedia",
            "emoji": "TKP",
            "points_cost": 600,
            "value_label": "Diskon Rp30.000",
            "min_transaction": "Min. belanja Rp60.000",
            "validity_days": 30,
            "quota_per_user": 3,
            "requires_target": False,
            "target_label": "No. HP Akun Tokopedia (opsional)",
            "target_placeholder": "Contoh: 081234567890",
            "featured": True,
            "color": "#1E6B34",
            "color_soft": "#E7F3EA",
            "stock_label": "Tersedia",
            "stock_count": 40,
            "terms": [
                "Berlaku untuk pembelian di Power Merchant dan Official Store pada aplikasi Tokopedia.",
                "Minimum pembelanjaan produk Rp60.000 di luar ongkos kirim dan biaya layanan.",
                "Tidak dapat digabungkan dengan kode promo kupon toko yang sama.",
            ],
            "how_to_use": [
                "Klik Redeem Voucher Ini dan selesaikan konfirmasi penukaran poin.",
                "Salin kode voucher dari struk penukaran atau tab Voucher Saya.",
                "Pada halaman Pengiriman & Pembayaran Tokopedia, klik Makin Hemat Pakai Promo lalu tempel kode.",
            ],
        },
        {
            "title": "Voucher Belanja & Ongkir Shopee",
            "legacy_titles": [],
            "category": "E-Commerce",
            "merchant_name": "Shopee Indonesia",
            "description": "Voucher potongan belanja dan subsidi ongkos kirim untuk transaksi di Shopee Mall maupun Shopee Supermarket.",
            "icon": "shopee",
            "emoji": "SHP",
            "points_cost": 550,
            "value_label": "Voucher Rp25.000",
            "min_transaction": "Min. belanja Rp50.000",
            "validity_days": 30,
            "quota_per_user": 3,
            "requires_target": False,
            "target_label": "No. HP / Username Shopee (opsional)",
            "target_placeholder": "Contoh: 081234567890",
            "featured": True,
            "color": "#9A5B00",
            "color_soft": "#FEF3C7",
            "stock_label": "Tersedia",
            "stock_count": 30,
            "terms": [
                "Berlaku untuk metode pembayaran ShopeePay, Transfer Bank, dan Virtual Account.",
                "Minimum belanja Rp50.000 tidak termasuk produk digital dan logam mulia.",
            ],
            "how_to_use": [
                "Salin kode e-voucher yang terbit setelah proses redeem selesai.",
                "Buka aplikasi Shopee, masuk ke menu Saya > Voucher Saya > Masukkan Kode Voucher.",
                "Gunakan voucher saat checkout pesanan sebelum masa aktif habis.",
            ],
        },
        {
            "title": "Saldo GoPay Dompet Digital",
            "legacy_titles": [],
            "category": "E-Wallet",
            "merchant_name": "GoPay (PT GoTo Gojek Tokopedia)",
            "description": "Penukaran Green Points menjadi saldo dompet digital GoPay untuk pembayaran QRIS, GoFood, GoRide, dan tagihan.",
            "icon": "gopay",
            "emoji": "GPY",
            "points_cost": 450,
            "value_label": "Saldo Rp20.000",
            "min_transaction": "Nomor GoPay aktif",
            "validity_days": 30,
            "quota_per_user": 3,
            "requires_target": True,
            "target_label": "Nomor HP Akun GoPay",
            "target_placeholder": "Contoh: 081234567890",
            "featured": True,
            "color": "#1D4ED8",
            "color_soft": "#DBEAFE",
            "stock_label": "Tersedia",
            "stock_count": 35,
            "terms": [
                "Pastikan nomor HP tujuan terdaftar aktif pada aplikasi GoPay atau Gojek.",
                "Kode top-up maupun pencairan saldo tidak dikenakan potongan biaya admin.",
                "Kesalahan pengisian nomor HP tujuan menjadi tanggung jawab pemilik akun.",
            ],
            "how_to_use": [
                "Masukkan nomor HP akun GoPay Anda pada tahap checkout penukaran.",
                "Simpan kode e-voucher dan nomor seri dari menu Voucher Saya.",
                "Tukarkan pada menu Redeem Kode Promo di aplikasi GoPay atau konter Bank Sampah mitra.",
            ],
        },
        {
            "title": "Saldo DANA Dompet Digital",
            "legacy_titles": [],
            "category": "E-Wallet",
            "merchant_name": "DANA Indonesia",
            "description": "Konversi poin daur ulang menjadi saldo dompet digital DANA siap pakai untuk transaksi QRIS di berbagai merchant.",
            "icon": "dana",
            "emoji": "DNA",
            "points_cost": 450,
            "value_label": "Saldo Rp20.000",
            "min_transaction": "Nomor DANA aktif",
            "validity_days": 30,
            "quota_per_user": 3,
            "requires_target": True,
            "target_label": "Nomor HP Akun DANA",
            "target_placeholder": "Contoh: 081234567890",
            "featured": False,
            "color": "#1D4ED8",
            "color_soft": "#DBEAFE",
            "stock_label": "Tersedia",
            "stock_count": 30,
            "terms": [
                "Nomor tujuan wajib sudah terdaftar sebagai pengguna aplikasi DANA Indonesia.",
                "Maksimal penukaran 3 voucher saldo DANA per akun warga setiap bulan.",
            ],
            "how_to_use": [
                "Isi nomor HP akun DANA dengan benar pada form konfirmasi redeem.",
                "Salin kode voucher yang muncul dan klaim melalui halaman Pocket / Voucher DANA.",
            ],
        },
        {
            "title": "Saldo OVO Cash",
            "legacy_titles": [],
            "category": "E-Wallet",
            "merchant_name": "OVO (PT Visionet Internasional)",
            "description": "Tukarkan poin sampah terpilah menjadi saldo OVO Cash untuk pembayaran parkir, merchant ritel, dan layanan Grab.",
            "icon": "ovo",
            "emoji": "OVO",
            "points_cost": 550,
            "value_label": "Saldo Rp25.000",
            "min_transaction": "Nomor OVO aktif",
            "validity_days": 30,
            "quota_per_user": 2,
            "requires_target": True,
            "target_label": "Nomor HP Akun OVO",
            "target_placeholder": "Contoh: 081234567890",
            "featured": False,
            "color": "#1D4ED8",
            "color_soft": "#DBEAFE",
            "stock_label": "Tersedia",
            "stock_count": 25,
            "terms": [
                "Berlaku untuk akun OVO Club maupun OVO Premier dengan nomor HP aktif.",
                "Voucher berlaku 30 hari sejak tanggal penukaran poin.",
            ],
            "how_to_use": [
                "Lengkapi nomor HP OVO pada halaman checkout lalu konfirmasi redeem.",
                "Masukkan kode e-voucher pada menu Promo & Voucher di aplikasi OVO.",
            ],
        },
        {
            "title": "Voucher GrabBike & GrabFood",
            "legacy_titles": ["Transportasi Umum"],
            "category": "Transportasi",
            "merchant_name": "Grab Indonesia",
            "description": "Voucher potongan perjalanan GrabBike, GrabCar, atau pesan antar makanan GrabFood di seluruh kota layanan Grab.",
            "icon": "grab",
            "emoji": "GRB",
            "points_cost": 400,
            "value_label": "Diskon Rp20.000",
            "min_transaction": "Min. transaksi Rp30.000",
            "validity_days": 14,
            "quota_per_user": 3,
            "requires_target": False,
            "target_label": "",
            "target_placeholder": "",
            "featured": True,
            "color": "#1E6B34",
            "color_soft": "#E7F3EA",
            "stock_label": "Terbatas",
            "stock_count": 18,
            "terms": [
                "Dapat digunakan untuk layanan GrabBike, GrabCar, maupun GrabFood di Indonesia.",
                "Masa aktif kode hadiah Grab berlaku 14 hari setelah poin ditukar.",
                "Stok bulanan terbatas, maksimal 3 klaim per akun warga.",
            ],
            "how_to_use": [
                "Tukar poin dan salin kode voucher dari menu Voucher Saya.",
                "Buka aplikasi Grab, pilih layanan perjalanan atau makanan, klik kolom Promo, lalu tempel kode.",
            ],
        },
        {
            "title": "Paket Data Telkomsel 5 GB",
            "legacy_titles": ["Kuota Internet"],
            "category": "Pulsa & Data",
            "merchant_name": "MyTelkomsel (PT Telekomunikasi Selular)",
            "description": "Voucher kuota internet Telkomsel 5 GB semua jaringan 24 jam dengan masa aktif 30 hari untuk kartu PraBayar.",
            "icon": "telkomsel",
            "emoji": "TSEL",
            "points_cost": 750,
            "value_label": "Kuota 5 GB / 30 Hari",
            "min_transaction": "Nomor Telkomsel aktif",
            "validity_days": 30,
            "quota_per_user": 2,
            "requires_target": True,
            "target_label": "Nomor HP Telkomsel Tujuan",
            "target_placeholder": "Contoh: 081234567890",
            "featured": True,
            "color": "#B91C1C",
            "color_soft": "#FEE2E2",
            "stock_label": "Tersedia",
            "stock_count": 25,
            "terms": [
                "Pastikan nomor tujuan merupakan nomor Telkomsel PraBayar (Simpati, Kartu AS, Loop, By.U) dalam masa aktif.",
                "Kuota berlaku nasional 24 jam selama 30 hari sejak diaktifkan.",
                "Poin yang sudah ditukar tidak dapat dikembalikan apabila nomor yang diinput tidak aktif.",
            ],
            "how_to_use": [
                "Masukkan nomor Telkomsel tujuan secara teliti pada halaman checkout.",
                "Salin kode voucher lalu klaim di aplikasi MyTelkomsel pada menu Tukar Voucher atau dial *133*Kode#.",
            ],
        },
        {
            "title": "E-Voucher BBM MyPertamina",
            "legacy_titles": ["Potongan Tagihan PDAM"],
            "category": "Tagihan & Energi",
            "merchant_name": "MyPertamina (PT Pertamina Persero)",
            "description": "E-voucher pembelian bahan bakar Pertamax Series, Dex Series, atau tabung Bright Gas melalui aplikasi MyPertamina.",
            "icon": "pertamina",
            "emoji": "PTM",
            "points_cost": 550,
            "value_label": "Voucher BBM Rp25.000",
            "min_transaction": "Min. transaksi Rp50.000",
            "validity_days": 30,
            "quota_per_user": 2,
            "requires_target": True,
            "target_label": "Nomor HP Akun MyPertamina",
            "target_placeholder": "Contoh: 081234567890",
            "featured": False,
            "color": "#1D4ED8",
            "color_soft": "#DBEAFE",
            "stock_label": "Tersedia",
            "stock_count": 28,
            "terms": [
                "Berlaku di SPBU Pertamina yang terintegrasi dengan pembayaran aplikasi MyPertamina.",
                "Khusus pembelian Pertamax, Pertamax Green 95, Pertamax Turbo, Pertamina Dex, atau Bright Gas.",
            ],
            "how_to_use": [
                "Masukkan nomor HP yang terdaftar di aplikasi MyPertamina saat checkout.",
                "Salin kode e-voucher lalu masukkan ke menu Voucher di aplikasi MyPertamina sebelum membayar di SPBU.",
            ],
        },
        {
            "title": "Donasi Beasiswa Anak Kitabisa",
            "legacy_titles": ["Beasiswa Anak"],
            "category": "Sosial & Alam",
            "merchant_name": "Kitabisa.com (Yayasan Kita Bisa)",
            "description": "Salurkan Green Points menjadi donasi bantuan perlengkapan sekolah dan beasiswa pendidikan anak Indonesia melalui Kitabisa.",
            "icon": "kitabisa",
            "emoji": "KTB",
            "points_cost": 250,
            "value_label": "Donasi Rp15.000",
            "min_transaction": "Tanpa minimum transaksi",
            "validity_days": 60,
            "quota_per_user": 5,
            "requires_target": False,
            "target_label": "Nama Donatur / Doa Dukungan (opsional)",
            "target_placeholder": "Contoh: Hamba Allah - Warga RT.05",
            "featured": False,
            "color": "#1D4ED8",
            "color_soft": "#DBEAFE",
            "stock_label": "Donasi",
            "stock_count": 99,
            "terms": [
                "Setiap penukaran 250 Green Points dikonversi menjadi donasi pendidikan senilai Rp15.000 di Kitabisa.",
                "Laporan penyaluran donasi kolektif warga dipublikasikan secara berkala.",
            ],
            "how_to_use": [
                "Pilih jumlah paket donasi yang ingin disalurkan pada halaman checkout.",
                "Bukti sertifikat donasi digital beserta nomor seri langsung tersimpan di tab Voucher Saya.",
            ],
        },
        {
            "title": "Donasi Tanam Pohon Kitabisa",
            "legacy_titles": ["Tanam 1 Pohon"],
            "category": "Sosial & Alam",
            "merchant_name": "Kitabisa x Kampanye Penghijauan",
            "description": "Tukar poin menjadi donasi penanaman 1 bibit pohon mangrove dan pohon pelindung di kawasan pesisir serta lahan kritis Indonesia.",
            "icon": "kitabisa",
            "emoji": "KTB",
            "points_cost": 200,
            "value_label": "1 Bibit Pohon",
            "min_transaction": "Tanpa minimum transaksi",
            "validity_days": 60,
            "quota_per_user": 5,
            "requires_target": False,
            "target_label": "Pesan Kampanye Hijau (opsional)",
            "target_placeholder": "Contoh: Hijaukan Bumi dari RT.05",
            "featured": False,
            "color": "#1E6B34",
            "color_soft": "#E7F3EA",
            "stock_label": "Donasi",
            "stock_count": 99,
            "terms": [
                "Penanaman bibit dikelola bersama mitra konservasi lingkungan resmi melalui platform Kitabisa.",
                "Setiap e-voucher merepresentasikan kontribusi penanaman 1 bibit pohon terdaftar.",
            ],
            "how_to_use": [
                "Redeem voucher donasi pohon menggunakan saldo Green Points.",
                "Simpan bukti kontribusi digital pada tab Voucher Saya.",
            ],
        },
    ]

    all_rewards = db.query(Reward).all()
    by_title = {r.title: r for r in all_rewards}

    for bp in reward_blueprints:
        terms_str = json.dumps(bp["terms"], ensure_ascii=False)
        howto_str = json.dumps(bp["how_to_use"], ensure_ascii=False)
        match_row = by_title.get(bp["title"])
        if not match_row:
            for old_t in bp.get("legacy_titles", []):
                if old_t in by_title:
                    match_row = by_title.pop(old_t)
                    break

        if not match_row:
            new_r = Reward(
                title=bp["title"],
                category=bp["category"],
                merchant_name=bp["merchant_name"],
                description=bp["description"],
                icon=bp["icon"],
                emoji=bp["emoji"],
                points_cost=bp["points_cost"],
                value_label=bp["value_label"],
                min_transaction=bp["min_transaction"],
                validity_days=bp["validity_days"],
                quota_per_user=bp["quota_per_user"],
                requires_target=bp["requires_target"],
                target_label=bp["target_label"],
                target_placeholder=bp["target_placeholder"],
                terms_json=terms_str,
                how_to_use_json=howto_str,
                featured=bp["featured"],
                color=bp["color"],
                color_soft=bp["color_soft"],
                stock_label=bp["stock_label"],
                stock_count=bp["stock_count"],
            )
            db.add(new_r)
            by_title[bp["title"]] = new_r
        else:
            match_row.title = bp["title"]
            match_row.category = bp["category"]
            match_row.merchant_name = bp["merchant_name"]
            match_row.description = bp["description"]
            match_row.icon = bp["icon"]
            match_row.emoji = bp["emoji"]
            match_row.points_cost = bp["points_cost"]
            match_row.value_label = bp["value_label"]
            match_row.min_transaction = bp["min_transaction"]
            match_row.validity_days = bp["validity_days"]
            match_row.quota_per_user = bp["quota_per_user"]
            match_row.requires_target = bp["requires_target"]
            match_row.target_label = bp["target_label"]
            match_row.target_placeholder = bp["target_placeholder"]
            match_row.terms_json = terms_str
            match_row.how_to_use_json = howto_str
            match_row.featured = bp["featured"]
            match_row.color = bp["color"]
            match_row.color_soft = bp["color_soft"]
            by_title[bp["title"]] = match_row
    db.flush()

    # 3. Missions
    if db.query(Mission).count() == 0:
        db.add_all([
            Mission(code="daily_scan_3", period_type="daily", emoji="SCN", title="Catat 3 kali scan sampah hari ini", points_reward=30, target_value=3, metric_type="scan_count", color="#1E6B34"),
            Mission(code="daily_like_2", period_type="daily", emoji="KOM", title="Sukai 2 postingan warga", points_reward=10, target_value=2, metric_type="like_count", color="#1E6B34"),
            Mission(code="daily_organik_1", period_type="daily", emoji="ORG", title="Catat 1 setoran sampah organik", points_reward=25, target_value=1, metric_type="organik_count", color="#166534"),
            Mission(code="weekly_kg_3", period_type="weekly", emoji="KG", title="Kumpulkan total 3 kg sampah pilah", points_reward=100, target_value=3, metric_type="total_kg", color="#9A5B00"),
            Mission(code="weekly_post_1", period_type="weekly", emoji="INF", title="Bagikan 1 info di forum warga", points_reward=50, target_value=1, metric_type="post_count", color="#1D4ED8"),
        ])
        db.flush()

    # 4. Pickup schedules
    if db.query(PickupSchedule).count() == 0:
        db.add_all([
            PickupSchedule(waste_type="Sampah Organik", icon="leaf", color="#1E6B34", color_soft="#E7F3EA", driver="Armada A-07, Pak Wahyu", status="scheduled", status_label="Terjadwal", points=45, time_label="Besok 07:15", weight_label=None),
            PickupSchedule(waste_type="Plastik & Kertas", icon="recycle", color="#1D4ED8", color_soft="#DBEAFE", driver="Bank Sampah Digital RT.05", status="processing", status_label="Diproses", points=70, time_label="Hari ini", weight_label="1,2 kg"),
            PickupSchedule(waste_type="Elektronik & B3", icon="cpu", color="#9A5B00", color_soft="#FEF3C7", driver="Drop-point KLHK, 0,4 km", status="done", status_label="Selesai", points=150, time_label="3 hari lalu", weight_label="0,4 kg"),
        ])
        db.flush()

    # 5. Map markers
    if db.query(MapMarker).count() == 0:
        db.add_all([
            MapMarker(name="Bank Sampah Induk RT.05", marker_type="bank", address="Jl. Dr. Mansyur No. 12, Medan Baru", x=0.18, y=0.62, latitude=3.5621, longitude=98.6562, urgent=False, status="active", description="Menerima setoran Organik, Plastik, Kertas, dan penukaran Green Points."),
            MapMarker(name="TPS 3R Sudirman", marker_type="bank", address="Jl. Jend. Sudirman No. 45", x=0.72, y=0.30, latitude=3.5712, longitude=98.6725, urgent=False, status="active", description="Fasilitas pemilahan terpadu dan kompos skala lingkungan."),
            MapMarker(name="Hotspot: Pasar Lama", marker_type="hotspot", address="Area belakang Pasar Lama, RT.03", x=0.55, y=0.55, latitude=3.5680, longitude=98.6650, urgent=False, status="active", description="Timbulan sampah pasar meningkat pada sore hari."),
            MapMarker(name="Hotspot Kritis: Gang Buntu", marker_type="critical", address="Gang Buntu, RT.02", x=0.35, y=0.20, latitude=3.5640, longitude=98.6610, urgent=True, status="active", description="Tumpukan sampah liar dilaporkan warga dan perlu pengangkutan segera."),
            MapMarker(name="Armada A-07 (Pak Wahyu)", marker_type="truck", address="Sedang melintas Jl. Patimura", x=0.62, y=0.70, latitude=3.5665, longitude=98.6680, urgent=False, status="active", description="Armada penjemputan sampah organik terjadwal."),
            MapMarker(name="Armada B-03 (Bank Sampah)", marker_type="truck", address="Area Medan Baru Timur", x=0.82, y=0.38, latitude=3.5700, longitude=98.6760, urgent=False, status="active", description="Armada khusus pengumpulan plastik dan kertas."),
        ])
        db.flush()

    # 6. Demo users, scan history, community posts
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
                title="Redeem: Token & Tagihan Listrik PLN",
                emoji="PLN",
                reference_type="redeem",
                created_at=now - timedelta(days=4),
            )
        )

        p1 = CommunityPost(
            user_id=sari.id,
            content="Warga RT.05, besok jadwal pengambilan sampah elektronik. Kumpulkan HP rusak, charger, atau lampu LED sebelum jam 07.00 agar tercatat oleh petugas.",
            tag="Pengumuman",
            trending=True,
            created_at=now - timedelta(hours=2),
        )
        p2 = CommunityPost(
            user_id=rina.id,
            content="Barusan catat setoran 2,8 kg botol PET ke Bank Sampah Induk. Poin langsung masuk ke saldo dan hitungan RT.05 ikut naik.",
            tag="Berbagi Aksi",
            trending=False,
            created_at=now - timedelta(hours=5),
        )
        p3 = CommunityPost(
            user_id=budi.id,
            content="Sudah redeem 500 Green Points jadi voucher Token Listrik PLN Mobile Rp25.000. Kode e-vouchernya langsung tampil di Voucher Saya.",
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
            PostComment(post_id=p1.id, user_id=budi.id, content="Siap Bu RT, sudah saya pilah dari kemarin.", created_at=now - timedelta(hours=1)),
        ])

    # Ensure demo user Budi has an initial active PLN Mobile voucher matching his historical 500 pts spend
    budi_user = db.query(User).filter(User.email == "budi@wastewise.id").first()
    pln_reward = db.query(Reward).filter(Reward.icon == "pln").first()
    if budi_user and pln_reward:
        has_budi_voucher = (
            db.query(RewardRedemption)
            .filter(RewardRedemption.user_id == budi_user.id)
            .count()
            > 0
        )
        if not has_budi_voucher:
            created_ts = utcnow() - timedelta(days=4)
            db.add(
                RewardRedemption(
                    user_id=budi_user.id,
                    reward_id=pln_reward.id,
                    points_spent=500,
                    voucher_code="WW-PLN-8F4A21",
                    serial_number="SN-20261203-8F4A21",
                    target_account="542100991234",
                    redemption_note="Token listrik rumah RT.05",
                    status="active",
                    created_at=created_ts,
                    expires_at=created_ts + timedelta(days=30),
                )
            )

    db.commit()
