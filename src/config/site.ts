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

export const SITE_CONFIG = {
  name: "PKJI Studio",
  tagline: "Kalkulator Kapasitas Jalan Berbasis PKJI 2023",
  description:
    "Aplikasi web perhitungan kapasitas dan kinerja lalu lintas mengacu Pedoman Kapasitas Jalan Indonesia (PKJI) 2023 Bina Marga. Transparan langkah demi langkah, visualisasi potongan melintang otomatis, dan siap cetak untuk dokumen ANDALALIN maupun studi akademik.",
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
    href: "/#waitlist",
    status: "planned",
    phase: "Fase 2",
  },
  {
    id: "unsignalized-intersection",
    code: "SN",
    name: "Simpang Non-APILL",
    shortName: "Simpang Non-APILL",
    description:
      "Analisis kapasitas, derajat kejenuhan, tundaan, dan peluang antrian pada simpang tak bersinyal 3 lengan dan 4 lengan.",
    href: "/#waitlist",
    status: "planned",
    phase: "Fase 2",
  },
  {
    id: "interurban-road",
    code: "JLK",
    name: "Jalan Luar Kota",
    shortName: "Jalan Luar Kota",
    description:
      "Analisis kinerja ruas jalan antar kota termasuk tipe alinyemen datar, bukit, dan gunung serta kendaraan berat.",
    href: "/#waitlist",
    status: "planned",
    phase: "Fase 3",
  },
  {
    id: "freeway",
    code: "JBH",
    name: "Jalan Bebas Hambatan",
    shortName: "Jalan Bebas Hambatan",
    description:
      "Analisis segmen dasar jalan tol / bebas hambatan dengan karakteristik kecepatan tinggi dan akses terkendali.",
    href: "/#waitlist",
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
    href: "/#waitlist",
    status: "planned",
    phase: "Fase 3",
  },
];
