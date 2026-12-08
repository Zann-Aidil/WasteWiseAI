# Dokumentasi Perubahan Antislop WasteWise

Dokumen ini merangkum perubahan yang diterapkan di frontend, sistem tema, komponen UI, aksesibilitas, tata letak responsif mobile, salinan teks (copywriting), dan backend berdasarkan lima skill: `antislop`, `antislop-ui`, `antislop-human`, `antislop-layoutmobile`, dan `antislop-copywriting`.

## 1. Arah Desain dan Dials

Arah desain dicatat di [DESIGN.md](../DESIGN.md) dengan konfigurasi:
- **Gaya:** Community gamification untuk bank sampah dan pencatatan warga.
- **Dials:** `ENERGY 2 / RHYTHM 2 / MOTION 2`.
- **Aset ilustrasi:** Menggunakan aset yang sudah ada di `assets/images/` tanpa pembuatan ilustrasi baru.

## 2. Warna dan Verifikasi Kontras WCAG AA

Palet dan token desain di [src/theme/colors.js](../src/theme/colors.js) disederhanakan menjadi 2 warna brand hijau (`primaryDark: #144519`, `primary: #1E6B34`) plus 1 warna aksen (`accent: #9A5B00`) beserta turunan soft/border yang lolos verifikasi `contrast-check.py`:
- **Teks di permukaan utama:**
  - `#142217` (`textPrimary`) pada `#FFFFFF` (`16.52:1`), `#F6F8F5` (`15.47:1`), `#ECF1EC` (`14.45:1`), `#E7F3EA` (`14.48:1`)
  - `#36493A` (`textSecondary`) pada `#FFFFFF` (`9.67:1`), `#F6F8F5` (`9.06:1`), `#ECF1EC` (`8.46:1`)
  - `#4B5E4E` (`textMuted`) pada `#FFFFFF` (`6.98:1`), `#F6F8F5` (`6.53:1`), `#E7F3EA` (`6.11:1`), `#ECF1EC` (`6.10:1`)
- **Aksi brand dan aksen:**
  - `#1E6B34` (`primary`) pada `#F6F8F5` (`6.13:1`), `#ECF1EC` (`5.72:1`), `#E7F3EA` (`5.74:1`)
  - `#FFFFFF` pada `#144519` (`11.08:1`), `#1B5E20` (`7.87:1`), `#1E6B34` (`6.55:1`), `#287D3F` (`5.13:1`)
  - `#E7F3EA` pada `#144519` (`9.71:1`)
  - `#9A5B00` (`accent`) pada `#FFFFFF` (`5.43:1`), `#FEF3C7` (`4.87:1`), serta `#7C4700` pada `#FEF3C7` (`6.84:1`)
- **Status semantik (selalu dipasangkan dengan label teks):**
  - Sukses `#166534` pada `#DCFCE7` (`6.49:1`)
  - Bahaya `#B91C1C` pada `#FFFFFF` (`6.47:1`) dan `#FEE2E2` (`5.30:1`)
  - Info `#1D4ED8` pada `#FFFFFF` (`6.70:1`) dan `#DBEAFE` (`5.49:1`)
- **Garis batas kontrol non-teks (target >= 3.0:1):**
  - `#768979` (`borderControl`) pada `#FFFFFF` (`3.73:1`) dan `#F6F8F5` (`3.50:1`)
  - `#B47B2B` (`accentBorder`) pada `#FFFFFF` (`3.62:1`)
  - `#DC6B6B` (`dangerBorder`) pada `#FFFFFF` (`3.30:1`)

## 3. UI, Ikon, dan Variasi Ritme

- **Skala radius dan elevasi:** [src/theme/colors.js](../src/theme/colors.js) memakai skala radius terstruktur (`sm: 6`, `md: 10`, `lg: 14`, `xl: 14`, `full: 999`) dan membatasi penggunaan bayangan (`Shadow.md`, `Shadow.lg`) hanya untuk blok fokus utama dan dialog modal.
- **Ikon geometris kustom:** Menambahkan [src/components/AppIcon.js](../src/components/AppIcon.js) berbasis komponen `View` React Native murni untuk ikon navigasi dan aksi agar UI tidak memakai emoji dekoratif.
- **Komponen terpadu:** Memperbarui [src/components/UIComponents.js](../src/components/UIComponents.js):
  - `DataStateView` untuk merender kondisi `loading`, `error`, dan `empty` dengan `accessibilityLiveRegion="polite"` dan tombol muat ulang opsional.
  - `SectionHeader` dengan tinggi sentuh minimum `44px`.
  - `StatCard`, `InsightBanner`, `StatusPill`, `PickupCard`, `Avatar`, dan `LiveBadge` memakai tipografi angka `tabular-nums` dan indikator status berbasis warna + teks.

