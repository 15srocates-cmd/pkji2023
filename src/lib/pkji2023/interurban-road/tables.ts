import type { VerificationState } from "../types";
import type { TablePoint } from "../utils";
import type { DirectionalSplit, SideFrictionClass } from "../urban-road/types";
import type {
  AlignmentTerrain,
  InterurbanRoadType,
  RoadFunctionClass,
} from "./types";

/**
 * ============================================================================
 * TABEL ACUAN MODUL JALAN LUAR KOTA — PKJI 2023
 * ============================================================================
 * STATUS: DRAFT_UNVERIFIED
 * Nilai koefisien disusun sebagai kerangka awal agar modul dapat diuji dan
 * dijalankan. Pada tahap verifikasi, seluruh tabel WAJIB diaudit terhadap
 * PDF resmi PKJI 2023 (09/P/BM/2023) & Excel pembanding pengguna.
 */
export const INTERURBAN_TABLES_VERIFICATION_STATE: VerificationState =
  "draft_unverified";

export const INTERURBAN_ROAD_TYPE_OPTIONS: readonly {
  value: InterurbanRoadType;
  label: string;
  isDivided: boolean;
  analyzedLanes: number;
  totalPhysicalLanes: number;
  defaultWidthM: number;
  widthInputLabel: string;
  widthHelperText: string;
}[] = [
  {
    value: "2/2-TT",
    label: "2/2-TT (2 Lajur 2 Arah Tak Terbagi)",
    isDivided: false,
    analyzedLanes: 2,
    totalPhysicalLanes: 2,
    defaultWidthM: 7.0,
    widthInputLabel: "Lebar Jalur Lalu Lintas Total 2 Arah (m)",
    widthHelperText: "Untuk 2/2-TT, masukkan lebar total kedua arah (mis. 7,0 m).",
  },
  {
    value: "4/2-TT",
    label: "4/2-TT (4 Lajur 2 Arah Tak Terbagi)",
    isDivided: false,
    analyzedLanes: 4,
    totalPhysicalLanes: 4,
    defaultWidthM: 3.5,
    widthInputLabel: "Lebar Per Lajur Efektif (m)",
    widthHelperText: "Masukkan lebar per lajur (mis. 3,5 m); analisis total 2 arah (4 lajur).",
  },
  {
    value: "4/2-T",
    label: "4/2-T (4 Lajur 2 Arah Terbagi)",
    isDivided: true,
    analyzedLanes: 2,
    totalPhysicalLanes: 4,
    defaultWidthM: 3.5,
    widthInputLabel: "Lebar Per Lajur Efektif (m)",
    widthHelperText: "Masukkan lebar per lajur (mis. 3,5 m); analisis dilakukan per arah (2 lajur).",
  },
  {
    value: "6/2-T",
    label: "6/2-T (6 Lajur 2 Arah Terbagi)",
    isDivided: true,
    analyzedLanes: 3,
    totalPhysicalLanes: 6,
    defaultWidthM: 3.5,
    widthInputLabel: "Lebar Per Lajur Efektif (m)",
    widthHelperText: "Masukkan lebar per lajur (mis. 3,5 m); analisis dilakukan per arah (3 lajur).",
  },
];

export const ALIGNMENT_TERRAIN_OPTIONS: readonly {
  value: AlignmentTerrain;
  label: string;
  summary: string;
}[] = [
  { value: "datar", label: "Datar", summary: "Alinyemen vertikal & horizontal landai (kelandaian kecil)" },
  { value: "bukit", label: "Perbukitan", summary: "Naik-turun sedang; kendaraan berat mulai memengaruhi arus" },
  { value: "gunung", label: "Pegunungan", summary: "Kelandaian curam & tikungan tajam; pengaruh kendaraan berat tinggi" },
];

export const ROAD_FUNCTION_OPTIONS: readonly {
  value: RoadFunctionClass;
  label: string;
}[] = [
  { value: "arteri", label: "Jalan Arteri (Primer)" },
  { value: "kolektor", label: "Jalan Kolektor (Primer)" },
  { value: "lokal", label: "Jalan Lokal" },
];

