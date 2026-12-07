import type { CalculationStep } from "../types";
import {
  formatIdInteger,
  formatIdNumber,
  interpolateLinear,
  roundTo,
} from "../utils";
import { evaluateUrbanLos } from "./los";
import {
  BASE_CAPACITY_C0,
  DIRECTIONAL_SPLIT_NUMERIC,
  FCHS_TABLE,
  FCLJ_DIVIDED_PER_LANE_POINTS,
  FCLJ_UNDIVIDED_POINTS,
  FCPA_UNDIVIDED_POINTS,
  FCUK_TABLE,
  FVBHS_TABLE,
  FVBUK_TABLE,
  lookupUrbanEmp,
  URBAN_ROAD_TYPE_OPTIONS,
  URBAN_TABLES_VERIFICATION_STATE,
  VBD_MP_TABLE,
  VBL_DIVIDED_PER_LANE_POINTS,
  VBL_UNDIVIDED_POINTS,
  VT_RATIO_BY_DJ,
} from "./tables";
import type {
  DirectionalSplitSummary,
  UrbanDirectionAnalysis,
  UrbanRoadGeometryMeta,
  UrbanRoadInput,
  UrbanRoadResult,
  UrbanTrafficBreakdown,
  UrbanTrafficVolume,
  VolumeInputMode,
} from "./types";

const PKJI_DJ_THRESHOLD = 0.85;

export const DEFAULT_URBAN_ROAD_INPUT: UrbanRoadInput = {
  segmentName: "Jl. Contoh Perkotaan — Segmen 1",
  segmentLengthKm: 1.0,
  roadType: "2/2-TT",
  laneOrCarriagewayWidthM: 7.0,
  sideType: "bahu",
  shoulderOrCurbWidthM: 1.5,
  volumeMode: "per_arah",
  directionalSplit: "55-45",
  direction1Label: "Arah 1 (Utara → Selatan)",
  direction2Label: "Arah 2 (Selatan → Utara)",
  direction1Volume: { mp: 480, ks: 70, sm: 540 },
  direction2Volume: { mp: 370, ks: 50, sm: 410 },
  citySize: "1_0_to_3_0",
  sideFriction: "S",
  volumeMP: 850,
  volumeKS: 120,
  volumeSM: 950,
};

/**
 * Normalisasi input agar kompatibel dengan riwayat JSON versi lama
 * yang belum memiliki field volumeMode / direction1Volume / direction2Volume.
 */
export function normalizeUrbanRoadInput(
  raw: Partial<UrbanRoadInput>
): UrbanRoadInput {
  const merged: UrbanRoadInput = {
    ...DEFAULT_URBAN_ROAD_INPUT,
    ...raw,
  };

  if (!raw.volumeMode) {
    const mp = Math.max(0, raw.volumeMP ?? DEFAULT_URBAN_ROAD_INPUT.volumeMP);
    const ks = Math.max(0, raw.volumeKS ?? DEFAULT_URBAN_ROAD_INPUT.volumeKS);
    const sm = Math.max(0, raw.volumeSM ?? DEFAULT_URBAN_ROAD_INPUT.volumeSM);
    return {
      ...merged,
      volumeMode: "total_ruas",
      direction1Volume: {
        mp: Math.round(mp / 2),
        ks: Math.round(ks / 2),
        sm: Math.round(sm / 2),
      },
      direction2Volume: {
        mp: mp - Math.round(mp / 2),
        ks: ks - Math.round(ks / 2),
        sm: sm - Math.round(sm / 2),
      },
    };
  }

  return merged;
}

export function getUrbanRoadGeometryMeta(
  input: Pick<UrbanRoadInput, "roadType" | "laneOrCarriagewayWidthM">
): UrbanRoadGeometryMeta {
  const option =
    URBAN_ROAD_TYPE_OPTIONS.find((item) => item.value === input.roadType) ??
    URBAN_ROAD_TYPE_OPTIONS[0];

  const isUndivided = input.roadType === "2/2-TT";
  const laneWidthM = isUndivided
    ? input.laneOrCarriagewayWidthM / 2
    : input.laneOrCarriagewayWidthM;
  const analyzedCarriagewayWidthM = isUndivided
    ? input.laneOrCarriagewayWidthM
    : input.laneOrCarriagewayWidthM * option.analyzedLanes;

  const analysisScopeLabel = isUndivided
    ? "Total 2 arah (tak terbagi)"
    : option.isOneWay
      ? `Total 1 arah (${option.analyzedLanes} lajur)`
      : `Per arah (${option.analyzedLanes} lajur/arah) & rekap 1 ruas`;

  return {
    roadType: input.roadType,
    label: option.label,
    isDivided: option.isDivided,
    isOneWay: option.isOneWay,
    analyzedLanes: option.analyzedLanes,
    totalPhysicalLanes: option.totalPhysicalLanes,
    laneWidthM,
    analyzedCarriagewayWidthM,
    analysisScopeLabel,
  };
}

