import type { VerificationState } from "../types";
import type { TablePoint } from "../utils";
import type {
  CitySizeClass,
  DirectionalSplit,
  RoadSideType,
  SideFrictionClass,
  UrbanRoadType,
} from "./types";

/**
 * ============================================================================
 * TABEL ACUAN MODUL JALAN PERKOTAAN — PKJI 2023
 * ============================================================================
 * STATUS: DRAFT_UNVERIFIED
 * Nilai numerik di file ini disusun sebagai kerangka awal agar kalkulator &
 * arsitektur unit test dapat dijalankan. Pada tahap verifikasi berikutnya,
 * setiap tabel WAJIB diaudit dan dikunci 100% terhadap PDF resmi PKJI 2023
 * (09/P/BM/2023) dan Excel pembanding pengguna.
 */
export const URBAN_TABLES_VERIFICATION_STATE: VerificationState =
  "draft_unverified";

export const URBAN_ROAD_TYPE_OPTIONS: readonly {
  value: UrbanRoadType;
  label: string;
  shortLabel: string;
  isDivided: boolean;
  isOneWay: boolean;
  analyzedLanes: number;
  totalPhysicalLanes: number;
  defaultWidthM: number;
  widthInputLabel: string;
  widthHelperText: string;
}[] = [
  {
    value: "2/2-TT",
    label: "2/2-TT (2 Lajur 2 Arah Tak Terbagi)",
    shortLabel: "2/2-TT",
    isDivided: false,
    isOneWay: false,
    analyzedLanes: 2,
    totalPhysicalLanes: 2,
    defaultWidthM: 7.0,
    widthInputLabel: "Lebar Jalur Lalu Lintas Total 2 Arah (m)",
    widthHelperText: "Untuk 2/2-TT, masukkan lebar total kedua arah (mis. 7,0 m).",
  },
  {
    value: "4/2-T",
    label: "4/2-T (4 Lajur 2 Arah Terbagi)",
    shortLabel: "4/2-T",
    isDivided: true,
    isOneWay: false,
    analyzedLanes: 2,
    totalPhysicalLanes: 4,
    defaultWidthM: 3.5,
    widthInputLabel: "Lebar Per Lajur Efektif (m)",
    widthHelperText: "Untuk jalan terbagi, masukkan lebar per lajur (mis. 3,5 m); analisis dilakukan per arah (2 lajur).",
  },
  {
    value: "6/2-T",
    label: "6/2-T (6 Lajur 2 Arah Terbagi)",
    shortLabel: "6/2-T",
    isDivided: true,
    isOneWay: false,
    analyzedLanes: 3,
    totalPhysicalLanes: 6,
    defaultWidthM: 3.5,
    widthInputLabel: "Lebar Per Lajur Efektif (m)",
    widthHelperText: "Analisis dilakukan per arah (3 lajur per arah).",
  },
  {
    value: "8/2-T",
    label: "8/2-T (8 Lajur 2 Arah Terbagi)",
    shortLabel: "8/2-T",
    isDivided: true,
    isOneWay: false,
    analyzedLanes: 4,
    totalPhysicalLanes: 8,
    defaultWidthM: 3.5,
    widthInputLabel: "Lebar Per Lajur Efektif (m)",
    widthHelperText: "Analisis dilakukan per arah (4 lajur per arah).",
  },
  {
    value: "1/1",
    label: "1/1 (1 Lajur Satu Arah)",
    shortLabel: "1/1 (1 Arah)",
    isDivided: false,
    isOneWay: true,
    analyzedLanes: 1,
    totalPhysicalLanes: 1,
    defaultWidthM: 3.5,
    widthInputLabel: "Lebar Per Lajur Efektif (m)",
    widthHelperText: "Jalan satu arah 1 lajur.",
  },
  {
    value: "2/1",
    label: "2/1 (2 Lajur Satu Arah)",
    shortLabel: "2/1 (1 Arah)",
    isDivided: false,
    isOneWay: true,
    analyzedLanes: 2,
    totalPhysicalLanes: 2,
    defaultWidthM: 3.5,
    widthInputLabel: "Lebar Per Lajur Efektif (m)",
    widthHelperText: "Jalan satu arah 2 lajur.",
  },
  {
    value: "3/1",
    label: "3/1 (3 Lajur Satu Arah)",
    shortLabel: "3/1 (1 Arah)",
    isDivided: false,
    isOneWay: true,
    analyzedLanes: 3,
    totalPhysicalLanes: 3,
    defaultWidthM: 3.5,
    widthInputLabel: "Lebar Per Lajur Efektif (m)",
    widthHelperText: "Jalan satu arah 3 lajur.",
  },
  {
    value: "4/1",
    label: "4/1 (4 Lajur Satu Arah)",
    shortLabel: "4/1 (1 Arah)",
    isDivided: false,
    isOneWay: true,
    analyzedLanes: 4,
    totalPhysicalLanes: 4,
    defaultWidthM: 3.5,
    widthInputLabel: "Lebar Per Lajur Efektif (m)",
    widthHelperText: "Jalan satu arah 4 lajur.",
  },
];