/**
 * Kapasitas Dasar Jalan Luar Kota C0 (SMP/jam) berdasarkan tipe jalan & alinyemen
 * TODO: Verifikasi terhadap Tabel C0 Jalan Luar Kota PKJI 2023.
 * - 2/2-TT: total 2 arah
 * - 4/2-TT, 4/2-T, 6/2-T: per lajur
 */
export const INTERURBAN_C0_TABLE: Record<
  "2/2-TT" | "4/2-TT" | "divided_per_lane",
  Record<AlignmentTerrain, number>
> = {
  "2/2-TT": {
    datar: 3100,
    bukit: 3000,
    gunung: 2900,
  },
  "4/2-TT": {
    datar: 1700,
    bukit: 1650,
    gunung: 1600,
  },
  divided_per_lane: {
    datar: 1900,
    bukit: 1850,
    gunung: 1800,
  },
};

/**
 * EMP Jalan Luar Kota (MP, KS, BB, TB, SM) tergantung tipe jalan, alinyemen & arus total
 * TODO: Verifikasi terhadap Tabel EMP Jalan Luar Kota PKJI 2023.
 */
export function lookupInterurbanEmp(params: {
  roadType: InterurbanRoadType;
  terrain: AlignmentTerrain;
  totalVehiclesPerHour: number;
}): {
  empMP: number;
  empKS: number;
  empBB: number;
  empTB: number;
  empSM: number;
  tableRef: string;
} {
  const { roadType, terrain, totalVehiclesPerHour } = params;
  const isTwoLane = roadType === "2/2-TT";

  // Kategori tingkat arus (rendah / sedang / tinggi)
  const flowTier: 0 | 1 | 2 = isTwoLane
    ? totalVehiclesPerHour < 800
      ? 0
      : totalVehiclesPerHour < 1350
        ? 1
        : 2
    : totalVehiclesPerHour < 1250
      ? 0
      : totalVehiclesPerHour < 2250
        ? 1
        : 2;

  if (isTwoLane) {
    const table: Record<
      AlignmentTerrain,
      readonly { ks: number; bb: number; tb: number; sm: number }[]
    > = {
      datar: [
        { ks: 1.2, bb: 1.2, tb: 1.6, sm: 0.6 },
        { ks: 1.8, bb: 1.8, tb: 2.5, sm: 0.8 },
        { ks: 1.5, bb: 1.6, tb: 2.0, sm: 0.6 },
      ],
      bukit: [
        { ks: 1.8, bb: 1.6, tb: 4.8, sm: 0.4 },
        { ks: 2.4, bb: 2.0, tb: 4.6, sm: 0.5 },
        { ks: 2.0, bb: 1.8, tb: 4.0, sm: 0.4 },
      ],
      gunung: [
        { ks: 3.5, bb: 2.5, tb: 5.5, sm: 0.3 },
        { ks: 3.0, bb: 2.2, tb: 5.2, sm: 0.3 },
        { ks: 2.5, bb: 2.0, tb: 4.5, sm: 0.3 },
      ],
    };
    const row = table[terrain][flowTier];
    return {
      empMP: 1.0,
      empKS: row.ks,
      empBB: row.bb,
      empTB: row.tb,
      empSM: row.sm,
      tableRef: "Tabel EMP Jalan Luar Kota 2/2-TT (PKJI 2023 — Draft)",
    };
  }

  const multiLaneTable: Record<
    AlignmentTerrain,
    readonly { ks: number; bb: number; tb: number; sm: number }[]
  > = {
    datar: [
      { ks: 1.2, bb: 1.2, tb: 1.6, sm: 0.5 },
      { ks: 1.4, bb: 1.4, tb: 2.0, sm: 0.6 },
      { ks: 1.6, bb: 1.6, tb: 2.4, sm: 0.8 },
    ],
    bukit: [
      { ks: 1.8, bb: 1.6, tb: 4.8, sm: 0.4 },
      { ks: 2.0, bb: 1.8, tb: 4.5, sm: 0.5 },
      { ks: 2.2, bb: 2.0, tb: 4.2, sm: 0.6 },
    ],
    gunung: [
      { ks: 3.2, bb: 2.2, tb: 5.5, sm: 0.3 },
      { ks: 2.8, bb: 2.0, tb: 5.0, sm: 0.3 },
      { ks: 2.5, bb: 1.8, tb: 4.5, sm: 0.3 },
    ],
  };
  const row = multiLaneTable[terrain][flowTier];
  return {
    empMP: 1.0,
    empKS: row.ks,
    empBB: row.bb,
    empTB: row.tb,
    empSM: row.sm,
    tableRef: "Tabel EMP Jalan Luar Kota Berlajur Banyak (PKJI 2023 — Draft)",
  };
}

