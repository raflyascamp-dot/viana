import type {
  RoomDefinition,
  RoomStatusKey,
  SimulationSpeed,
  StoryStepMeta,
} from "./types";

// Sesuai Proposal Business Plan VIANA EnergyTwin (Bab VI, Bab VII, Lampiran 2 & 8):
export const TARIF = 1444.7; // Rp/kWh (Golongan B-2/TR, Bisnis.com 2026)
export const EF = 0.88; // kg CO2/kWh (Sistem Jawa-Madura-Bali, Kementerian ESDM)
export const P_AC = 0.8; // kW rata-rata per unit AC 1 PK
export const ECO_STEP = 0.06; // Kenaikan 1 C menghemat ~6% daya
export const GRACE = 15; // Menit jeda waktu ruang kosong (> 15 menit)
export const DEFAULT_ECO_SP = 26; // Mode hemat 25-26 C saat penghuni sedikit
export const DAY_START = 7 * 60; // 07:00
export const DAY_END = 18 * 60; // 18:00
export const DEFAULT_SEED = 20261127;
export const SIM_DATE_LABEL = "Rabu, 27 Nov 2026";

// Parameter Model Bisnis Hibrida (Bab III & Bab VI Proposal):
export const PRICING_SETUP_PER_BUILDING = 25_000_000; // Rp25 juta / gedung
export const PRICING_IOT_KIT_PER_AC = 1_000_000; // Rp1 juta / unit AC
export const PRICING_SAAS_PER_AC_MONTH = 30_000; // Rp30.000 / AC / bulan
export const WASTE_KWH_PER_AC_MONTH = 52.8; // 0,8 kW x 3 jam x 22 hari kerja

// Target Standar Kualitas Serah Terima Pilot (Tabel 5.2 Proposal):
export const PILOT_SLA_TARGETS = [
  {
    metric: "Akurasi okupansi (VIANA Time-Delay)",
    target: "≥ 90%",
    simValue: "Belum diukur",
    desc: "Diuji dengan hitungan manual di ruang kelas dan ruang kerja",
  },
  {
    metric: "Kesalahan padam saat berpenghuni",
    target: "< 1%",
    simValue: "Belum diukur",
    desc: "Dicegah lewat jeda 15 menit dan override manual",
  },
  {
    metric: "Ketersediaan sistem (AI Edge Box + IoT)",
    target: "≥ 99%",
    simValue: "Belum diukur",
    desc: "Pengolahan video tetap berjalan di AI Edge Box saat internet putus",
  },
  {
    metric: "Waktu respons kendali MQTT → IR/Relai",
    target: "≤ 30 detik",
    simValue: "Belum diukur",
    desc: "Dihitung dari aturan terpenuhi sampai AC menerima perintah",
  },
  {
    metric: "Penghematan energi AC terhadap baseline",
    target: "≥ 15%",
    simValue: "Belum diukur",
    desc: "Acuan potensi penghematan HVAC 24–32% dari IESR (2023)",
  },
] as const;

export const COLORS: Record<RoomStatusKey, number> = {
  ok: 0x22c55e,
  eco: 0x2563eb,
  wait: 0xf59e0b,
  waste: 0xef4444,
  off: 0x94a3b8,
};

export const CSS_COLORS: Record<RoomStatusKey, string> = {
  ok: "#22C55E",
  eco: "#2563EB",
  wait: "#F59E0B",
  waste: "#EF4444",
  off: "#64748B",
};

export const STATUS_LABEL: Record<RoomStatusKey, string> = {
  ok: "Ada orang - AC menyala",
  eco: "Ada orang - mode hemat",
  wait: "Kosong - masa tunggu",
  waste: "Kosong - AC boros",
  off: "AC mati",
};

export const LEGEND_ITEMS: Array<{
  key: RoomStatusKey;
  color: string;
  label: string;
}> = [
  { key: "ok", color: "#22C55E", label: "Ada orang, AC menyala" },
  { key: "eco", color: "#2563EB", label: "Ada orang, mode hemat (26 °C)" },
  { key: "wait", color: "#F59E0B", label: "Kosong, masa tunggu 15 menit" },
  { key: "waste", color: "#EF4444", label: "Kosong, AC masih menyala" },
  { key: "off", color: "#64748B", label: "AC mati" },
];