export const SIDE_FRICTION_OPTIONS: readonly {
  value: SideFrictionClass;
  label: string;
  summary: string;
}[] = [
  { value: "SR", label: "Sangat Rendah (SR)", summary: "Permukiman, jalan dengan akses samping hampir tidak ada" },
  { value: "R", label: "Rendah (R)", summary: "Permukiman, beberapa angkutan umum & aktivitas tepi ringan" },
  { value: "S", label: "Sedang (S)", summary: "Daerah industri / perkantoran dengan beberapa toko di sisi jalan" },
  { value: "T", label: "Tinggi (T)", summary: "Daerah komersial, aktivitas sisi jalan & parkir cukup padat" },
  { value: "ST", label: "Sangat Tinggi (ST)", summary: "Daerah komersial padat dengan aktivitas pasar di tepi jalan" },
];

export const CITY_SIZE_OPTIONS: readonly {
  value: CitySizeClass;
  label: string;
}[] = [
  { value: "lt_0_1", label: "< 0,1 juta jiwa (Kota Sangat Kecil)" },
  { value: "0_1_to_0_5", label: "0,1 – 0,5 juta jiwa (Kota Kecil)" },
  { value: "0_5_to_1_0", label: "0,5 – 1,0 juta jiwa (Kota Sedang)" },
  { value: "1_0_to_3_0", label: "1,0 – 3,0 juta jiwa (Kota Besar)" },
  { value: "gt_3_0", label: "> 3,0 juta jiwa (Kota Sangat Besar / Metropolitan)" },
];

export const DIRECTIONAL_SPLIT_OPTIONS: readonly {
  value: DirectionalSplit;
  label: string;
}[] = [
  { value: "50-50", label: "50% – 50% (Seimbang)" },
  { value: "55-45", label: "55% – 45%" },
  { value: "60-40", label: "60% – 40%" },
  { value: "65-35", label: "65% – 35%" },
  { value: "70-30", label: "70% – 30%" },
];

/**
 * Kapasitas Dasar C0 (SMP/jam) — TODO: Verifikasi terhadap Tabel C0 PKJI 2023.
 * - 2/2-TT: total dua arah
 * - Terbagi & Satu Arah: per lajur
 */
export const BASE_CAPACITY_C0 = {
  undividedTwoWayTotal: 2900,
  dividedOrOneWayPerLane: 1650,
} as const;

/**
 * Ekivalensi Mobil Penumpang (EMP) Jalan Perkotaan — TODO: Verifikasi terhadap Tabel EMP PKJI 2023.
 */