function sanitizeVolume(vol: UrbanTrafficVolume): UrbanTrafficVolume {
  return {
    mp: Math.max(0, vol.mp),
    ks: Math.max(0, vol.ks),
    sm: Math.max(0, vol.sm),
  };
}

function buildTrafficBreakdown(params: {
  volume: UrbanTrafficVolume;
  roadType: UrbanRoadInput["roadType"];
  carriagewayWidthM: number;
  overrideEmp?: { empMP: number; empKS: number; empSM: number; tableRef: string };
}): { breakdown: UrbanTrafficBreakdown; tableRef: string } {
  const v = sanitizeVolume(params.volume);
  const totalVehiclesPerHour = v.mp + v.ks + v.sm;

  const emp =
    params.overrideEmp ??
    lookupUrbanEmp({
      roadType: params.roadType,
      totalVehiclesPerHour,
      carriagewayWidthM: params.carriagewayWidthM,
    });

  const flowMP_smp = v.mp * emp.empMP;
  const flowKS_smp = v.ks * emp.empKS;
  const flowSM_smp = v.sm * emp.empSM;
  const totalFlowSmp = flowMP_smp + flowKS_smp + flowSM_smp;

  const mpPct =
    totalVehiclesPerHour > 0 ? (v.mp / totalVehiclesPerHour) * 100 : 0;
  const ksPct =
    totalVehiclesPerHour > 0 ? (v.ks / totalVehiclesPerHour) * 100 : 0;
  const smPct =
    totalVehiclesPerHour > 0 ? (v.sm / totalVehiclesPerHour) * 100 : 0;

  return {
    tableRef: emp.tableRef,
    breakdown: {
      volumeMP: roundTo(v.mp, 1),
      volumeKS: roundTo(v.ks, 1),
      volumeSM: roundTo(v.sm, 1),
      totalVehiclesPerHour: roundTo(totalVehiclesPerHour, 1),
      compositionPct: {
        mp: roundTo(mpPct, 1),
        ks: roundTo(ksPct, 1),
        sm: roundTo(smPct, 1),
      },
      empMP: emp.empMP,
      empKS: emp.empKS,
      empSM: emp.empSM,
      flowMP_smp: roundTo(flowMP_smp, 2),
      flowKS_smp: roundTo(flowKS_smp, 2),
      flowSM_smp: roundTo(flowSM_smp, 2),
      totalFlowSmp: roundTo(totalFlowSmp, 2),
    },
  };
}

function buildPkjiStatus(dj: number) {
  const meetsPkjiThreshold = dj <= PKJI_DJ_THRESHOLD;
  return meetsPkjiThreshold
    ? {
        meetsPkjiThreshold: true,
        thresholdDj: PKJI_DJ_THRESHOLD,
        label: "Memenuhi Batas Ideal PKJI (DJ ≤ 0,85)",
        recommendation:
          "Kinerja ruas masih dalam batas operasional yang disarankan PKJI 2023.",
      }
    : {
        meetsPkjiThreshold: false,
        thresholdDj: PKJI_DJ_THRESHOLD,
        label: "Melebihi Batas Ideal PKJI (DJ > 0,85)",
        recommendation:
          "Pertimbangkan manajemen lalu lintas, penertiban hambatan samping, rekayasa arus satu arah, atau peningkatan kapasitas geometrik.",
      };
}

