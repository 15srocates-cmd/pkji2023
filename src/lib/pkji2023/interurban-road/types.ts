import type {
  CalculationStep,
  LosAssessment,
  PkjiPerformanceStatus,
  VerificationState,
} from "../types";
import type {
  CitySizeClass,
  DirectionalSplit,
  DirectionalSplitSummary,
  SideFrictionClass,
  VolumeInputMode,
} from "../urban-road/types";

export type InterurbanRoadType = "2/2-TT" | "4/2-TT" | "4/2-T" | "6/2-T";

export type AlignmentTerrain = "datar" | "bukit" | "gunung";

export type RoadFunctionClass = "arteri" | "kolektor" | "lokal";

export interface InterurbanTrafficVolume {
  mp: number;
  ks: number;
  bb: number;
  tb: number;
  sm: number;
}

export interface InterurbanRoadInput {
  segmentName: string;
  segmentLengthKm: number;
  roadType: InterurbanRoadType;
  terrain: AlignmentTerrain;
  roadFunction: RoadFunctionClass;
  /**
   * Lebar jalur/lajur lalu lintas efektif (m):
   * - 2/2-TT: lebar jalur total 2 arah (mis. 7,0 m)
   * - 4/2-TT, 4/2-T, 6/2-T: lebar per lajur efektif (mis. 3,5 m)
   */
  laneOrCarriagewayWidthM: number;
  /** Lebar bahu efektif Lbe (m) */
  shoulderWidthM: number;
  /** Mode input volume lalu lintas: per arah atau total satu ruas */
  volumeMode: VolumeInputMode;
  /** Pemisah arah manual (khusus saat volumeMode = "total_ruas") */
  directionalSplit: DirectionalSplit;
  direction1Label: string;
  direction2Label: string;
  direction1Volume: InterurbanTrafficVolume;
  direction2Volume: InterurbanTrafficVolume;
  /** Kelas hambatan samping (SR/R/S/T/ST) */
  sideFriction: SideFrictionClass;
  /** Volume total 1 ruas (dipakai saat volumeMode = "total_ruas" & kompatibilitas riwayat lama) */
  volumeMP: number;
  volumeKS: number;
  volumeBB: number;
  volumeTB: number;
  volumeSM: number;
}

export interface InterurbanRoadGeometryMeta {
  roadType: InterurbanRoadType;
  label: string;
  isDivided: boolean;
  analyzedLanes: number;
  totalPhysicalLanes: number;
  laneWidthM: number;
  analyzedCarriagewayWidthM: number;
  analysisScopeLabel: string;
}

export interface InterurbanTrafficBreakdown {
  volumeMP: number;
  volumeKS: number;
  volumeBB: number;
  volumeTB: number;
  volumeSM: number;
  totalVehiclesPerHour: number;
  compositionPct: {
    mp: number;
    ks: number;
    bb: number;
    tb: number;
    sm: number;
  };
  empMP: number;
  empKS: number;
  empBB: number;
  empTB: number;
  empSM: number;
  flowMP_smp: number;
  flowKS_smp: number;
  flowBB_smp: number;
  flowTB_smp: number;
  flowSM_smp: number;
  totalFlowSmp: number;
}

export interface InterurbanDirectionAnalysis {
  id: "arah_1" | "arah_2" | "ruas";
  label: string;
  traffic: InterurbanTrafficBreakdown;
  capacity: {
    c0PerUnit: number;
    c0Total: number;
    fcLJ: number;
    fcPA: number;
    fcHS: number;
    valueSmpPerHour: number;
  };
  freeFlowSpeed: {
    vBD: number;
    vBL: number;
    fvBHS: number;
    fvBFJ: number;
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

export interface InterurbanRoadResult {
  verificationState: VerificationState;
  effectiveVolumeMode: VolumeInputMode;
  geometry: InterurbanRoadGeometryMeta;
  directionalSplitInfo: DirectionalSplitSummary;
  traffic: InterurbanTrafficBreakdown;
  capacity: {
    c0PerUnit: number;
    c0Total: number;
    fcLJ: number;
    fcPA: number;
    fcHS: number;
    valueSmpPerHour: number;
  };
  freeFlowSpeed: {
    vBD: number;
    vBL: number;
    fvBHS: number;
    fvBFJ: number;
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
  directions: InterurbanDirectionAnalysis[];
  criticalDirectionLabel: string;
  criticalDegreeOfSaturation: number;
  warnings: string[];
  steps: CalculationStep[];
}

export type { CitySizeClass };