export function lookupUrbanEmp(params: {
  roadType: UrbanRoadType;
  totalVehiclesPerHour: number;
  carriagewayWidthM: number;
}): { empMP: number; empKS: number; empSM: number; tableRef: string } {
  const { roadType, totalVehiclesPerHour, carriagewayWidthM } = params;

  if (roadType === "2/2-TT") {
    const isHighFlow = totalVehiclesPerHour >= 1800;
    const empKS = isHighFlow ? 1.2 : 1.3;
    const empSM = isHighFlow
      ? carriagewayWidthM <= 6
        ? 0.35
        : 0.25
      : carriagewayWidthM <= 6
        ? 0.5
        : 0.4;
    return {
      empMP: 1.0,
      empKS,
      empSM,
      tableRef: "Tabel EMP Jalan Perkotaan Tak Terbagi (PKJI 2023 — Draft)",
    };
  }

  // Jalan terbagi (4/2-T, 6/2-T, 8/2-T) & jalan satu arah
  const isTwoLanes = roadType === "4/2-T" || roadType === "2/1" || roadType === "1/1";
  const threshold = isTwoLanes ? 1050 : 1100;
  const isHighFlow = totalVehiclesPerHour >= threshold;

  return {
    empMP: 1.0,
    empKS: isHighFlow ? 1.2 : 1.3,
    empSM: isHighFlow ? 0.25 : 0.4,
    tableRef: "Tabel EMP Jalan Perkotaan Terbagi & Satu Arah (PKJI 2023 — Draft)",
  };
}

/**
 * Faktor Koreksi Lebar Jalur/Lajur Lalu Lintas (FCLJ) — TODO: Verifikasi terhadap Tabel FCLJ PKJI 2023.
 */
export const FCLJ_UNDIVIDED_POINTS: readonly TablePoint[] = [
  { x: 5.0, y: 0.56 },
  { x: 6.0, y: 0.87 },
  { x: 7.0, y: 1.0 },
  { x: 8.0, y: 1.14 },
  { x: 9.0, y: 1.25 },
  { x: 10.0, y: 1.29 },
  { x: 11.0, y: 1.34 },
];

export const FCLJ_DIVIDED_PER_LANE_POINTS: readonly TablePoint[] = [
  { x: 3.0, y: 0.92 },
  { x: 3.25, y: 0.96 },
  { x: 3.5, y: 1.0 },
  { x: 3.75, y: 1.04 },
  { x: 4.0, y: 1.08 },
];

/**
 * Faktor Koreksi Pemisah Arah (FCPA) untuk 2/2-TT — TODO: Verifikasi terhadap Tabel FCPA PKJI 2023.
 * Menyediakan titik tabel untuk interpolasi linier otomatis berdasarkan % arus arah dominan.
 */
export const FCPA_UNDIVIDED_TABLE: Record<DirectionalSplit, number> = {
  "50-50": 1.0,
  "55-45": 0.97,
  "60-40": 0.94,
  "65-35": 0.91,
  "70-30": 0.88,
};

export const FCPA_UNDIVIDED_POINTS: readonly TablePoint[] = [
  { x: 50, y: 1.0 },
  { x: 55, y: 0.97 },
  { x: 60, y: 0.94 },
  { x: 65, y: 0.91 },
  { x: 70, y: 0.88 },
  { x: 80, y: 0.82 },
];

export const DIRECTIONAL_SPLIT_NUMERIC: Record<DirectionalSplit, number> = {
  "50-50": 50,
  "55-45": 55,
  "60-40": 60,
  "65-35": 65,
  "70-30": 70,
};

/**
 * Faktor Koreksi Ukuran Kota (FCUK) — TODO: Verifikasi terhadap Tabel FCUK PKJI 2023.
 */
export const FCUK_TABLE: Record<CitySizeClass, number> = {
  lt_0_1: 0.86,
  "0_1_to_0_5": 0.9,
  "0_5_to_1_0": 0.94,
  "1_0_to_3_0": 1.0,
  gt_3_0: 1.04,
};

/**
 * Faktor Koreksi Hambatan Samping & Bahu/Kereb (FCHS) — TODO: Verifikasi terhadap Tabel FCHS PKJI 2023.
 */
export const FCHS_TABLE: Record<
  "undivided" | "divided",
  Record<RoadSideType, Record<SideFrictionClass, readonly TablePoint[]>>
