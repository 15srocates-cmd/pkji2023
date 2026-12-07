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
  /** Pemisah arah (hanya berpengaruh untuk jalan tak terbagi 2/2-TT) */
  directionalSplit: DirectionalSplit;
  /** Kelas ukuran kota (jumlah penduduk dalam juta jiwa) */
  citySize: CitySizeClass;
  /** Kelas hambatan samping (dipilih manual pada MVP) */
  sideFriction: SideFrictionClass;
  /** Volume Mobil Penumpang (kend/jam) */
  volumeMP: number;
  /** Volume Kendaraan Sedang / Berat perkotaan sesuai klasifikasi PKJI 2023 (kend/jam) */
  volumeKS: number;
  /** Volume Sepeda Motor (kend/jam) */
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

export interface UrbanRoadResult {
  verificationState: VerificationState;
  geometry: UrbanRoadGeometryMeta;
  traffic: {
    totalVehiclesPerHour: number;
    empMP: number;
    empKS: number;
    empSM: number;
    flowMP_smp: number;
    flowKS_smp: number;
    flowSM_smp: number;
    totalFlowSmp: number;
  };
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
  warnings: string[];
  steps: CalculationStep[];
}
