import type { LosAssessment, LosGrade } from "../types";

/**
 * Pemetaan Tingkat Pelayanan (Level of Service / LOS A–F) berdasarkan Derajat Kejenuhan (DJ / V/C).
 * Catatan: PKJI 2023 secara formal menilai kinerja menggunakan DJ (ambang ideal <= 0,85), VT, dan wT.
 * Tabel LOS ini disediakan sebagai pendamping praktis penyusunan dokumen ANDALALIN
 * mengacu pada rentang umum Permenhub No. 96 Tahun 2015.
 *
 * TODO (Tahap Verifikasi): Konfirmasi apakah proyek Anda memakai rentang Permenhub 96/2015
 * (A <= 0.60, B <= 0.70, C <= 0.80, D <= 0.90, E <= 1.00, F > 1.00) atau rentang MKJI/HCM klasik.
 */
const LOS_SOURCE_NOTE =
  "Pendamping ANDALALIN — mengacu rentang V/C Permenhub No. 96 Tahun 2015 (bukan output formal PKJI 2023).";

interface LosBand {
  grade: LosGrade;
  maxDj: number;
  label: string;
  description: string;
  djRangeText: string;
}

export const URBAN_LOS_BANDS: readonly LosBand[] = [
  {
    grade: "A",
    maxDj: 0.6,
    label: "Arus Bebas",
    description:
      "Kondisi arus bebas dengan volume lalu lintas rendah dan kecepatan tinggi; pengemudi bebas memilih kecepatan.",
    djRangeText: "DJ ≤ 0,60",
  },
  {
    grade: "B",
    maxDj: 0.7,
    label: "Arus Stabil",
    description:
      "Arus stabil, kecepatan sedikit mulai dipengaruhi oleh kondisi lalu lintas namun kebebasan manuver masih baik.",
    djRangeText: "0,60 < DJ ≤ 0,70",
  },
  {
    grade: "C",
    maxDj: 0.8,
    label: "Arus Stabil Terbatas",
    description:
      "Arus stabil, tetapi kecepatan dan pergerakan kendaraan lebih dikendalikan oleh volume lalu lintas.",
    djRangeText: "0,70 < DJ ≤ 0,80",
  },
  {
    grade: "D",
    maxDj: 0.9,
    label: "Mendekati Tidak Stabil",
    description:
      "Arus mulai mendekati tidak stabil; kecepatan menurun cukup terasa dan kebebasan bermanuver terbatas.",
    djRangeText: "0,80 < DJ ≤ 0,90",
  },
  {
    grade: "E",
    maxDj: 1.0,
    label: "Arus Tidak Stabil (Kapasitas)",
    description:
      "Volume lalu lintas mendekati atau berada pada kapasitas ruas; arus tidak stabil dan rawan tersendat.",
    djRangeText: "0,90 < DJ ≤ 1,00",
  },
  {
    grade: "F",
    maxDj: Number.POSITIVE_INFINITY,
    label: "Arus Terhambat / Macet",
    description:
      "Arus dipaksakan atau macet pada kecepatan rendah; volume melebihi kapasitas dan terjadi antrian panjang.",
    djRangeText: "DJ > 1,00",
  },
];

export function evaluateUrbanLos(dj: number): LosAssessment {
  const safeDj = Math.max(0, dj);
  const band =
    URBAN_LOS_BANDS.find((item) => safeDj <= item.maxDj) ??
    URBAN_LOS_BANDS[URBAN_LOS_BANDS.length - 1];

  return {
    grade: band.grade,
    label: band.label,
    description: band.description,
    djRangeText: band.djRangeText,
    sourceNote: LOS_SOURCE_NOTE,
  };
}