> = {
  undivided: {
    bahu: {
      SR: [
        { x: 0.5, y: 0.94 },
        { x: 1.0, y: 0.96 },
        { x: 1.5, y: 0.99 },
        { x: 2.0, y: 1.01 },
      ],
      R: [
        { x: 0.5, y: 0.92 },
        { x: 1.0, y: 0.94 },
        { x: 1.5, y: 0.97 },
        { x: 2.0, y: 1.0 },
      ],
      S: [
        { x: 0.5, y: 0.89 },
        { x: 1.0, y: 0.92 },
        { x: 1.5, y: 0.95 },
        { x: 2.0, y: 0.98 },
      ],
      T: [
        { x: 0.5, y: 0.82 },
        { x: 1.0, y: 0.86 },
        { x: 1.5, y: 0.9 },
        { x: 2.0, y: 0.95 },
      ],
      ST: [
        { x: 0.5, y: 0.73 },
        { x: 1.0, y: 0.79 },
        { x: 1.5, y: 0.85 },
        { x: 2.0, y: 0.91 },
      ],
    },
    kereb: {
      SR: [
        { x: 0.5, y: 0.93 },
        { x: 1.0, y: 0.95 },
        { x: 1.5, y: 0.97 },
        { x: 2.0, y: 0.99 },
      ],
      R: [
        { x: 0.5, y: 0.9 },
        { x: 1.0, y: 0.92 },
        { x: 1.5, y: 0.95 },
        { x: 2.0, y: 0.97 },
      ],
      S: [
        { x: 0.5, y: 0.86 },
        { x: 1.0, y: 0.88 },
        { x: 1.5, y: 0.91 },
        { x: 2.0, y: 0.94 },
      ],
      T: [
        { x: 0.5, y: 0.78 },
        { x: 1.0, y: 0.81 },
        { x: 1.5, y: 0.84 },
        { x: 2.0, y: 0.88 },
      ],
      ST: [
        { x: 0.5, y: 0.68 },
        { x: 1.0, y: 0.72 },
        { x: 1.5, y: 0.77 },
        { x: 2.0, y: 0.82 },
      ],
    },
  },
  divided: {
    bahu: {
      SR: [
        { x: 0.5, y: 0.96 },
        { x: 1.0, y: 0.98 },
        { x: 1.5, y: 1.01 },
        { x: 2.0, y: 1.03 },
      ],
      R: [
        { x: 0.5, y: 0.94 },
        { x: 1.0, y: 0.96 },
        { x: 1.5, y: 1.0 },
        { x: 2.0, y: 1.02 },
      ],
      S: [
        { x: 0.5, y: 0.92 },
        { x: 1.0, y: 0.95 },
        { x: 1.5, y: 0.98 },
        { x: 2.0, y: 1.0 },
      ],
      T: [
        { x: 0.5, y: 0.88 },
        { x: 1.0, y: 0.92 },
        { x: 1.5, y: 0.95 },
        { x: 2.0, y: 0.98 },
      ],
      ST: [
        { x: 0.5, y: 0.84 },
        { x: 1.0, y: 0.88 },
        { x: 1.5, y: 0.92 },
        { x: 2.0, y: 0.96 },
      ],
    },
    kereb: {
      SR: [
        { x: 0.5, y: 0.95 },
        { x: 1.0, y: 0.97 },
        { x: 1.5, y: 0.99 },
        { x: 2.0, y: 1.01 },
      ],
      R: [
        { x: 0.5, y: 0.94 },
        { x: 1.0, y: 0.96 },
        { x: 1.5, y: 0.98 },
        { x: 2.0, y: 1.0 },
      ],
      S: [
        { x: 0.5, y: 0.91 },
        { x: 1.0, y: 0.93 },
        { x: 1.5, y: 0.95 },
        { x: 2.0, y: 0.98 },
      ],
      T: [
        { x: 0.5, y: 0.86 },
        { x: 1.0, y: 0.89 },
        { x: 1.5, y: 0.92 },
        { x: 2.0, y: 0.95 },
      ],
      ST: [
        { x: 0.5, y: 0.81 },
        { x: 1.0, y: 0.85 },
        { x: 1.5, y: 0.88 },
        { x: 2.0, y: 0.92 },
      ],
    },
  },
};