export const ROOM_DEF: RoomDefinition[] = [
  { id: "1.01", name: "Lab Fisika Dasar", cap: 30, nAC: 2, kind: "kuliah" },
  { id: "1.02", name: "Ruang Kuliah", cap: 40, nAC: 2, kind: "kuliah" },
  { id: "1.03", name: "Ruang Kuliah", cap: 40, nAC: 2, kind: "kuliah" },
  { id: "1.04", name: "Perpustakaan Prodi", cap: 25, nAC: 2, kind: "kantor" },
  { id: "1.05", name: "Tata Usaha", cap: 8, nAC: 1, kind: "kantor" },
  { id: "1.06", name: "Lab Komputer", cap: 30, nAC: 2, kind: "kuliah" },
  { id: "2.01", name: "Ruang Kuliah", cap: 40, nAC: 2, kind: "kuliah" },
  { id: "2.02", name: "Ruang Kuliah", cap: 40, nAC: 2, kind: "kuliah" },
  { id: "2.03", name: "Ruang Kuliah", cap: 50, nAC: 2, kind: "kuliah" },
  { id: "2.04", name: "Ruang Dosen", cap: 12, nAC: 1, kind: "kantor" },
  { id: "2.05", name: "Ruang Rapat", cap: 16, nAC: 1, kind: "rapat" },
  { id: "2.06", name: "Ruang Seminar", cap: 60, nAC: 3, kind: "kuliah" },
  { id: "3.01", name: "Aula Mini", cap: 80, nAC: 3, kind: "rapat" },
  { id: "3.02", name: "Rapat Pimpinan", cap: 12, nAC: 2, kind: "rapat" },
  { id: "3.03", name: "Lab Riset", cap: 15, nAC: 2, kind: "kantor" },
  { id: "3.04", name: "Ruang Kuliah", cap: 40, nAC: 2, kind: "kuliah" },
  { id: "3.05", name: "Ruang Kuliah", cap: 40, nAC: 2, kind: "kuliah" },
  { id: "3.06", name: "Studio Media", cap: 20, nAC: 2, kind: "kantor" },
];

export const SLOTS: ReadonlyArray<readonly [number, number]> = [
  [420, 570],
  [580, 730],
  [780, 930],
  [940, 1020],
];

export const SPEED_OPTIONS: Array<{
  speed: SimulationSpeed;
  label: string;
  title?: string;
}> = [
  { speed: 0, label: "Jeda", title: "Jeda simulasi (P)" },
  { speed: 1, label: "1×", title: "1 menit simulasi per detik" },
  { speed: 5, label: "5×", title: "5 menit simulasi per detik" },
  { speed: 20, label: "20×", title: "20 menit simulasi per detik" },
];

export const BUILDING_DIMS = {
  RW: 8,
  RD: 6,
  COR: 3,
  FH: 3.6,
} as const;

export const HOME_CAMERA = {
  pos: [29, 27, 36] as const,
  tgt: [0, 3.3, 0] as const,
};

export const STORY_STEPS: StoryStepMeta[] = [
  {
    title: "1. Gedung Kuliah A dalam 3D",
    text: "Gedung ini punya 3 lantai dan 18 ruangan. Setiap kotak adalah satu ruangan, warnanya menunjukkan status AC dan okupansi. CCTV dan AC yang sudah ada tetap dipakai. Video diolah di AI Edge Box, jadi wajah tidak disimpan (UU PDP No. 27/2022).",
  },
  {
    title: "2. Kelas R 2.03 bubar lebih awal",
    text: "Jumlah orang di R 2.03 turun sampai nol. VIANA menghitungnya lewat People Counting, dengan time-delay supaya orang yang diam atau terhalang sesaat tidak dianggap pergi.",
  },
  {
    title: "3. Masa tunggu 15 menit",
    text: "Ruangan berubah kuning. Sistem menunggu 15 menit sebelum mematikan AC, supaya AC tidak mati saat penghuni hanya keluar sebentar. Target pilot: salah padam di bawah 1%.",
  },
  {
    title: "4. AC dimatikan otomatis",
    text: "Setelah kosong lebih dari 15 menit, Energy Rule Engine mengirim perintah MQTT lewat ORION ke IR blaster atau relai, dan AC mati.",
  },
  {
    title: "5. Penghematan langsung terhitung",
    text: "Panel kanan atas mencatat kWh yang dihemat, biayanya (tarif B-2 Rp1.444,70/kWh), dan emisi yang dihindari (0,88 kg CO₂/kWh). Angka ini bisa dipakai untuk laporan konservasi energi PP No. 33/2023.",
  },
  {
    title: "6. Mode konfirmasi operator",
    text: "Di tahap awal, sistem tidak mematikan AC sendiri. Operator di ruang kontrol menerima peringatan ruangan kosong, lalu memilih mematikan AC atau menunda 30 menit.",
  },
  {
    title: "7. Mode AR untuk petugas lapangan",
    text: "Petugas sarana prasarana mengarahkan ponsel ke koridor dan melihat jumlah orang serta daya AC tiap ruangan tanpa membuka dasbor.",
  },
  {
    title: "8. Laporan akhir hari",
    text: "Laporan penghematan per ruangan bisa diunduh sebagai CSV untuk pimpinan kampus. Biaya layanan: setup Rp25 juta per gedung, kit IoT Rp1 juta per AC, dan langganan Rp30.000 per AC per bulan.",
  },
];
