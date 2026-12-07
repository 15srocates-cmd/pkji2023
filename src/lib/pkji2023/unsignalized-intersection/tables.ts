import type { VerificationState } from "../types";
import type { CitySizeClass } from "../urban-road/types";
import type {
  IntersectionSideFriction,
  IntersectionTypeCode,
  MajorMedianType,
  RoadEnvironmentType,
} from "./types";

/**
 * ============================================================================
 * TABEL ACUAN MODUL SIMPANG TAK BERSINYAL — PKJI 2023
 * ============================================================================
 * STATUS: DRAFT_UNVERIFIED
 * Nilai tabel & persamaan empiris disusun sebagai kerangka awal agar modul
 * dapat diuji & dijalankan. Pada tahap verifikasi, seluruh koefisien WAJIB
 * diaudit terhadap PDF resmi PKJI 2023 (09/P/BM/2023) & Excel pembanding.
 */
export const UNSIGNALIZED_TABLES_VERIFICATION_STATE: VerificationState =
  "draft_unverified";

export const INTERSECTION_TYPE_OPTIONS: readonly {
  code: IntersectionTypeCode;
  label: string;
  arms: 3 | 4;
  minorLanes: 2 | 4;
  majorLanes: 2 | 4;
  c0: number;
}[] = [
  { code: "322", label: "322 — Simpang-3 (Minor 2 lajur, Mayor 2 lajur)", arms: 3, minorLanes: 2, majorLanes: 2, c0: 2700 },
  { code: "324", label: "324 — Simpang-3 (Minor 2 lajur, Mayor 4 lajur)", arms: 3, minorLanes: 2, majorLanes: 4, c0: 2900 },
  { code: "342", label: "342 — Simpang-3 (Minor 4 lajur, Mayor 2 lajur)", arms: 3, minorLanes: 4, majorLanes: 2, c0: 2900 },
  { code: "344", label: "344 — Simpang-3 (Minor 4 lajur, Mayor 4 lajur)", arms: 3, minorLanes: 4, majorLanes: 4, c0: 3200 },
  { code: "422", label: "422 — Simpang-4 (Minor 2 lajur, Mayor 2 lajur)", arms: 4, minorLanes: 2, majorLanes: 2, c0: 2900 },
  { code: "424", label: "424 — Simpang-4 (Minor 2 lajur, Mayor 4 lajur)", arms: 4, minorLanes: 2, majorLanes: 4, c0: 3400 },
  { code: "444", label: "444 — Simpang-4 (Minor 4 lajur, Mayor 4 lajur)", arms: 4, minorLanes: 4, majorLanes: 4, c0: 3400 },
];

export const MAJOR_MEDIAN_OPTIONS: readonly {
  value: MajorMedianType;
  label: string;
  factor: number;
}[] = [
  { value: "tanpa_median", label: "Tidak Ada Median pada Jalan Mayor", factor: 1.0 },
  { value: "median_sempit", label: "Ada Median Sempit (< 3,0 m)", factor: 1.05 },
  { value: "median_lebar", label: "Ada Median Lebar (≥ 3,0 m)", factor: 1.2 },
];

export const ROAD_ENVIRONMENT_OPTIONS: readonly {
  value: RoadEnvironmentType;
  label: string;
}[] = [
  { value: "komersial", label: "Komersial (Pertokoan / Pasar / Perkantoran)" },
  { value: "permukiman", label: "Permukiman (Perumahan)" },
  { value: "akses_terbatas", label: "Akses Terbatas (Jalan Tanpa Akses Langsung)" },
];

export const INTERSECTION_SIDE_FRICTION_OPTIONS: readonly {
  value: IntersectionSideFriction;
  label: string;
}[] = [
  { value: "rendah", label: "Rendah" },
  { value: "sedang", label: "Sedang" },
  { value: "tinggi", label: "Tinggi" },
];

/**
 * EMP Simpang Tak Bersinyal — TODO: Verifikasi terhadap Tabel EMP Simpang PKJI 2023.
 */
export const UNSIGNALIZED_EMP = {
  MP: 1.0,
  KS: 1.3,
  SM: 0.5,
} as const;

/**
 * Faktor Koreksi Ukuran Kota Simpang Tak Bersinyal (FUK)
 * TODO: Verifikasi terhadap Tabel FUK Simpang PKJI 2023.
 */
export const UNSIGNALIZED_FUK_TABLE: Record<CitySizeClass, number> = {
  lt_0_1: 0.82,
  "0_1_to_0_5": 0.88,
  "0_5_to_1_0": 0.94,
  "1_0_to_3_0": 1.0,
  gt_3_0: 1.05,
};

/**
 * Faktor Koreksi Tipe Lingkungan & Hambatan Samping dasar (pada RKTB = 0)
 * TODO: Verifikasi terhadap Tabel FHS Simpang PKJI 2023.
 */
export const UNSIGNALIZED_FHS_BASE: Record<
  RoadEnvironmentType,
  Record<IntersectionSideFriction, number>
> = {
  komersial: { tinggi: 0.93, sedang: 0.94, rendah: 0.95 },
  permukiman: { tinggi: 0.96, sedang: 0.97, rendah: 0.98 },
  akses_terbatas: { tinggi: 1.0, sedang: 1.0, rendah: 1.0 },
};

/**
 * Faktor Koreksi Lebar Pendekat Rata-Rata (FLP) berdasarkan Tipe Simpang & LR (m)
 * TODO: Verifikasi persamaan FLP terhadap PKJI 2023.
 */
export function computeFactorApproachWidth(
  code: IntersectionTypeCode,
  avgWidthM: number
): number {
  const lr = Math.max(2.5, Math.min(10, avgWidthM));
  switch (code) {
    case "422":
      return 0.7 + 0.0866 * lr;
    case "424":
    case "444":
      return 0.61 + 0.074 * lr;
    case "322":
      return 0.73 + 0.076 * lr;
    case "324":
    case "342":
      return 0.62 + 0.0646 * lr;
    case "344":
      return 0.61 + 0.074 * lr;
  }
}

/**
 * Faktor Koreksi Rasio Arus Jalan Minor (FRmi)
 * TODO: Verifikasi persamaan FRmi terhadap kurva PKJI 2023.
 */
export function computeFactorMinorRatio(
  code: IntersectionTypeCode,
  rmi: number
): number {
  const r = Math.max(0.1, Math.min(0.9, rmi));
  if (code === "422" || code === "322") {
    return 1.19 * r * r - 1.19 * r + 1.19;
  }
  if (code === "324" || code === "342" || code === "424") {
    return 16.6 * Math.pow(r, 4) - 33.3 * Math.pow(r, 3) + 25.3 * r * r - 8.6 * r + 1.95;
  }
  return 1.11 * r * r - 1.11 * r + 1.11;
}
