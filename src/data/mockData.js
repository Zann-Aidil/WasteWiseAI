export const userData = {
  name: 'Budi Santoso',
  avatar: 'BS',
  level: 12,
  levelName: 'Eco Hero',
  nextLevel: 'Eco Champion',
  xp: 2340,
  xpMax: 3000,
  greenPoints: 1850,
  kelurahan: 'Kel. Medan Baru',
  rt: 'RT.05',
};

export const weeklyStats = {
  wasteKg: 4.2,
  wasteChange: 18,
  co2Saved: 3.1,
  treesEquiv: 12,
};

export const pickupSchedule = [
  {
    id: '1',
    type: 'Sampah Organik',
    icon: 'leaf',
    color: '#2D7A3A',
    colorSoft: '#E8F5E9',
    driver: 'Armada A-07 · Pak Wahyu',
    status: 'scheduled',
    statusLabel: 'Terjadwal',
    points: 45,
    time: 'Besok 07:15',
    weight: null,
  },
  {
    id: '2',
    type: 'Plastik & Kertas',
    icon: 'recycle',
    color: '#2563EB',
    colorSoft: '#EFF6FF',
    driver: 'Bank Sampah Digital RT.05',
    status: 'processing',
    statusLabel: 'Diproses',
    points: 70,
    time: 'Kemarin',
    weight: '1,2 kg',
  },
  {
    id: '3',
    type: 'Elektronik & B3',
    icon: 'cpu',
    color: '#F59E0B',
    colorSoft: '#FFFBEB',
    driver: 'Drop-point KLHK · 0,4 km',
    status: 'done',
    statusLabel: 'Selesai',
    points: 150,
    time: '3 hari lalu',
    weight: '0,4 kg',
  },
];

export const weeklyChart = [
  { day: 'Sen', kg: 0.4, color: '#81C784' },
  { day: 'Sel', kg: 0.7, color: '#2D7A3A' },
  { day: 'Rab', kg: 0.5, color: '#81C784' },
  { day: 'Kam', kg: 0.9, color: '#2D7A3A' },
  { day: 'Jum', kg: 0.6, color: '#81C784' },
  { day: 'Sab', kg: 0.8, color: '#2D7A3A' },
  { day: 'Min', kg: 0.3, color: '#4DB6AC' },
];

export const wasteComposition = [
  { label: 'Organik', pct: 46, color: '#2D7A3A' },
  { label: 'Plastik', pct: 31, color: '#2563EB' },
  { label: 'Kertas', pct: 16, color: '#F59E0B' },
  { label: 'B3', pct: 7, color: '#EF4444' },
];

export const impactStats = [
  { value: '187 kg', label: 'Sampah dipilah', color: '#2D7A3A' },
  { value: '3,1 kg', label: 'CO₂ dihemat', color: '#00897B' },
  { value: '42 L', label: 'Air dihemat', color: '#2563EB' },
  { value: '94 kWh', label: 'Energi daur ulang', color: '#F59E0B' },
  { value: '12 pohon', label: 'Setara tanam', color: '#7C3AED' },
  { value: '8 bulan', label: 'Bergabung', color: '#EF4444' },
];

export const hotspots = [
  { id: '1', name: 'Bank Sampah RT.05', type: 'bank', x: 0.18, y: 0.62, urgent: false },
  { id: '2', name: 'TPS 3R Sudirman', type: 'bank', x: 0.72, y: 0.30, urgent: false },
  { id: '3', name: 'Hotspot: Pasar Lama', type: 'hotspot', x: 0.55, y: 0.55, urgent: false },
  { id: '4', name: 'Hotspot Kritis: Gang Buntu', type: 'critical', x: 0.35, y: 0.20, urgent: true },
  { id: '5', name: 'Armada A-07', type: 'truck', x: 0.62, y: 0.70, urgent: false },
  { id: '6', name: 'Armada B-03', type: 'truck', x: 0.82, y: 0.38, urgent: false },
];

export const communityPosts = [
  {
    id: '1',
    author: 'Sari Rahayu',
    initials: 'SR',
    role: 'Ketua RT.05',
    time: '2 jam lalu',
    content: 'Warga RT.05, besok jadwal pengambilan sampah elektronik! Mohon kumpulkan barang elektronik rusak (HP, charger, lampu LED) di depan rumah sebelum jam 07.00. Tiap kg dapat 150 green points!',
    likes: 47,
    comments: 12,
    trending: true,
    avatarColor: '#00897B',
  },
  {
    id: '2',
    author: 'Dwi Kurniawan',
    initials: 'DK',
    role: 'Eco Hero',
    time: '5 jam lalu',
    content: 'Baru coba fitur scan AI untuk kompos organik, akurasinya luar biasa! Langsung kasih rekomendasi apakah bisa kompos atau harus ke bank sampah. Ini yang namanya teknologi tepat guna untuk lingkungan.',
    likes: 33,
    comments: 8,
    trending: false,
    avatarColor: '#F59E0B',
  },
  {
    id: '3',
    author: 'Maya Putri',
    initials: 'MP',
    role: 'Eco Starter',
    time: '1 hari lalu',
    content: 'Akhirnya berhasil tukar 500 poin dengan diskon tagihan listrik! Lumayan banget, hemat Rp25.000. Terima kasih WasteWise AI sudah bikin pilah sampah jadi menyenangkan dan menguntungkan!',
    likes: 89,
    comments: 21,
    trending: false,
    avatarColor: '#7C3AED',
  },
];

export const rewardItems = [
  { id: '1', title: 'Diskon Tagihan PLN', icon: 'zap', points: 500, value: 'Rp25.000', color: '#F59E0B', colorSoft: '#FFFBEB', stock: 'Tersedia' },
  { id: '2', title: 'Voucher Belanja', icon: 'shopping-bag', points: 800, value: 'Rp40.000', color: '#2D7A3A', colorSoft: '#E8F5E9', stock: 'Tersedia' },
  { id: '3', title: 'Beasiswa Anak', icon: 'book', points: 300, value: 'Donasi sosial', color: '#2563EB', colorSoft: '#EFF6FF', stock: 'Donasi' },
  { id: '4', title: 'Tanam 1 Pohon', icon: 'feather', points: 200, value: 'Kawasan kritis', color: '#00897B', colorSoft: '#E0F2F1', stock: 'Hijau' },
  { id: '5', title: 'Transportasi Umum', icon: 'navigation', points: 1500, value: 'Diskon 30%', color: '#7C3AED', colorSoft: '#F5F3FF', stock: 'Terbatas' },
  { id: '6', title: 'Kuota Internet', icon: 'wifi', points: 1000, value: '5 GB gratis', color: '#EF4444', colorSoft: '#FEF2F2', stock: 'Tersedia' },
];

export const scanHistory = [
  { id: '1', name: 'Botol PET', type: 'Plastik #1', weight: '0,3 kg', time: '08:22', points: 30, icon: 'droplet', color: '#2563EB', colorSoft: '#EFF6FF' },
  { id: '2', name: 'Ponsel bekas', type: 'Elektronik', weight: '0,2 kg', time: '06:55', points: 150, icon: 'smartphone', color: '#F59E0B', colorSoft: '#FFFBEB' },
  { id: '3', name: 'Sisa makanan', type: 'Organik', weight: '0,5 kg', time: 'Kemarin', points: 25, icon: 'package', color: '#2D7A3A', colorSoft: '#E8F5E9' },
];