/**
 * Faktor Koreksi Lebar Jalur/Lajur Jalan Luar Kota (FCLJ)
 * TODO: Verifikasi terhadap Tabel FCLJ Jalan Luar Kota PKJI 2023.
 */
export const INTERURBAN_FCLJ_2_2_TT: readonly TablePoint[] = [
  { x: 5.0, y: 0.69 },
  { x: 6.0, y: 0.91 },
  { x: 7.0, y: 1.0 },
  { x: 8.0, y: 1.08 },
  { x: 9.0, y: 1.15 },
  { x: 10.0, y: 1.21 },
  { x: 11.0, y: 1.27 },
];

export const INTERURBAN_FCLJ_PER_LANE: readonly TablePoint[] = [
  { x: 3.0, y: 0.91 },
  { x: 3.25, y: 0.96 },
  { x: 3.5, y: 1.0 },
  { x: 3.75, y: 1.03 },
];

/**
 * Faktor Koreksi Pemisah Arah (FCPA) untuk Jalan Luar Kota Tak Terbagi
 * TODO: Verifikasi terhadap Tabel FCPA Jalan Luar Kota PKJI 2023.
 */
export const INTERURBAN_FCPA_TABLE: Record<
  "2/2-TT" | "4/2-TT",
  Record<DirectionalSplit, number>
> = {
  "2/2-TT": {
    "50-50": 1.0,
    "55-45": 0.97,
    "60-40": 0.94,
    "65-35": 0.91,
    "70-30": 0.88,
  },
  "4/2-TT": {
    "50-50": 1.0,
    "55-45": 0.985,
    "60-40": 0.97,
    "65-35": 0.955,
    "70-30": 0.94,
  },
};

export const INTERURBAN_FCPA_POINTS: Record<
  "2/2-TT" | "4/2-TT",
  readonly TablePoint[]
> = {
  "2/2-TT": [
    { x: 50, y: 1.0 },
    { x: 55, y: 0.97 },
    { x: 60, y: 0.94 },
    { x: 65, y: 0.91 },
    { x: 70, y: 0.88 },
    { x: 80, y: 0.82 },
  ],
  "4/2-TT": [
    { x: 50, y: 1.0 },
    { x: 55, y: 0.985 },
    { x: 60, y: 0.97 },
    { x: 65, y: 0.955 },
    { x: 70, y: 0.94 },
    { x: 80, y: 0.91 },
  ],
};

/**
 * Faktor Koreksi Hambatan Samping & Lebar Bahu Jalan Luar Kota (FCHS)
 * TODO: Verifikasi terhadap Tabel FCHS Jalan Luar Kota PKJI 2023.
 */
export const INTERURBAN_FCHS_TABLE: Record<
  "2/2-TT" | "multilane",
  Record<SideFrictionClass, readonly TablePoint[]>