/**
 * Kecepatan Arus Bebas Dasar MP (VBD, km/jam) — TODO: Verifikasi terhadap Tabel VBD PKJI 2023.
 */
export const VBD_MP_TABLE: Record<UrbanRoadType, number> = {
  "2/2-TT": 44,
  "4/2-T": 57,
  "6/2-T": 61,
  "8/2-T": 61,
  "1/1": 57,
  "2/1": 57,
  "3/1": 61,
  "4/1": 61,
};

/**
 * Penyesuaian Kecepatan Arus Bebas Akibat Lebar Jalur/Lajur (VBL, km/jam)
 * TODO: Verifikasi terhadap Tabel VBL PKJI 2023.
 */
export const VBL_UNDIVIDED_POINTS: readonly TablePoint[] = [
  { x: 5.0, y: -9.5 },
  { x: 6.0, y: -3.0 },
  { x: 7.0, y: 0.0 },
  { x: 8.0, y: 3.0 },
  { x: 9.0, y: 4.0 },
  { x: 10.0, y: 6.0 },
  { x: 11.0, y: 7.0 },
];

export const VBL_DIVIDED_PER_LANE_POINTS: readonly TablePoint[] = [
  { x: 3.0, y: -4.0 },
  { x: 3.25, y: -2.0 },
  { x: 3.5, y: 0.0 },
  { x: 3.75, y: 2.0 },
  { x: 4.0, y: 4.0 },
];

/**
 * Faktor Koreksi Kecepatan Arus Bebas Akibat Ukuran Kota (FVBUK)
 * TODO: Verifikasi terhadap Tabel FVBUK PKJI 2023.
 */
export const FVBUK_TABLE: Record<CitySizeClass, number> = {
  lt_0_1: 0.9,
  "0_1_to_0_5": 0.93,
  "0_5_to_1_0": 0.95,
  "1_0_to_3_0": 1.0,
  gt_3_0: 1.03,
};

/**
 * Faktor Koreksi Kecepatan Arus Bebas Akibat Hambatan Samping & Bahu/Kereb (FVBHS)
 * TODO: Verifikasi terhadap Tabel FVBHS PKJI 2023.
 */
export const FVBHS_TABLE: Record<
  "undivided" | "divided",
  Record<RoadSideType, Record<SideFrictionClass, readonly TablePoint[]>>
