import type { LosAssessment, LosGrade } from "../types";

/**
 * Pemetaan Tingkat Pelayanan (LOS A–F) Simpang Tak Bersinyal berdasarkan
 * Tundaan Simpang Total (T, detik/SMP) mengacu Permenhub No. 96 Tahun 2015
 * (sebagai informasi pendamping untuk dokumen ANDALALIN).
 */
const INTERSECTION_LOS_SOURCE_NOTE =
  "Pendamping ANDALALIN — acuan tundaan simpang Permenhub No. 96 Tahun 2015 (bukan output formal PKJI 2023).";

interface IntersectionLosBand {
  grade: LosGrade;
  maxDelaySec: number;
  label: string;
  description: string;
  rangeText: string;
}

export const INTERSECTION_LOS_BANDS: readonly IntersectionLosBand[] = [
  {
    grade: "A",
    maxDelaySec: 5,
    label: "Tundaan Sangat Rendah",
    description: "Arus sangat lancar; hampir tidak ada antrian di pendekat minor.",
    rangeText: "T ≤ 5 det/SMP",
  },
  {
    grade: "B",
    maxDelaySec: 15,
    label: "Tundaan Rendah",
    description: "Arus lancar; antrian singkat sesekali terjadi pada jalan minor.",
    rangeText: "5 < T ≤ 15 det/SMP",
  },
  {
    grade: "C",
    maxDelaySec: 25,
    label: "Tundaan Sedang",
    description: "Tundaan rata-rata mulai terasa; antrian cukup terlihat namun masih stabil.",
    rangeText: "15 < T ≤ 25 det/SMP",
  },
  {
    grade: "D",
    maxDelaySec: 40,
    label: "Tundaan Cukup Tinggi",
    description: "Tundaan cukup besar; kendaraan dari jalan minor harus menunggu celah lebih lama.",
    rangeText: "25 < T ≤ 40 det/SMP",
  },
  {
    grade: "E",
    maxDelaySec: 60,
    label: "Tundaan Tinggi (Batas Kapasitas)",
    description: "Tundaan tinggi dan antrian memanjang; simpang mendekati kapasitas maksimum.",
    rangeText: "40 < T ≤ 60 det/SMP",
  },
  {
    grade: "F",
    maxDelaySec: Number.POSITIVE_INFINITY,
    label: "Tundaan Sangat Tinggi / Macet",
    description: "Arus lewat jenuh; tundaan sangat lama dan antrian tidak terurai.",
    rangeText: "T > 60 det/SMP",
  },
];

export function evaluateIntersectionLos(delaySecPerSmp: number): LosAssessment {
  const safeDelay = Math.max(0, delaySecPerSmp);
  const band =
    INTERSECTION_LOS_BANDS.find((item) => safeDelay <= item.maxDelaySec) ??
    INTERSECTION_LOS_BANDS[INTERSECTION_LOS_BANDS.length - 1];

  return {
    grade: band.grade,
    label: band.label,
    description: band.description,
    djRangeText: band.rangeText,
    sourceNote: INTERSECTION_LOS_SOURCE_NOTE,
  };
}