function analyzeSingleUrbanUnit(params: {
  id: UrbanDirectionAnalysis["id"];
  label: string;
  traffic: UrbanTrafficBreakdown;
  empTableRef: string;
  isUndivided: boolean;
  analyzedLanes: number;
  segmentLengthKm: number;
  c0PerUnit: number;
  c0Total: number;
  fcLJ: number;
  fcPA: number;
  fcHS: number;
  fcUK: number;
  vBD: number;
  vBL: number;
  fvBHS: number;
  fvBUK: number;
  splitLabel: string;
}): UrbanDirectionAnalysis {
  const {
    id,
    label,
    traffic,
    empTableRef,
    isUndivided,
    analyzedLanes,
    segmentLengthKm,
    c0PerUnit,
    c0Total,
    fcLJ,
    fcPA,
    fcHS,
    fcUK,
    vBD,
    vBL,
    fvBHS,
    fvBUK,
    splitLabel,
  } = params;

  const tableGroup: "undivided" | "divided" = isUndivided
    ? "undivided"
    : "divided";

  const capacityValue = c0Total * fcLJ * fcPA * fcHS * fcUK;
  const degreeOfSaturation =
    capacityValue > 0 ? traffic.totalFlowSmp / capacityValue : 0;

  const freeFlowSpeedValue = Math.max(10, (vBD + vBL) * fvBHS * fvBUK);
  const vtRatioLookup = interpolateLinear(
    degreeOfSaturation,
    VT_RATIO_BY_DJ[tableGroup]
  );
  const travelSpeedKmPerHour = Math.max(
    5,
    freeFlowSpeedValue * vtRatioLookup.value
  );
  const travelTimeHours = segmentLengthKm / travelSpeedKmPerHour;
  const travelTimeMinutes = travelTimeHours * 60;

  const pkjiStatus = buildPkjiStatus(degreeOfSaturation);
  const los = evaluateUrbanLos(degreeOfSaturation);

  const steps: CalculationStep[] = [
    {
      id: `${id}-traffic-flow`,
      order: 1,
      title: `Konversi Arus Lalu Lintas ke SMP/jam (${label})`,
      symbol: "q",
      formula: "q = (Q_MP × EMP_MP) + (Q_KS × EMP_KS) + (Q_SM × EMP_SM)",
      substitution: `(${formatIdInteger(traffic.volumeMP)} × ${formatIdNumber(traffic.empMP, 2)}) + (${formatIdInteger(traffic.volumeKS)} × ${formatIdNumber(traffic.empKS, 2)}) + (${formatIdInteger(traffic.volumeSM)} × ${formatIdNumber(traffic.empSM, 2)})`,
      result: formatIdNumber(traffic.totalFlowSmp, 1),
      unit: "SMP/jam",
      tableRef: empTableRef,
      notes: `Total = ${formatIdInteger(traffic.totalVehiclesPerHour)} kend/jam (MP ${formatIdNumber(traffic.compositionPct.mp, 1)}%, KS ${formatIdNumber(traffic.compositionPct.ks, 1)}%, SM ${formatIdNumber(traffic.compositionPct.sm, 1)}%).`,
    },
    {
      id: `${id}-base-capacity`,
      order: 2,
      title: "Penentuan Kapasitas Dasar",
      symbol: "C₀",
      formula: isUndivided
        ? "C₀ = Kapasitas dasar 2/2-TT (total 2 arah)"
        : "C₀ = Kapasitas dasar per lajur × Jumlah lajur analisis",
      substitution: isUndivided
        ? `${formatIdInteger(c0PerUnit)}`
        : `${formatIdInteger(c0PerUnit)} × ${analyzedLanes} lajur`,
      result: formatIdInteger(c0Total),
      unit: "SMP/jam",
      tableRef: "Tabel Kapasitas Dasar Jalan Perkotaan (PKJI 2023 — Draft)",
    },
    {
      id: `${id}-capacity`,
      order: 3,
      title: `Perhitungan Kapasitas (${label})`,
      symbol: "C",
      formula: "C = C₀ × FC_LJ × FC_PA × FC_HS × FC_UK",
      substitution: `${formatIdInteger(c0Total)} × ${formatIdNumber(fcLJ, 3)} × ${formatIdNumber(fcPA, 3)} × ${formatIdNumber(fcHS, 3)} × ${formatIdNumber(fcUK, 3)}`,
      result: formatIdNumber(capacityValue, 1),
      unit: "SMP/jam",
      tableRef: "Tabel FCLJ, FCPA, FCHS, FCUK Jalan Perkotaan (PKJI 2023 — Draft)",
      notes: isUndivided
        ? `Pemisah arah ${splitLabel} → FCPA = ${formatIdNumber(fcPA, 3)}.`
        : "Untuk jalan terbagi atau satu arah, FCPA = 1,00.",
    },
    {
      id: `${id}-dj`,
      order: 4,
      title: "Perhitungan Derajat Kejenuhan",
      symbol: "D_J",
      formula: "D_J = q / C",
      substitution: `${formatIdNumber(traffic.totalFlowSmp, 1)} / ${formatIdNumber(capacityValue, 1)}`,
      result: formatIdNumber(degreeOfSaturation, 2),
      unit: "(rasio)",
      notes: pkjiStatus.label,
    },
    {
      id: `${id}-vb`,
      order: 5,
      title: "Perhitungan Kecepatan Arus Bebas MP",
      symbol: "V_B",
      formula: "V_B = (V_BD + V_BL) × FV_BHS × FV_BUK",
      substitution: `(${formatIdNumber(vBD, 1)} + (${formatIdNumber(vBL, 2)})) × ${formatIdNumber(fvBHS, 3)} × ${formatIdNumber(fvBUK, 3)}`,
      result: formatIdNumber(freeFlowSpeedValue, 1),
      unit: "km/jam",
      tableRef: "Tabel VBD, VBL, FVBHS, FVBUK Jalan Perkotaan (PKJI 2023 — Draft)",
    },
    {
      id: `${id}-vt`,
      order: 6,
      title: "Estimasi Kecepatan Tempuh & Waktu Tempuh",
      symbol: "V_T & w_T",
      formula: "V_T = f(V_B, D_J);  w_T = (P / V_T) × 60",
      substitution: `V_T = ${formatIdNumber(freeFlowSpeedValue, 1)} × ${formatIdNumber(vtRatioLookup.value, 3)};  w_T = (${formatIdNumber(segmentLengthKm, 2)} / ${formatIdNumber(travelSpeedKmPerHour, 1)}) × 60`,
      result: `${formatIdNumber(travelSpeedKmPerHour, 1)} km/jam (${formatIdNumber(travelTimeMinutes, 2)} mnt)`,
      unit: "",
      tableRef: "Kurva Hubungan VT terhadap DJ & VB (PKJI 2023 — Draft)",
    },
  ];

  return {
    id,
    label,
    traffic,
    capacity: {
      c0PerUnit,
      c0Total,
      fcLJ: roundTo(fcLJ, 4),
      fcPA: roundTo(fcPA, 4),
      fcHS: roundTo(fcHS, 4),
      fcUK: roundTo(fcUK, 4),
      valueSmpPerHour: roundTo(capacityValue, 2),
    },
    freeFlowSpeed: {
      vBD,
      vBL: roundTo(vBL, 2),
      fvBHS: roundTo(fvBHS, 4),
      fvBUK: roundTo(fvBUK, 4),
      valueKmPerHour: roundTo(freeFlowSpeedValue, 2),
    },
    performance: {
      degreeOfSaturation: roundTo(degreeOfSaturation, 3),
      travelSpeedKmPerHour: roundTo(travelSpeedKmPerHour, 2),
      travelTimeHours: roundTo(travelTimeHours, 4),
      travelTimeMinutes: roundTo(travelTimeMinutes, 2),
      pkjiStatus,
      los,
    },
    steps,
  };
}