> = {
  undivided: {
    bahu: {
      SR: [
        { x: 0.5, y: 1.0 },
        { x: 1.0, y: 1.01 },
        { x: 1.5, y: 1.01 },
        { x: 2.0, y: 1.01 },
      ],
      R: [
        { x: 0.5, y: 0.96 },
        { x: 1.0, y: 0.98 },
        { x: 1.5, y: 0.99 },
        { x: 2.0, y: 1.0 },
      ],
      S: [
        { x: 0.5, y: 0.9 },
        { x: 1.0, y: 0.93 },
        { x: 1.5, y: 0.96 },
        { x: 2.0, y: 0.99 },
      ],
      T: [
        { x: 0.5, y: 0.82 },
        { x: 1.0, y: 0.86 },
        { x: 1.5, y: 0.9 },
        { x: 2.0, y: 0.95 },
      ],
      ST: [
        { x: 0.5, y: 0.73 },
        { x: 1.0, y: 0.79 },
        { x: 1.5, y: 0.85 },
        { x: 2.0, y: 0.91 },
      ],
    },
    kereb: {
      SR: [
        { x: 0.5, y: 0.98 },
        { x: 1.0, y: 0.99 },
        { x: 1.5, y: 0.99 },
        { x: 2.0, y: 1.0 },
      ],
      R: [
        { x: 0.5, y: 0.93 },
        { x: 1.0, y: 0.95 },
        { x: 1.5, y: 0.96 },
        { x: 2.0, y: 0.98 },
      ],
      S: [
        { x: 0.5, y: 0.87 },
        { x: 1.0, y: 0.89 },
        { x: 1.5, y: 0.92 },
        { x: 2.0, y: 0.95 },
      ],
      T: [
        { x: 0.5, y: 0.78 },
        { x: 1.0, y: 0.81 },
        { x: 1.5, y: 0.84 },
        { x: 2.0, y: 0.88 },
      ],
      ST: [
        { x: 0.5, y: 0.68 },
        { x: 1.0, y: 0.72 },
        { x: 1.5, y: 0.77 },
        { x: 2.0, y: 0.82 },
      ],
    },
  },
  divided: {
    bahu: {
      SR: [
        { x: 0.5, y: 1.02 },
        { x: 1.0, y: 1.03 },
        { x: 1.5, y: 1.03 },
        { x: 2.0, y: 1.04 },
      ],
      R: [
        { x: 0.5, y: 0.98 },
        { x: 1.0, y: 1.0 },
        { x: 1.5, y: 1.02 },
        { x: 2.0, y: 1.03 },
      ],
      S: [
        { x: 0.5, y: 0.94 },
        { x: 1.0, y: 0.97 },
        { x: 1.5, y: 1.0 },
        { x: 2.0, y: 1.02 },
      ],
      T: [
        { x: 0.5, y: 0.89 },
        { x: 1.0, y: 0.93 },
        { x: 1.5, y: 0.96 },
        { x: 2.0, y: 0.99 },
      ],
      ST: [
        { x: 0.5, y: 0.84 },
        { x: 1.0, y: 0.88 },
        { x: 1.5, y: 0.92 },
        { x: 2.0, y: 0.96 },
      ],
    },
    kereb: {
      SR: [
        { x: 0.5, y: 1.0 },
        { x: 1.0, y: 1.01 },
        { x: 1.5, y: 1.01 },
        { x: 2.0, y: 1.02 },
      ],
      R: [
        { x: 0.5, y: 0.97 },
        { x: 1.0, y: 0.98 },
        { x: 1.5, y: 0.99 },
        { x: 2.0, y: 1.0 },
      ],
      S: [
        { x: 0.5, y: 0.93 },
        { x: 1.0, y: 0.95 },
        { x: 1.5, y: 0.97 },
        { x: 2.0, y: 0.99 },
      ],
      T: [
        { x: 0.5, y: 0.87 },
        { x: 1.0, y: 0.9 },
        { x: 1.5, y: 0.93 },
        { x: 2.0, y: 0.96 },
      ],
      ST: [
        { x: 0.5, y: 0.81 },
        { x: 1.0, y: 0.85 },
        { x: 1.5, y: 0.88 },
        { x: 2.0, y: 0.92 },
      ],
    },
  },
};

/**
 * Kurva Hubungan Kecepatan Tempuh (VT) terhadap Derajat Kejenuhan (DJ)
 * dan Kecepatan Arus Bebas (VB).
 * Rasio VT/VB sebagai fungsi DJ untuk interpolasi 2D — TODO: Ganti dengan
 * titik kurva digitalisasi eksak dari Grafik VT vs DJ di PDF resmi PKJI 2023.
 */
export const VT_RATIO_BY_DJ: Record<"undivided" | "divided", readonly TablePoint[]> =
  {
    undivided: [
      { x: 0.0, y: 1.0 },
      { x: 0.2, y: 0.95 },
      { x: 0.4, y: 0.88 },
      { x: 0.6, y: 0.8 },
      { x: 0.75, y: 0.72 },
      { x: 0.85, y: 0.66 },
      { x: 0.95, y: 0.57 },
      { x: 1.0, y: 0.5 },
      { x: 1.15, y: 0.35 },
      { x: 1.3, y: 0.24 },
    ],
    divided: [
      { x: 0.0, y: 1.0 },
      { x: 0.2, y: 0.97 },
      { x: 0.4, y: 0.93 },
      { x: 0.6, y: 0.87 },
      { x: 0.75, y: 0.8 },
      { x: 0.85, y: 0.73 },
      { x: 0.95, y: 0.63 },
      { x: 1.0, y: 0.55 },
      { x: 1.15, y: 0.38 },
      { x: 1.3, y: 0.26 },
    ],
  };