## 4. Aksesibilitas dan Ergonomi Pengguna (Human & Motion)

- **Reduced motion:** Menambahkan hook `useReducedMotion()` di [src/utils/motion.js](../src/utils/motion.js) yang mendengarkan preferensi OS/browser (`AccessibilityInfo` dan `prefers-reduced-motion`). Hook ini dipakai pada `app/_layout.tsx` dan layar `LoginScreen.js`, `RegisterScreen.js`, `HomeScreen.js`, `ScanScreen.js`, `MapScreen.js`, `CommunityScreen.js`, `RewardScreen.js`, serta `AnalyticsScreen.js`.
- **Semantik pembaca layar dan keyboard:** Menambahkan `accessibilityRole` dan `accessibilityLabel` pada kontrol interaktif di seluruh layar, serta `onRequestClose` pada seluruh modal di `LoginScreen.js`, `MapScreen.js`, `CommunityScreen.js`, dan `RewardScreen.js`.
- **Dokumen web dan fokus keyboard:** Menambahkan [app/+html.tsx](../app/+html.tsx) dengan `<html lang="id">`, `<title>`, viewport yang tetap mendukung zoom, aturan `:focus-visible` berwarna `#1E6B34`, serta fallback CSS `@media (prefers-reduced-motion: reduce)`.
- **Kenyamanan kursor web:** Kontrol interaktif menggunakan `cursor: 'pointer'` khusus saat `Platform.OS === 'web'`.
- **Keadaan data eksplisit:** Keenam layar utama (`HomeScreen.js`, `ScanScreen.js`, `MapScreen.js`, `CommunityScreen.js`, `RewardScreen.js`, `AnalyticsScreen.js`) terhubung ke `DataStateView` untuk status loading, error, dan data kosong.

## 5. Tata Letak Responsif Mobile & Safe Area

- **Navigasi dan tab bar:** [app/(tabs)/_layout.tsx](../app/(tabs)/_layout.tsx) memakai `useSafeAreaInsets()` untuk padding bawah tab bar serta menjaga area sentuh tab `minHeight: 44` dan `minWidth: 44`.
- **Reflow layar dinamis:** Layar utama dan layout yang memiliki grid atau wadah responsif (`app/_layout.tsx`, `OnboardingScreen.js`, `ScanScreen.js`, `MapScreen.js`, `RewardScreen.js`, `AnalyticsScreen.js`) memakai `useWindowDimensions()` untuk menyesuaikan lebar kartu dan batas konten, serta `useSafeAreaInsets()` di seluruh layar.
- **Target sentuh >= 44px:** Tombol utama, filter chip, toggle aksi, dan kontrol form di seluruh layar diarahkan ke tinggi atau lebar minimal `44px`.

## 6. Copywriting dan Kejujuran Data

- **Kebersihan teks:** Menghapus penggunaan tanda pisah panjang (em dash), emoji dekoratif dari label/heading/seed UI, dan kata-kata berlebihan agar salinan Bahasa Indonesia tetap lugas dan langsung pada tugas warga.
- **Data dan label estimasi di backend:**
  - [backend/routers/analytics.py](../backend/routers/analytics.py): Menghitung `total_kg`, `scan_count`, jumlah `count` dan `points` per kategori, serta rata-rata komunitas langsung dari catatan scan di database, dan memberi label eksplisit `Estimasi CO₂`, `Estimasi air`, dan `Estimasi energi`.
  - [backend/routers/community.py](../backend/routers/community.py): Menjadikan capaian berat per RT terikat pada catatan scan nyata (`target_kg = max(30.0, ...)`), warna avatar kontras AA, serta label peringkat berbasis catatan scan warga.
  - [backend/seed.py](../backend/seed.py), [backend/services.py](../backend/services.py), [backend/routers/dashboard.py](../backend/routers/dashboard.py), [backend/routers/map_markers.py](../backend/routers/map_markers.py): Memperbarui palet warna hex ke token kontras AA, mengganti emoji seed/transaksi dengan kode singkat ASCII (`ORG`, `PLS`, `KRT`, `B3`, `PLN`, `VCR`, `DNS`, `PHN`, `TRP`, `NET`, `SCN`, `KOM`, `KG`, `INF`, `MISI`), serta memperjelas salinan pesan dashboard dan peta.