> = {
  "2/2-TT": {
    SR: [
      { x: 0.5, y: 0.97 },
      { x: 1.0, y: 0.99 },
      { x: 1.5, y: 1.0 },
      { x: 2.0, y: 1.02 },
    ],
    R: [
      { x: 0.5, y: 0.93 },
      { x: 1.0, y: 0.95 },
      { x: 1.5, y: 0.97 },
      { x: 2.0, y: 1.0 },
    ],
    S: [
      { x: 0.5, y: 0.88 },
      { x: 1.0, y: 0.91 },
      { x: 1.5, y: 0.94 },
      { x: 2.0, y: 0.98 },
    ],
    T: [
      { x: 0.5, y: 0.84 },
      { x: 1.0, y: 0.87 },
      { x: 1.5, y: 0.91 },
      { x: 2.0, y: 0.95 },
    ],
    ST: [
      { x: 0.5, y: 0.8 },
      { x: 1.0, y: 0.83 },
      { x: 1.5, y: 0.88 },
      { x: 2.0, y: 0.93 },
    ],
  },
  multilane: {
    SR: [
      { x: 0.5, y: 0.99 },
      { x: 1.0, y: 1.0 },
      { x: 1.5, y: 1.01 },
      { x: 2.0, y: 1.03 },
    ],
    R: [
      { x: 0.5, y: 0.96 },
      { x: 1.0, y: 0.98 },
      { x: 1.5, y: 1.0 },
      { x: 2.0, y: 1.02 },
    ],
    S: [
      { x: 0.5, y: 0.93 },
      { x: 1.0, y: 0.95 },
      { x: 1.5, y: 0.98 },
      { x: 2.0, y: 1.0 },
    ],
    T: [
      { x: 0.5, y: 0.9 },
      { x: 1.0, y: 0.92 },
      { x: 1.5, y: 0.95 },
      { x: 2.0, y: 0.98 },
    ],
    ST: [
      { x: 0.5, y: 0.88 },
      { x: 1.0, y: 0.9 },
      { x: 1.5, y: 0.93 },
      { x: 2.0, y: 0.96 },
    ],
  },
};

/**
 * Kecepatan Arus Bebas Dasar MP Jalan Luar Kota (VBD, km/jam)
 * TODO: Verifikasi terhadap Tabel VBD Jalan Luar Kota PKJI 2023.
 */
export const INTERURBAN_VBD_TABLE: Record<
  InterurbanRoadType,
  Record<AlignmentTerrain, number>
> = {
  "2/2-TT": { datar: 68, bukit: 61, gunung: 55 },
  "4/2-TT": { datar: 74, bukit: 68, gunung: 61 },
  "4/2-T": { datar: 78, bukit: 71, gunung: 64 },
  "6/2-T": { datar: 83, bukit: 75, gunung: 67 },
};

/**
 * Penyesuaian Kecepatan Arus Bebas Akibat Lebar Jalur/Lajur (VBL, km/jam)
 * TODO: Verifikasi terhadap Tabel VBL Jalan Luar Kota PKJI 2023.
 */
export const INTERURBAN_VBL_2_2_TT: readonly TablePoint[] = [
  { x: 5.0, y: -11.0 },
  { x: 6.0, y: -3.0 },
  { x: 7.0, y: 0.0 },
  { x: 8.0, y: 1.0 },
  { x: 9.0, y: 2.0 },
  { x: 10.0, y: 3.0 },
  { x: 11.0, y: 3.0 },
];

export const INTERURBAN_VBL_PER_LANE: readonly TablePoint[] = [
  { x: 3.0, y: -4.0 },
  { x: 3.25, y: -2.0 },
  { x: 3.5, y: 0.0 },
  { x: 3.75, y: 2.0 },
];

/**
 * Faktor Koreksi Kecepatan Arus Bebas Akibat Hambatan Samping & Bahu (FVBHS)
 * TODO: Verifikasi terhadap Tabel FVBHS Jalan Luar Kota PKJI 2023.
 */
