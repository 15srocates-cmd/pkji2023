export type PkjiModuleStatus = "available" | "planned";

export interface PkjiModuleMeta {
  id: string;
  code: string;
  name: string;
  shortName: string;
  description: string;
  href: string;
  status: PkjiModuleStatus;
  phase: "MVP" | "Fase 2" | "Fase 3";
}

export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  items: string[];
}

export const SITE_CONFIG = {
  name: "Andalalin Studio",
  tagline: "Penapisan Andalalin PM 17/2021 & Kapasitas Jalan PKJI 2023",
  description:
    "Alat bantu dua tahap untuk praktisi ANDALALIN: penapisan kategori bangkitan dan dokumen wajib menurut Permenhub PM 17 Tahun 2021, lalu perhitungan kapasitas serta kinerja ruas dan simpang menurut PKJI 2023. Transparan langkah demi langkah dan siap cetak.",
  repository: {
    url: "https://github.com/15srocates-cmd/pkji2023",
    issuesUrl: "https://github.com/15srocates-cmd/pkji2023/issues",
    newIssueUrl: "https://github.com/15srocates-cmd/pkji2023/issues/new",
  },
  guideline: {
    name: "PKJI 2023",
    fullName: "Pedoman Kapasitas Jalan Indonesia (PKJI) 2023",
    publisher: "Direktorat Jenderal Bina Marga, Kementerian PUPR",
    documentCode: "09/P/BM/2023",
    losReference: "Permenhub No. 96 Tahun 2015 (referensi pendamping LOS A–F)",
  },
  verificationBanner: {
    verified: false,
    message:
      "Draft Awal — Tabel koefisien PKJI 2023 dan batas LOS perlu diverifikasi terhadap PDF resmi 09/P/BM/2023 & Excel pembanding sebelum digunakan untuk laporan final.",
  },
} as const;

export const CHANGELOG_ENTRIES: readonly ChangelogEntry[] = [
  {
    version: "v0.4.0",
    date: "Desember 2026",
    title: "Penapisan Andalalin & Identitas Andalalin Studio",
    items: [
      "Fitur Penapisan Andalalin tiga langkah (jenis kegiatan → ukuran/kriteria → kategori & dokumen) mengacu Lampiran I PM 17/2021, mencakup 52 jenis kegiatan pada 4 kelompok.",
      "Navigasi dua tahap: Penapisan Andalalin sebagai tahap 1 dan kalkulator PKJI 2023 sebagai tahap 2.",
      "Identitas baru Andalalin Studio menggantikan PKJI Studio; menu Waitlist Pro dihapus dan diarahkan ke Pusat Masukan.",
    ],
  },
  {
    version: "v0.3.0",
    date: "Desember 2026",
    title: "Pusat Masukan & Sarana Pengembangan",
    items: [
      "Halaman Pusat Masukan (/masukan) untuk koreksi rumus/tabel PKJI 2023, usulan fitur, dan laporan bug.",
      "Integrasi 1-klik ke GitHub Issues terformat otomatis serta pencatatan lokal di web (salin Markdown & ekspor JSON).",
      "Tombol cepat 'Beri Masukan' yang otomatis mencatat halaman/modul yang sedang dibuka.",
    ],
  },
  {
    version: "v0.2.0",
    date: "Desember 2026",
    title: "Modul Jalan Luar Kota & Simpang Tak Bersinyal",
    items: [
      "Kalkulator & panduan Jalan Luar Kota (2/2-TT, 4/2-TT, 4/2-T, 6/2-T; alinyemen datar/bukit/gunung; 5 kelas kendaraan).",
      "Kalkulator & panduan Simpang Tak Bersinyal 3 & 4 lengan (322–444) dengan tundaan, peluang antrian, LOS tundaan, dan sketsa denah SVG otomatis.",
    ],
  },
  {
    version: "v0.1.0",
    date: "Desember 2026",
    title: "Fondasi MVP & Modul Jalan Perkotaan",
    items: [
      "Engine perhitungan modular PKJI 2023 dengan unit test Vitest.",
      "Kalkulator Jalan Perkotaan (2/2-TT, 4/2-T, 6/2-T, 8/2-T, satu arah), sketsa potongan melintang SVG, rincian step-by-step, riwayat lokal, dan mode cetak A4.",
    ],
  },
];

export const PKJI_MODULES: PkjiModuleMeta[] = [
  {
    id: "urban-road",
    code: "JP",
    name: "Jalan Perkotaan",
    shortName: "Jalan Perkotaan",
    description:
      "Analisis operasional kapasitas (C), derajat kejenuhan (DJ), kecepatan arus bebas (VB), kecepatan tempuh (VT), waktu tempuh, dan LOS untuk tipe 2/2-TT, 4/2-T, 6/2-T, 8/2-T, dan satu arah.",
    href: "/kalkulator/jalan-perkotaan",
    status: "available",
    phase: "MVP",
  },
  {
    id: "signalized-intersection",
    code: "SA",
    name: "Simpang APILL",
    shortName: "Simpang APILL",
    description:
      "Analisis waktu siklus, arus jenuh, kapasitas lengan, derajat kejenuhan, panjang antrian, dan tundaan pada simpang bersinyal.",
    href: "/masukan",
    status: "planned",
    phase: "Fase 2",
  },
  {
    id: "unsignalized-intersection",
    code: "SN",
    name: "Simpang Tak Bersinyal",
    shortName: "Simpang Tak Bersinyal",
    description:
      "Analisis kapasitas (C), derajat kejenuhan (DJ), tundaan lalu lintas & geometrik, peluang antrian (PA), LOS tundaan, serta sketsa denah SVG untuk simpang 3 & 4 lengan (322–444).",
    href: "/kalkulator/simpang-tak-bersinyal",
    status: "available",
    phase: "MVP",
  },
  {
    id: "interurban-road",
    code: "JLK",
    name: "Jalan Luar Kota",
    shortName: "Jalan Luar Kota",
    description:
      "Analisis operasional ruas jalan antar kota (2/2-TT, 4/2-TT, 4/2-T, 6/2-T) pada alinyemen datar, perbukitan, dan pegunungan dengan 5 kelas kendaraan (MP, KS, BB, TB, SM).",
    href: "/kalkulator/jalan-luar-kota",
    status: "available",
    phase: "MVP",
  },
  {
    id: "freeway",
    code: "JBH",
    name: "Jalan Bebas Hambatan",
    shortName: "Jalan Bebas Hambatan",
    description:
      "Analisis segmen dasar jalan tol / bebas hambatan dengan karakteristik kecepatan tinggi dan akses terkendali.",
    href: "/masukan",
    status: "planned",
    phase: "Fase 3",
  },
  {
    id: "weaving",
    code: "JB",
    name: "Bagian Jalinan & Bundaran",
    shortName: "Jalinan & Bundaran",
    description:
      "Analisis kapasitas, derajat kejenuhan, dan tundaan pada bagian jalinan tunggal maupun bundaran perkotaan.",
    href: "/masukan",
    status: "planned",
    phase: "Fase 3",
  },
];
