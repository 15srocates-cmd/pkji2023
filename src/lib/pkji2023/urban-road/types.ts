import type {
  CalculationStep,
  LosAssessment,
  PkjiPerformanceStatus,
  VerificationState,
} from "../types";

export type UrbanRoadType =
  | "2/2-TT"
  | "4/2-T"
  | "6/2-T"
  | "8/2-T"
  | "1/1"
  | "2/1"
  | "3/1"
  | "4/1";

export type RoadSideType = "bahu" | "kereb";

export type SideFrictionClass = "SR" | "R" | "S" | "T" | "ST";

export type CitySizeClass =
  | "lt_0_1"
  | "0_1_to_0_5"
  | "0_5_to_1_0"
  | "1_0_to_3_0"
  | "gt_3_0";

export type DirectionalSplit =
  | "50-50"
  | "55-45"
  | "60-40"
  | "65-35"
  | "70-30";

export type VolumeInputMode = "per_arah" | "total_ruas";

export interface UrbanTrafficVolume {
  /** Mobil Penumpang (kend/jam) */
  mp: number;
  /** Kendaraan Sedang / Berat perkotaan (kend/jam) */
  ks: number;
  /** Sepeda Motor (kend/jam) */
  sm: number;
}

export interface UrbanRoadInput {
  /** Nama ruas / segmen jalan untuk identifikasi laporan & riwayat */
  segmentName: string;
  /** Panjang segmen jalan (km) */
  segmentLengthKm: number;
  /** Tipe jalan perkotaan */
  roadType: UrbanRoadType;
  /**
   * Lebar jalur/lajur lalu lintas efektif (meter):
   * - Untuk 2/2-TT: lebar jalur total 2 arah (mis. 7.0 m)
   * - Untuk terbagi (4/2-T, 6/2-T, 8/2-T) & satu arah: lebar per lajur (mis. 3.5 m)
   */
  laneOrCarriagewayWidthM: number;
  /** Tipe sisi jalan: bahu jalan atau kereb (dengan jarak ke penghalang) */
  sideType: RoadSideType;
  /** Lebar bahu efektif Lbe (m) jika bahu, atau jarak kereb-penghalang Lkp (m) jika kereb */
  shoulderOrCurbWidthM: number;
  /** Mode input volume lalu lintas: per arah (Arah 1 & Arah 2) atau satu ruas (total) */
  volumeMode: VolumeInputMode;
  /** Pemisah arah manual (hanya dipakai saat volumeMode = "total_ruas") */
  directionalSplit: DirectionalSplit;
  /** Label kustom arah 1 dan arah 2 */
  direction1Label: string;
  direction2Label: string;
  /** Volume Arah 1 (dipakai saat volumeMode = "per_arah" atau jalan satu arah) */
  direction1Volume: UrbanTrafficVolume;
  /** Volume Arah 2 (dipakai saat volumeMode = "per_arah" pada jalan 2 arah) */
  direction2Volume: UrbanTrafficVolume;
  /** Kelas ukuran kota (jumlah penduduk dalam juta jiwa) */
  citySize: CitySizeClass;
  /** Kelas hambatan samping (dipilih manual pada MVP) */
  sideFriction: SideFrictionClass;
  /** Volume total 1 ruas (dipakai saat volumeMode = "total_ruas" & kompatibilitas riwayat lama) */
  volumeMP: number;
  volumeKS: number;
  volumeSM: number;
}

export interface UrbanRoadGeometryMeta {
  roadType: UrbanRoadType;
  label: string;
  isDivided: boolean;
  isOneWay: boolean;
  /** Jumlah lajur yang dianalisis dalam 1 unit perhitungan kapasitas */
  analyzedLanes: number;
  /** Total lajur fisik di potongan melintang untuk visualisasi SVG */
  totalPhysicalLanes: number;
  /** Lebar per lajur untuk visualisasi SVG (m) */
  laneWidthM: number;
  /** Lebar jalur total yang dianalisis (m) */
  analyzedCarriagewayWidthM: number;
  analysisScopeLabel: string;
}

export interface UrbanTrafficBreakdown {
  volumeMP: number;
  volumeKS: number;
  volumeSM: number;
  totalVehiclesPerHour: number;
  compositionPct: {
    mp: number;
    ks: number;
    sm: number;
  };
  empMP: number;
  empKS: number;
  empSM: number;
  flowMP_smp: number;
  flowKS_smp: number;
  flowSM_smp: number;
  totalFlowSmp: number;
}

export interface UrbanDirectionAnalysis {
  id: "arah_1" | "arah_2" | "ruas";
  label: string;
  traffic: UrbanTrafficBreakdown;
  capacity: {
    c0PerUnit: number;
    c0Total: number;
    fcLJ: number;
    fcPA: number;
    fcHS: number;
    fcUK: number;
    valueSmpPerHour: number;
  };
  freeFlowSpeed: {
    vBD: number;
    vBL: number;
    fvBHS: number;
    fvBUK: number;
    valueKmPerHour: number;
  };
  performance: {
    degreeOfSaturation: number;
    travelSpeedKmPerHour: number;
    travelTimeHours: number;
    travelTimeMinutes: number;
    pkjiStatus: PkjiPerformanceStatus;
    los: LosAssessment;
  };
  steps: CalculationStep[];
}

export interface DirectionalSplitSummary {
  source: "volume_otomatis" | "manual_input" | "satu_arah";
  direction1Pct: number;
  direction2Pct: number;
  dominantPct: number;
  splitLabel: string;
}

export interface UrbanRoadResult {
  verificationState: VerificationState;
  effectiveVolumeMode: VolumeInputMode;
  geometry: UrbanRoadGeometryMeta;
  directionalSplitInfo: DirectionalSplitSummary;
  /** Ringkasan arus total ruas (atau 1 arah jika jalan satu arah) */
  traffic: UrbanTrafficBreakdown;
  /** Kapasitas utama (total 2 arah untuk TT, total 2 arah gabungan untuk Terbagi, 1 arah untuk Satu Arah) */
  capacity: {
    c0PerUnit: number;
    c0Total: number;
    fcLJ: number;
    fcPA: number;
    fcHS: number;
    fcUK: number;
    valueSmpPerHour: number;
  };
  freeFlowSpeed: {
    vBD: number;
    vBL: number;
    fvBHS: number;
    fvBUK: number;
    valueKmPerHour: number;
  };
  performance: {
    degreeOfSaturation: number;
    travelSpeedKmPerHour: number;
    travelTimeHours: number;
    travelTimeMinutes: number;
    pkjiStatus: PkjiPerformanceStatus;
    los: LosAssessment;
  };
  /** Analisis masing-masing arah (Arah 1 & Arah 2 untuk jalan 2 arah; Arah 1 saja untuk satu arah) */
  directions: UrbanDirectionAnalysis[];
  /** Label arah dengan DJ tertinggi pada jalan terbagi (atau Ruas pada TT/1-arah) */
  criticalDirectionLabel: string;
  criticalDegreeOfSaturation: number;
  warnings: string[];
  steps: CalculationStep[];
}