export const INTERURBAN_FVBHS_TABLE: Record<
  "2/2-TT" | "multilane",
  Record<SideFrictionClass, readonly TablePoint[]>
> = {
  "2/2-TT": {
    SR: [
      { x: 0.5, y: 0.99 },
      { x: 1.0, y: 1.0 },
      { x: 1.5, y: 1.0 },
      { x: 2.0, y: 1.0 },
    ],
    R: [
      { x: 0.5, y: 0.96 },
      { x: 1.0, y: 0.97 },
      { x: 1.5, y: 0.98 },
      { x: 2.0, y: 0.99 },
    ],
    S: [
      { x: 0.5, y: 0.92 },
      { x: 1.0, y: 0.94 },
      { x: 1.5, y: 0.96 },
      { x: 2.0, y: 0.97 },
    ],
    T: [
      { x: 0.5, y: 0.87 },
      { x: 1.0, y: 0.89 },
      { x: 1.5, y: 0.92 },
      { x: 2.0, y: 0.95 },
    ],
    ST: [
      { x: 0.5, y: 0.8 },
      { x: 1.0, y: 0.83 },
      { x: 1.5, y: 0.87 },
      { x: 2.0, y: 0.91 },
    ],
  },
  multilane: {
    SR: [
      { x: 0.5, y: 1.0 },
      { x: 1.0, y: 1.0 },
      { x: 1.5, y: 1.0 },
      { x: 2.0, y: 1.0 },
    ],
    R: [
      { x: 0.5, y: 0.97 },
      { x: 1.0, y: 0.98 },
      { x: 1.5, y: 0.99 },
      { x: 2.0, y: 1.0 },
    ],
    S: [
      { x: 0.5, y: 0.94 },
      { x: 1.0, y: 0.96 },
      { x: 1.5, y: 0.97 },
      { x: 2.0, y: 0.98 },
    ],
    T: [
      { x: 0.5, y: 0.9 },
      { x: 1.0, y: 0.92 },
      { x: 1.5, y: 0.94 },
      { x: 2.0, y: 0.96 },
    ],
    ST: [
      { x: 0.5, y: 0.85 },
      { x: 1.0, y: 0.88 },
      { x: 1.5, y: 0.91 },
      { x: 2.0, y: 0.94 },
    ],
  },
};

/**
 * Faktor Koreksi Kecepatan Arus Bebas Akibat Kelas Fungsi Jalan (FVBFJ)
 * TODO: Verifikasi terhadap Tabel FVBFJ Jalan Luar Kota PKJI 2023.
 */
export const INTERURBAN_FVBFJ_TABLE: Record<RoadFunctionClass, number> = {
  arteri: 1.0,
  kolektor: 0.94,
  lokal: 0.88,
};

/**
 * Rasio VT/VB sebagai fungsi DJ untuk Jalan Luar Kota — Draft
 * TODO: Ganti dengan titik kurva digitalisasi eksak dari Grafik VT vs DJ PKJI 2023.
 */
export const INTERURBAN_VT_RATIO_BY_DJ: Record<
  "2/2-TT" | "multilane",
  readonly TablePoint[]
> = {
  "2/2-TT": [
    { x: 0.0, y: 1.0 },
    { x: 0.2, y: 0.94 },
    { x: 0.4, y: 0.87 },
    { x: 0.6, y: 0.79 },
    { x: 0.75, y: 0.71 },
    { x: 0.85, y: 0.64 },
    { x: 0.95, y: 0.56 },
    { x: 1.0, y: 0.5 },
    { x: 1.2, y: 0.34 },
  ],
  multilane: [
    { x: 0.0, y: 1.0 },
    { x: 0.2, y: 0.97 },
    { x: 0.4, y: 0.93 },
    { x: 0.6, y: 0.87 },
    { x: 0.75, y: 0.8 },
    { x: 0.85, y: 0.73 },
    { x: 0.95, y: 0.64 },
    { x: 1.0, y: 0.56 },
    { x: 1.2, y: 0.37 },
  ],
};
