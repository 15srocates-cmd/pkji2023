import type {
  CalculationStep,
  LosAssessment,
  PkjiPerformanceStatus,
  VerificationState,
} from "../types";
import type { CitySizeClass } from "../urban-road/types";

export type IntersectionTypeCode =
  | "322"
  | "324"
  | "342"
  | "344"
  | "422"
  | "424"
  | "444";

export type MajorMedianType = "tanpa_median" | "median_sempit" | "median_lebar";

export type RoadEnvironmentType =
  | "komersial"
  | "permukiman"
  | "akses_terbatas";

export type IntersectionSideFriction = "tinggi" | "sedang" | "rendah";

export interface UnsignalizedIntersectionInput {
  intersectionName: string;
  intersectionType: IntersectionTypeCode;
  /** Lebar pendekat rata-rata Jalan Mayor per lengan (m) */
  majorApproachWidthM: number;
  /** Lebar pendekat rata-rata Jalan Minor per lengan (m) */
  minorApproachWidthM: number;
  /** Kondisi median pada jalan mayor */
  majorMedian: MajorMedianType;
  /** Ukuran kota (jumlah penduduk) */
  citySize: CitySizeClass;
  /** Tipe lingkungan jalan di sekitar simpang */
  roadEnvironment: RoadEnvironmentType;
  /** Kelas hambatan samping simpang (Tinggi / Sedang / Rendah) */
  sideFriction: IntersectionSideFriction;
  /** Arus Jalan Mayor total (kend/jam) */
  majorVolumeMP: number;
  majorVolumeKS: number;
  majorVolumeSM: number;
  /** Persentase gerakan membelok pada Jalan Mayor (%) */
  majorLeftTurnPct: number;
  majorRightTurnPct: number;
  /** Arus Jalan Minor total (kend/jam) */
  minorVolumeMP: number;
  minorVolumeKS: number;
  minorVolumeSM: number;
  /** Persentase gerakan membelok pada Jalan Minor (%) — untuk simpang-3, lurus = 0% */
  minorLeftTurnPct: number;
  minorRightTurnPct: number;
  /** Total volume Kendaraan Tak Bermotor (KTB) masuk simpang (kend/jam) */
  volumeKTB: number;
}

export interface UnsignalizedGeometryMeta {
  code: IntersectionTypeCode;
  label: string;
  arms: 3 | 4;
  minorLanes: 2 | 4;
  majorLanes: 2 | 4;
  averageApproachWidthM: number;
}

export interface UnsignalizedIntersectionResult {
  verificationState: VerificationState;
  geometry: UnsignalizedGeometryMeta;
  traffic: {
    empMP: number;
    empKS: number;
    empSM: number;
    majorVehicles: number;
    minorVehicles: number;
    totalMotorizedVehicles: number;
    majorFlowSmp: number;
    minorFlowSmp: number;
    totalFlowSmp: number;
    leftTurnFlowSmp: number;
    rightTurnFlowSmp: number;
    ratioLeftTurn: number;
    ratioRightTurn: number;
    ratioTurningTotal: number;
    ratioMinorFlow: number;
    ratioKtb: number;
  };
  capacity: {
    c0: number;
    fLP: number;
    fM: number;
    fUK: number;
    fHS: number;
    fBKi: number;
    fBKa: number;
    fRmi: number;
    valueSmpPerHour: number;
  };
  performance: {
    degreeOfSaturation: number;
    trafficDelaySecPerSmp: number;
    majorTrafficDelaySecPerSmp: number;
    minorTrafficDelaySecPerSmp: number;
    geometricDelaySecPerSmp: number;
    totalDelaySecPerSmp: number;
    queueProbabilityLowerPct: number;
    queueProbabilityUpperPct: number;
    pkjiStatus: PkjiPerformanceStatus;
    los: LosAssessment;
  };
  warnings: string[];
  steps: CalculationStep[];
}