export function calculateUrbanRoad(rawInput: UrbanRoadInput): UrbanRoadResult {
  const input = normalizeUrbanRoadInput(rawInput);
  const warnings: string[] = [];
  const geometry = getUrbanRoadGeometryMeta(input);
  const isUndivided = input.roadType === "2/2-TT";
  const tableGroup: "undivided" | "divided" = isUndivided
    ? "undivided"
    : "divided";

  const segmentLengthKm = Math.max(0.01, input.segmentLengthKm);
  const widthM = Math.max(1.0, input.laneOrCarriagewayWidthM);
  const sideWidthM = Math.max(0, input.shoulderOrCurbWidthM);

  const effectiveVolumeMode: VolumeInputMode = geometry.isOneWay
    ? "total_ruas"
    : input.volumeMode;

  const dir1Label = input.direction1Label.trim() || "Arah 1";
  const dir2Label = input.direction2Label.trim() || "Arah 2";

  // Tentukan volume Arah 1, Arah 2, dan Pemisah Arah (PA)
  let dir1Vol: UrbanTrafficVolume;
  let dir2Vol: UrbanTrafficVolume;
  let directionalSplitInfo: DirectionalSplitSummary;

  if (geometry.isOneWay) {
    const baseVol =
      input.volumeMode === "per_arah"
        ? sanitizeVolume(input.direction1Volume)
        : sanitizeVolume({
            mp: input.volumeMP,
            ks: input.volumeKS,
            sm: input.volumeSM,
          });
    dir1Vol = baseVol;
    dir2Vol = { mp: 0, ks: 0, sm: 0 };
    directionalSplitInfo = {
      source: "satu_arah",
      direction1Pct: 100,
      direction2Pct: 0,
      dominantPct: 100,
      splitLabel: "100% – 0% (Satu Arah)",
    };
  } else if (effectiveVolumeMode === "per_arah") {
    dir1Vol = sanitizeVolume(input.direction1Volume);
    dir2Vol = sanitizeVolume(input.direction2Volume);
    const q1Veh = dir1Vol.mp + dir1Vol.ks + dir1Vol.sm;
    const q2Veh = dir2Vol.mp + dir2Vol.ks + dir2Vol.sm;
    const totalVeh = q1Veh + q2Veh;
    const dir1Pct = totalVeh > 0 ? (q1Veh / totalVeh) * 100 : 50;
    const dir2Pct = totalVeh > 0 ? 100 - dir1Pct : 50;
    const dominantPct = Math.max(dir1Pct, dir2Pct);

    directionalSplitInfo = {
      source: "volume_otomatis",
      direction1Pct: roundTo(dir1Pct, 1),
      direction2Pct: roundTo(dir2Pct, 1),
      dominantPct: roundTo(dominantPct, 1),
      splitLabel: `${formatIdNumber(dir1Pct, 1)}% – ${formatIdNumber(dir2Pct, 1)}%`,
    };
  } else {
    const totalVol = sanitizeVolume({
      mp: input.volumeMP,
      ks: input.volumeKS,
      sm: input.volumeSM,
    });
    const splitPct1 = DIRECTIONAL_SPLIT_NUMERIC[input.directionalSplit] ?? 50;
    const splitPct2 = 100 - splitPct1;
    dir1Vol = {
      mp: (totalVol.mp * splitPct1) / 100,
      ks: (totalVol.ks * splitPct1) / 100,
      sm: (totalVol.sm * splitPct1) / 100,
    };
    dir2Vol = {
      mp: (totalVol.mp * splitPct2) / 100,
      ks: (totalVol.ks * splitPct2) / 100,
      sm: (totalVol.sm * splitPct2) / 100,
    };
    directionalSplitInfo = {
      source: "manual_input",
      direction1Pct: splitPct1,
      direction2Pct: splitPct2,
      dominantPct: Math.max(splitPct1, splitPct2),
      splitLabel: `${splitPct1}% – ${splitPct2}%`,
    };
  }

  // Faktor koreksi geometrik & lingkungan bersama
  const c0PerUnit = isUndivided
    ? BASE_CAPACITY_C0.undividedTwoWayTotal
    : BASE_CAPACITY_C0.dividedOrOneWayPerLane;
  const c0PerAnalysisUnit = isUndivided
    ? c0PerUnit
    : c0PerUnit * geometry.analyzedLanes;

  const fcLJLookup = interpolateLinear(
    widthM,
    isUndivided ? FCLJ_UNDIVIDED_POINTS : FCLJ_DIVIDED_PER_LANE_POINTS
  );
  if (fcLJLookup.clamped) {
    warnings.push(
      `Lebar ${isUndivided ? "jalur total" : "per lajur"} (${formatIdNumber(widthM, 2)} m) berada di luar rentang tabel FCLJ; nilai batas tabel digunakan.`
    );
  }
  const fcLJ = fcLJLookup.value;

  let fcPA = 1.0;
  if (isUndivided) {
    const fcPALookup = interpolateLinear(
      directionalSplitInfo.dominantPct,
      FCPA_UNDIVIDED_POINTS
    );
    fcPA = fcPALookup.value;
    if (fcPALookup.clamped) {
      warnings.push(
        `Pemisah arah dominan (${formatIdNumber(directionalSplitInfo.dominantPct, 1)}%) melampaui rentang tabel FCPA (50–80%); nilai batas tabel digunakan.`
      );
    }
  }

  const fcHSLookup = interpolateLinear(
    sideWidthM,
    FCHS_TABLE[tableGroup][input.sideType][input.sideFriction]
  );
  if (fcHSLookup.clamped) {
    warnings.push(
      `Lebar ${input.sideType === "bahu" ? "bahu efektif" : "jarak kereb-penghalang"} (${formatIdNumber(sideWidthM, 2)} m) berada di luar rentang tabel FCHS (0,5–2,0 m); nilai batas tabel digunakan.`
    );
  }
  const fcHS = fcHSLookup.value;
  const fcUK = FCUK_TABLE[input.citySize];

  const vBD = VBD_MP_TABLE[input.roadType];
  const vBL = interpolateLinear(
    widthM,
    isUndivided ? VBL_UNDIVIDED_POINTS : VBL_DIVIDED_PER_LANE_POINTS
  ).value;
  const fvBHS = interpolateLinear(
    sideWidthM,
    FVBHS_TABLE[tableGroup][input.sideType][input.sideFriction]
  ).value;
  const fvBUK = FVBUK_TABLE[input.citySize];

  // =========================================================================
  // KASUS A: JALAN SATU ARAH (1/1, 2/1, 3/1, 4/1)
  // =========================================================================
  if (geometry.isOneWay) {
    const { breakdown, tableRef } = buildTrafficBreakdown({
      volume: dir1Vol,
      roadType: input.roadType,
      carriagewayWidthM: geometry.analyzedCarriagewayWidthM,
    });
    const oneWayAnalysis = analyzeSingleUrbanUnit({
      id: "arah_1",
      label: "Satu Arah",
      traffic: breakdown,
      empTableRef: tableRef,
      isUndivided: false,
      analyzedLanes: geometry.analyzedLanes,
      segmentLengthKm,
      c0PerUnit,
      c0Total: c0PerAnalysisUnit,
      fcLJ,
      fcPA: 1.0,
      fcHS,
      fcUK,
      vBD,
      vBL,
      fvBHS,
      fvBUK,
      splitLabel: directionalSplitInfo.splitLabel,
    });

    if (oneWayAnalysis.performance.degreeOfSaturation > 1.0) {
      warnings.push(
        `Derajat kejenuhan melebihi 1,00 (DJ = ${formatIdNumber(oneWayAnalysis.performance.degreeOfSaturation, 2)}). Arus lewat jenuh.`
      );
    }

    return {
      verificationState: URBAN_TABLES_VERIFICATION_STATE,
      effectiveVolumeMode,
      geometry,
      directionalSplitInfo,
      traffic: oneWayAnalysis.traffic,
      capacity: oneWayAnalysis.capacity,
      freeFlowSpeed: oneWayAnalysis.freeFlowSpeed,
      performance: oneWayAnalysis.performance,
      directions: [oneWayAnalysis],
      criticalDirectionLabel: oneWayAnalysis.label,
      criticalDegreeOfSaturation: oneWayAnalysis.performance.degreeOfSaturation,
      warnings,
      steps: oneWayAnalysis.steps,
    };
  }

  // =========================================================================
  // KASUS B: JALAN TAK TERBAGI (2/2-TT) — Analisis Utama Total 2 Arah + Rincian Arah
  // =========================================================================
  if (isUndivided) {
    const combinedVol: UrbanTrafficVolume = {
      mp: dir1Vol.mp + dir2Vol.mp,
      ks: dir1Vol.ks + dir2Vol.ks,
      sm: dir1Vol.sm + dir2Vol.sm,
    };

    const { breakdown: totalTraffic, tableRef } = buildTrafficBreakdown({
      volume: combinedVol,
      roadType: input.roadType,
      carriagewayWidthM: geometry.analyzedCarriagewayWidthM,
    });

    const sharedEmp = {
      empMP: totalTraffic.empMP,
      empKS: totalTraffic.empKS,
      empSM: totalTraffic.empSM,
      tableRef,
    };

    const totalUnit = analyzeSingleUrbanUnit({
      id: "ruas",
      label: "Total 2 Arah (Ruas)",
      traffic: totalTraffic,
      empTableRef: tableRef,
      isUndivided: true,
      analyzedLanes: geometry.analyzedLanes,
      segmentLengthKm,
      c0PerUnit,
      c0Total: c0PerAnalysisUnit,
      fcLJ,
      fcPA,
      fcHS,
      fcUK,
      vBD,
      vBL,
      fvBHS,
      fvBUK,
      splitLabel: directionalSplitInfo.splitLabel,
    });

    // Rincian informatif per arah memakai EMP ruas & porsi kapasitas 50% per arah
    const halfC0 = c0PerAnalysisUnit / 2;
    const dir1Traffic = buildTrafficBreakdown({
      volume: dir1Vol,
      roadType: input.roadType,
      carriagewayWidthM: geometry.analyzedCarriagewayWidthM,
      overrideEmp: sharedEmp,
    }).breakdown;
    const dir2Traffic = buildTrafficBreakdown({
      volume: dir2Vol,
      roadType: input.roadType,
      carriagewayWidthM: geometry.analyzedCarriagewayWidthM,
      overrideEmp: sharedEmp,
    }).breakdown;

    const dir1Unit = analyzeSingleUrbanUnit({
      id: "arah_1",
      label: dir1Label,
      traffic: dir1Traffic,
      empTableRef: tableRef,
      isUndivided: true,
      analyzedLanes: 1,
      segmentLengthKm,
      c0PerUnit: halfC0,
      c0Total: halfC0,
      fcLJ,
      fcPA,
      fcHS,
      fcUK,
      vBD,
      vBL,
      fvBHS,
      fvBUK,
      splitLabel: directionalSplitInfo.splitLabel,
    });

    const dir2Unit = analyzeSingleUrbanUnit({
      id: "arah_2",
      label: dir2Label,
      traffic: dir2Traffic,
      empTableRef: tableRef,
      isUndivided: true,
      analyzedLanes: 1,
      segmentLengthKm,
      c0PerUnit: halfC0,
      c0Total: halfC0,
      fcLJ,
      fcPA,
      fcHS,
      fcUK,
      vBD,
      vBL,
      fvBHS,
      fvBUK,
      splitLabel: directionalSplitInfo.splitLabel,
    });

    if (totalUnit.performance.degreeOfSaturation > 1.0) {
      warnings.push(
        `Derajat kejenuhan total 2 arah melebihi 1,00 (DJ = ${formatIdNumber(totalUnit.performance.degreeOfSaturation, 2)}). Arus lewat jenuh.`
      );
    }

    return {
      verificationState: URBAN_TABLES_VERIFICATION_STATE,
      effectiveVolumeMode,
      geometry,
      directionalSplitInfo,
      traffic: totalUnit.traffic,
      capacity: totalUnit.capacity,
      freeFlowSpeed: totalUnit.freeFlowSpeed,
      performance: totalUnit.performance,
      directions: [dir1Unit, dir2Unit],
      criticalDirectionLabel: "Total 2 Arah (2/2-TT)",
      criticalDegreeOfSaturation: totalUnit.performance.degreeOfSaturation,
      warnings,
      steps: totalUnit.steps,
    };
  }

  // =========================================================================
  // KASUS C: JALAN TERBAGI (4/2-T, 6/2-T, 8/2-T) — Analisis Per Arah (EMP independen) + Rekap 1 Ruas
  // =========================================================================
  const dir1Built = buildTrafficBreakdown({
    volume: dir1Vol,
    roadType: input.roadType,
    carriagewayWidthM: geometry.analyzedCarriagewayWidthM,
  });
  const dir2Built = buildTrafficBreakdown({
    volume: dir2Vol,
    roadType: input.roadType,
    carriagewayWidthM: geometry.analyzedCarriagewayWidthM,
  });

  const dir1Unit = analyzeSingleUrbanUnit({
    id: "arah_1",
    label: dir1Label,
    traffic: dir1Built.breakdown,
    empTableRef: dir1Built.tableRef,
    isUndivided: false,
    analyzedLanes: geometry.analyzedLanes,
    segmentLengthKm,
    c0PerUnit,
    c0Total: c0PerAnalysisUnit,
    fcLJ,
    fcPA: 1.0,
    fcHS,
    fcUK,
    vBD,
    vBL,
    fvBHS,
    fvBUK,
    splitLabel: directionalSplitInfo.splitLabel,
  });

  const dir2Unit = analyzeSingleUrbanUnit({
    id: "arah_2",
    label: dir2Label,
    traffic: dir2Built.breakdown,
    empTableRef: dir2Built.tableRef,
    isUndivided: false,
    analyzedLanes: geometry.analyzedLanes,
    segmentLengthKm,
    c0PerUnit,
    c0Total: c0PerAnalysisUnit,
    fcLJ,
    fcPA: 1.0,
    fcHS,
    fcUK,
    vBD,
    vBL,
    fvBHS,
    fvBUK,
    splitLabel: directionalSplitInfo.splitLabel,
  });

  // Rekapitulasi gabungan 1 ruas (2 arah)
  const totalMP = dir1Built.breakdown.volumeMP + dir2Built.breakdown.volumeMP;
  const totalKS = dir1Built.breakdown.volumeKS + dir2Built.breakdown.volumeKS;
  const totalSM = dir1Built.breakdown.volumeSM + dir2Built.breakdown.volumeSM;
  const totalVeh = totalMP + totalKS + totalSM;

  const totalFlowMP =
    dir1Built.breakdown.flowMP_smp + dir2Built.breakdown.flowMP_smp;
  const totalFlowKS =
    dir1Built.breakdown.flowKS_smp + dir2Built.breakdown.flowKS_smp;
  const totalFlowSM =
    dir1Built.breakdown.flowSM_smp + dir2Built.breakdown.flowSM_smp;
  const totalFlowSmp = totalFlowMP + totalFlowKS + totalFlowSM;

  const combinedCapacitySmp =
    dir1Unit.capacity.valueSmpPerHour + dir2Unit.capacity.valueSmpPerHour;
  const combinedDj =
    combinedCapacitySmp > 0 ? totalFlowSmp / combinedCapacitySmp : 0;

  const weightedVt =
    totalFlowSmp > 0
      ? (dir1Unit.performance.travelSpeedKmPerHour *
          dir1Built.breakdown.totalFlowSmp +
          dir2Unit.performance.travelSpeedKmPerHour *
            dir2Built.breakdown.totalFlowSmp) /
        totalFlowSmp
      : dir1Unit.performance.travelSpeedKmPerHour;
  const combinedTravelTimeHours = segmentLengthKm / Math.max(5, weightedVt);
  const combinedTravelTimeMinutes = combinedTravelTimeHours * 60;

  const criticalDir =
    dir1Unit.performance.degreeOfSaturation >=
    dir2Unit.performance.degreeOfSaturation
      ? dir1Unit
      : dir2Unit;

  if (criticalDir.performance.degreeOfSaturation > 1.0) {
    warnings.push(
      `Arah kritis (${criticalDir.label}) mengalami arus lewat jenuh dengan DJ = ${formatIdNumber(criticalDir.performance.degreeOfSaturation, 2)} > 1,00.`
    );
  }

  const combinedTraffic: UrbanTrafficBreakdown = {
    volumeMP: roundTo(totalMP, 1),
    volumeKS: roundTo(totalKS, 1),
    volumeSM: roundTo(totalSM, 1),
    totalVehiclesPerHour: roundTo(totalVeh, 1),
    compositionPct: {
      mp: totalVeh > 0 ? roundTo((totalMP / totalVeh) * 100, 1) : 0,
      ks: totalVeh > 0 ? roundTo((totalKS / totalVeh) * 100, 1) : 0,
      sm: totalVeh > 0 ? roundTo((totalSM / totalVeh) * 100, 1) : 0,
    },
    empMP: 1.0,
    empKS: totalKS > 0 ? roundTo(totalFlowKS / totalKS, 2) : dir1Built.breakdown.empKS,
    empSM: totalSM > 0 ? roundTo(totalFlowSM / totalSM, 2) : dir1Built.breakdown.empSM,
    flowMP_smp: roundTo(totalFlowMP, 2),
    flowKS_smp: roundTo(totalFlowKS, 2),
    flowSM_smp: roundTo(totalFlowSM, 2),
    totalFlowSmp: roundTo(totalFlowSmp, 2),
  };

  return {
    verificationState: URBAN_TABLES_VERIFICATION_STATE,
    effectiveVolumeMode,
    geometry,
    directionalSplitInfo,
    traffic: combinedTraffic,
    capacity: {
      c0PerUnit,
      c0Total: c0PerAnalysisUnit * 2,
      fcLJ: roundTo(fcLJ, 4),
      fcPA: 1.0,
      fcHS: roundTo(fcHS, 4),
      fcUK: roundTo(fcUK, 4),
      valueSmpPerHour: roundTo(combinedCapacitySmp, 2),
    },
    freeFlowSpeed: dir1Unit.freeFlowSpeed,
    performance: {
      degreeOfSaturation: roundTo(combinedDj, 3),
      travelSpeedKmPerHour: roundTo(weightedVt, 2),
      travelTimeHours: roundTo(combinedTravelTimeHours, 4),
      travelTimeMinutes: roundTo(combinedTravelTimeMinutes, 2),
      pkjiStatus: buildPkjiStatus(criticalDir.performance.degreeOfSaturation),
      los: evaluateUrbanLos(combinedDj),
    },
    directions: [dir1Unit, dir2Unit],
    criticalDirectionLabel: criticalDir.label,
    criticalDegreeOfSaturation: criticalDir.performance.degreeOfSaturation,
    warnings,
    steps: criticalDir.steps,
  };
}
