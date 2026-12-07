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
  FCHS_TABLE,
  FCLJ_DIVIDED_PER_LANE_POINTS,
  FCLJ_UNDIVIDED_POINTS,
  FCPA_UNDIVIDED_TABLE,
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
  UrbanRoadGeometryMeta,
  UrbanRoadInput,
  UrbanRoadResult,
} from "./types";

const PKJI_DJ_THRESHOLD = 0.85;

export const DEFAULT_URBAN_ROAD_INPUT: UrbanRoadInput = {
  segmentName: "Jl. Contoh Perkotaan — Segmen 1",
  segmentLengthKm: 1.0,
  roadType: "2/2-TT",
  laneOrCarriagewayWidthM: 7.0,
  sideType: "bahu",
  shoulderOrCurbWidthM: 1.5,
  directionalSplit: "50-50",
  citySize: "1_0_to_3_0",
  sideFriction: "S",
  volumeMP: 850,
  volumeKS: 120,
  volumeSM: 950,
};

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
      : `Per arah (${option.analyzedLanes} lajur per arah)`;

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

export function calculateUrbanRoad(input: UrbanRoadInput): UrbanRoadResult {
  const warnings: string[] = [];
  const geometry = getUrbanRoadGeometryMeta(input);
  const isUndivided = input.roadType === "2/2-TT";
  const tableGroup: "undivided" | "divided" = isUndivided
    ? "undivided"
    : "divided";

  // Sanitasi nilai numerik agar tidak negatif
  const segmentLengthKm = Math.max(0.01, input.segmentLengthKm);
  const widthM = Math.max(1.0, input.laneOrCarriagewayWidthM);
  const sideWidthM = Math.max(0, input.shoulderOrCurbWidthM);
  const volumeMP = Math.max(0, input.volumeMP);
  const volumeKS = Math.max(0, input.volumeKS);
  const volumeSM = Math.max(0, input.volumeSM);

  // 1. Konversi Arus Lalu Lintas (kend/jam -> SMP/jam)
  const totalVehiclesPerHour = volumeMP + volumeKS + volumeSM;
  const emp = lookupUrbanEmp({
    roadType: input.roadType,
    totalVehiclesPerHour,
    carriagewayWidthM: geometry.analyzedCarriagewayWidthM,
  });

  const flowMP_smp = volumeMP * emp.empMP;
  const flowKS_smp = volumeKS * emp.empKS;
  const flowSM_smp = volumeSM * emp.empSM;
  const totalFlowSmp = flowMP_smp + flowKS_smp + flowSM_smp;

  // 2. Kapasitas Dasar (C0) & Faktor Koreksi Kapasitas
  const c0PerUnit = isUndivided
    ? BASE_CAPACITY_C0.undividedTwoWayTotal
    : BASE_CAPACITY_C0.dividedOrOneWayPerLane;
  const c0Total = isUndivided ? c0PerUnit : c0PerUnit * geometry.analyzedLanes;

  const fcLJLookup = interpolateLinear(
    widthM,
    isUndivided ? FCLJ_UNDIVIDED_POINTS : FCLJ_DIVIDED_PER_LANE_POINTS
  );
  if (fcLJLookup.clamped) {
    warnings.push(
      `Lebar ${isUndivided ? "jalur total" : "per lajur"} (${formatIdNumber(widthM, 2)} m) berada di luar rentang baku tabel FCLJ; nilai batas tabel digunakan.`
    );
  }
  const fcLJ = fcLJLookup.value;

  const fcPA = isUndivided ? FCPA_UNDIVIDED_TABLE[input.directionalSplit] : 1.0;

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
  const capacityValue = c0Total * fcLJ * fcPA * fcHS * fcUK;

  // 3. Derajat Kejenuhan (DJ)
  const degreeOfSaturation =
    capacityValue > 0 ? totalFlowSmp / capacityValue : 0;

  // 4. Kecepatan Arus Bebas (VB)
  const vBD = VBD_MP_TABLE[input.roadType];
  const vBLLookup = interpolateLinear(
    widthM,
    isUndivided ? VBL_UNDIVIDED_POINTS : VBL_DIVIDED_PER_LANE_POINTS
  );
  const vBL = vBLLookup.value;

  const fvBHSLookup = interpolateLinear(
    sideWidthM,
    FVBHS_TABLE[tableGroup][input.sideType][input.sideFriction]
  );
  const fvBHS = fvBHSLookup.value;
  const fvBUK = FVBUK_TABLE[input.citySize];

  const freeFlowSpeedValue = Math.max(10, (vBD + vBL) * fvBHS * fvBUK);

  // 5. Kecepatan Tempuh (VT) & Waktu Tempuh (wT)
  const vtRatioLookup = interpolateLinear(
    degreeOfSaturation,
    VT_RATIO_BY_DJ[tableGroup]
  );
  if (degreeOfSaturation > 1.0) {
    warnings.push(
      `Derajat kejenuhan melebihi 1,00 (DJ = ${formatIdNumber(degreeOfSaturation, 2)}). Arus lewat jenuh; estimasi VT menggunakan batas bawah kurva operasional.`
    );
  }
  const travelSpeedKmPerHour = Math.max(
    5,
    freeFlowSpeedValue * vtRatioLookup.value
  );
  const travelTimeHours = segmentLengthKm / travelSpeedKmPerHour;
  const travelTimeMinutes = travelTimeHours * 60;

  // 6. Penilaian Kinerja PKJI 2023 & LOS Pendamping (Permenhub 96/2015)
  const meetsPkjiThreshold = degreeOfSaturation <= PKJI_DJ_THRESHOLD;
  const pkjiStatus = meetsPkjiThreshold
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

  const los = evaluateUrbanLos(degreeOfSaturation);

  // 7. Susun Rincian Langkah Perhitungan (Step-by-step)
  const steps: CalculationStep[] = [
    {
      id: "traffic-flow",
      order: 1,
      title: "Konversi Arus Lalu Lintas ke SMP/jam",
      symbol: "q",
      formula: "q = (Q_MP × EMP_MP) + (Q_KS × EMP_KS) + (Q_SM × EMP_SM)",
      substitution: `(${formatIdInteger(volumeMP)} × ${formatIdNumber(emp.empMP, 2)}) + (${formatIdInteger(volumeKS)} × ${formatIdNumber(emp.empKS, 2)}) + (${formatIdInteger(volumeSM)} × ${formatIdNumber(emp.empSM, 2)})`,
      result: formatIdNumber(totalFlowSmp, 1),
      unit: "SMP/jam",
      tableRef: emp.tableRef,
      notes: `Total arus campuran = ${formatIdInteger(totalVehiclesPerHour)} kend/jam (${geometry.analysisScopeLabel}).`,
    },
    {
      id: "base-capacity",
      order: 2,
      title: "Penentuan Kapasitas Dasar",
      symbol: "C₀",
      formula: isUndivided
        ? "C₀ = Kapasitas dasar 2/2-TT (total 2 arah)"
        : "C₀ = Kapasitas dasar per lajur × Jumlah lajur analisis",
      substitution: isUndivided
        ? `${formatIdInteger(c0PerUnit)}`
        : `${formatIdInteger(c0PerUnit)} × ${geometry.analyzedLanes} lajur`,
      result: formatIdInteger(c0Total),
      unit: "SMP/jam",
      tableRef: "Tabel Kapasitas Dasar Jalan Perkotaan (PKJI 2023 — Draft)",
    },
    {
      id: "capacity",
      order: 3,
      title: "Perhitungan Kapasitas Ruas Jalan",
      symbol: "C",
      formula: "C = C₀ × FC_LJ × FC_PA × FC_HS × FC_UK",
      substitution: `${formatIdInteger(c0Total)} × ${formatIdNumber(fcLJ, 3)} × ${formatIdNumber(fcPA, 3)} × ${formatIdNumber(fcHS, 3)} × ${formatIdNumber(fcUK, 3)}`,
      result: formatIdNumber(capacityValue, 1),
      unit: "SMP/jam",
      tableRef: "Tabel FCLJ, FCPA, FCHS, FCUK Jalan Perkotaan (PKJI 2023 — Draft)",
      notes: isUndivided
        ? `Pemisah arah ${input.directionalSplit} → FCPA = ${formatIdNumber(fcPA, 2)}.`
        : "Untuk jalan terbagi atau satu arah, FCPA = 1,00.",
    },
    {
      id: "degree-of-saturation",
      order: 4,
      title: "Perhitungan Derajat Kejenuhan",
      symbol: "D_J",
      formula: "D_J = q / C",
      substitution: `${formatIdNumber(totalFlowSmp, 1)} / ${formatIdNumber(capacityValue, 1)}`,
      result: formatIdNumber(degreeOfSaturation, 2),
      unit: "(rasio)",
      notes: pkjiStatus.label,
    },
    {
      id: "free-flow-speed",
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
      id: "travel-speed",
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
    verificationState: URBAN_TABLES_VERIFICATION_STATE,
    geometry,
    traffic: {
      totalVehiclesPerHour,
      empMP: emp.empMP,
      empKS: emp.empKS,
      empSM: emp.empSM,
      flowMP_smp: roundTo(flowMP_smp, 2),
      flowKS_smp: roundTo(flowKS_smp, 2),
      flowSM_smp: roundTo(flowSM_smp, 2),
      totalFlowSmp: roundTo(totalFlowSmp, 2),
    },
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
    warnings,
    steps,
  };
}
