import type { CalculationStep } from "../types";
import { evaluateUrbanLos } from "../urban-road/los";
import { DIRECTIONAL_SPLIT_NUMERIC } from "../urban-road/tables";
import type { DirectionalSplitSummary } from "../urban-road/types";
import {
  formatIdInteger,
  formatIdNumber,
  interpolateLinear,
  roundTo,
} from "../utils";
import {
  INTERURBAN_C0_TABLE,
  INTERURBAN_FCHS_TABLE,
  INTERURBAN_FCLJ_2_2_TT,
  INTERURBAN_FCLJ_PER_LANE,
  INTERURBAN_FCPA_POINTS,
  INTERURBAN_FVBFJ_TABLE,
  INTERURBAN_FVBHS_TABLE,
  INTERURBAN_ROAD_TYPE_OPTIONS,
  INTERURBAN_TABLES_VERIFICATION_STATE,
  INTERURBAN_VBD_TABLE,
  INTERURBAN_VBL_2_2_TT,
  INTERURBAN_VBL_PER_LANE,
  INTERURBAN_VT_RATIO_BY_DJ,
  lookupInterurbanEmp,
} from "./tables";
import type {
  InterurbanDirectionAnalysis,
  InterurbanRoadGeometryMeta,
  InterurbanRoadInput,
  InterurbanRoadResult,
  InterurbanTrafficBreakdown,
  InterurbanTrafficVolume,
} from "./types";

const PKJI_DJ_THRESHOLD = 0.85;

export const DEFAULT_INTERURBAN_ROAD_INPUT: InterurbanRoadInput = {
  segmentName: "Ruas Nasional Antar Kota — KM 12+000 s.d. 15+000",
  segmentLengthKm: 3.0,
  roadType: "2/2-TT",
  terrain: "datar",
  roadFunction: "arteri",
  laneOrCarriagewayWidthM: 7.0,
  shoulderWidthM: 1.5,
  volumeMode: "per_arah",
  directionalSplit: "55-45",
  direction1Label: "Arah 1 (Kota A → Kota B)",
  direction2Label: "Arah 2 (Kota B → Kota A)",
  direction1Volume: { mp: 350, ks: 105, bb: 25, tb: 55, sm: 310 },
  direction2Volume: { mp: 270, ks: 75, bb: 20, tb: 40, sm: 230 },
  sideFriction: "R",
  volumeMP: 620,
  volumeKS: 180,
  volumeBB: 45,
  volumeTB: 95,
  volumeSM: 540,
};

export function normalizeInterurbanRoadInput(
  raw: Partial<InterurbanRoadInput>
): InterurbanRoadInput {
  const merged: InterurbanRoadInput = {
    ...DEFAULT_INTERURBAN_ROAD_INPUT,
    ...raw,
  };

  if (!raw.volumeMode) {
    const mp = Math.max(0, raw.volumeMP ?? DEFAULT_INTERURBAN_ROAD_INPUT.volumeMP);
    const ks = Math.max(0, raw.volumeKS ?? DEFAULT_INTERURBAN_ROAD_INPUT.volumeKS);
    const bb = Math.max(0, raw.volumeBB ?? DEFAULT_INTERURBAN_ROAD_INPUT.volumeBB);
    const tb = Math.max(0, raw.volumeTB ?? DEFAULT_INTERURBAN_ROAD_INPUT.volumeTB);
    const sm = Math.max(0, raw.volumeSM ?? DEFAULT_INTERURBAN_ROAD_INPUT.volumeSM);
    return {
      ...merged,
      volumeMode: "total_ruas",
      direction1Volume: {
        mp: Math.round(mp / 2),
        ks: Math.round(ks / 2),
        bb: Math.round(bb / 2),
        tb: Math.round(tb / 2),
        sm: Math.round(sm / 2),
      },
      direction2Volume: {
        mp: mp - Math.round(mp / 2),
        ks: ks - Math.round(ks / 2),
        bb: bb - Math.round(bb / 2),
        tb: tb - Math.round(tb / 2),
        sm: sm - Math.round(sm / 2),
      },
    };
  }

  return merged;
}

export function getInterurbanRoadGeometryMeta(
  input: Pick<InterurbanRoadInput, "roadType" | "laneOrCarriagewayWidthM">
): InterurbanRoadGeometryMeta {
  const option =
    INTERURBAN_ROAD_TYPE_OPTIONS.find((item) => item.value === input.roadType) ??
    INTERURBAN_ROAD_TYPE_OPTIONS[0];

  const isTwoLane = input.roadType === "2/2-TT";
  const laneWidthM = isTwoLane
    ? input.laneOrCarriagewayWidthM / 2
    : input.laneOrCarriagewayWidthM;
  const analyzedCarriagewayWidthM = isTwoLane
    ? input.laneOrCarriagewayWidthM
    : input.laneOrCarriagewayWidthM * option.analyzedLanes;

  const analysisScopeLabel = option.isDivided
    ? `Per arah (${option.analyzedLanes} lajur/arah) & rekap 1 ruas`
    : `Total 2 arah (${option.analyzedLanes} lajur tak terbagi)`;

  return {
    roadType: input.roadType,
    label: option.label,
    isDivided: option.isDivided,
    analyzedLanes: option.analyzedLanes,
    totalPhysicalLanes: option.totalPhysicalLanes,
    laneWidthM,
    analyzedCarriagewayWidthM,
    analysisScopeLabel,
  };
}

function sanitizeVol(vol: InterurbanTrafficVolume): InterurbanTrafficVolume {
  return {
    mp: Math.max(0, vol.mp),
    ks: Math.max(0, vol.ks),
    bb: Math.max(0, vol.bb),
    tb: Math.max(0, vol.tb),
    sm: Math.max(0, vol.sm),
  };
}

function buildInterurbanTraffic(params: {
  volume: InterurbanTrafficVolume;
  roadType: InterurbanRoadInput["roadType"];
  terrain: InterurbanRoadInput["terrain"];
  overrideEmp?: {
    empMP: number;
    empKS: number;
    empBB: number;
    empTB: number;
    empSM: number;
    tableRef: string;
  };
}): { breakdown: InterurbanTrafficBreakdown; tableRef: string } {
  const v = sanitizeVol(params.volume);
  const totalVehiclesPerHour = v.mp + v.ks + v.bb + v.tb + v.sm;

  const emp =
    params.overrideEmp ??
    lookupInterurbanEmp({
      roadType: params.roadType,
      terrain: params.terrain,
      totalVehiclesPerHour,
    });

  const flowMP_smp = v.mp * emp.empMP;
  const flowKS_smp = v.ks * emp.empKS;
  const flowBB_smp = v.bb * emp.empBB;
  const flowTB_smp = v.tb * emp.empTB;
  const flowSM_smp = v.sm * emp.empSM;
  const totalFlowSmp =
    flowMP_smp + flowKS_smp + flowBB_smp + flowTB_smp + flowSM_smp;

  const pct = (val: number) =>
    totalVehiclesPerHour > 0 ? roundTo((val / totalVehiclesPerHour) * 100, 1) : 0;

  return {
    tableRef: emp.tableRef,
    breakdown: {
      volumeMP: roundTo(v.mp, 1),
      volumeKS: roundTo(v.ks, 1),
      volumeBB: roundTo(v.bb, 1),
      volumeTB: roundTo(v.tb, 1),
      volumeSM: roundTo(v.sm, 1),
      totalVehiclesPerHour: roundTo(totalVehiclesPerHour, 1),
      compositionPct: {
        mp: pct(v.mp),
        ks: pct(v.ks),
        bb: pct(v.bb),
        tb: pct(v.tb),
        sm: pct(v.sm),
      },
      empMP: emp.empMP,
      empKS: emp.empKS,
      empBB: emp.empBB,
      empTB: emp.empTB,
      empSM: emp.empSM,
      flowMP_smp: roundTo(flowMP_smp, 2),
      flowKS_smp: roundTo(flowKS_smp, 2),
      flowBB_smp: roundTo(flowBB_smp, 2),
      flowTB_smp: roundTo(flowTB_smp, 2),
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
          "Kinerja segmen jalan luar kota masih berada pada kondisi operasional yang baik.",
      }
    : {
        meetsPkjiThreshold: false,
        thresholdDj: PKJI_DJ_THRESHOLD,
        label: "Melebihi Batas Ideal PKJI (DJ > 0,85)",
        recommendation:
          "Pertimbangkan pelebaran jalur/bahu, penyediaan lajur pendakian (pada medan bukit/gunung), atau peningkatan menjadi tipe jalan terbagi.",
      };
}

function analyzeSingleInterurbanUnit(params: {
  id: InterurbanDirectionAnalysis["id"];
  label: string;
  traffic: InterurbanTrafficBreakdown;
  empTableRef: string;
  isTwoLane: boolean;
  isDivided: boolean;
  analyzedLanes: number;
  terrain: InterurbanRoadInput["terrain"];
  segmentLengthKm: number;
  c0PerUnit: number;
  c0Total: number;
  fcLJ: number;
  fcPA: number;
  fcHS: number;
  vBD: number;
  vBL: number;
  fvBHS: number;
  fvBFJ: number;
  splitLabel: string;
}): InterurbanDirectionAnalysis {
  const {
    id,
    label,
    traffic,
    empTableRef,
    isTwoLane,
    isDivided,
    analyzedLanes,
    terrain,
    segmentLengthKm,
    c0PerUnit,
    c0Total,
    fcLJ,
    fcPA,
    fcHS,
    vBD,
    vBL,
    fvBHS,
    fvBFJ,
    splitLabel,
  } = params;

  const tableGroup: "2/2-TT" | "multilane" = isTwoLane ? "2/2-TT" : "multilane";
  const capacityValue = c0Total * fcLJ * fcPA * fcHS;
  const degreeOfSaturation =
    capacityValue > 0 ? traffic.totalFlowSmp / capacityValue : 0;

  const freeFlowSpeedValue = Math.max(15, (vBD + vBL) * fvBHS * fvBFJ);
  const vtRatioLookup = interpolateLinear(
    degreeOfSaturation,
    INTERURBAN_VT_RATIO_BY_DJ[tableGroup]
  );
  const travelSpeedKmPerHour = Math.max(
    8,
    freeFlowSpeedValue * vtRatioLookup.value
  );
  const travelTimeHours = segmentLengthKm / travelSpeedKmPerHour;
  const travelTimeMinutes = travelTimeHours * 60;

  const pkjiStatus = buildPkjiStatus(degreeOfSaturation);
  const los = evaluateUrbanLos(degreeOfSaturation);

  const steps: CalculationStep[] = [
    {
      id: `${id}-interurban-flow`,
      order: 1,
      title: `Konversi Arus Lalu Lintas ke SMP/jam (${label})`,
      symbol: "q",
      formula:
        "q = (Q_MP×EMP_MP) + (Q_KS×EMP_KS) + (Q_BB×EMP_BB) + (Q_TB×EMP_TB) + (Q_SM×EMP_SM)",
      substitution: `(${formatIdInteger(traffic.volumeMP)}×${formatIdNumber(traffic.empMP, 2)}) + (${formatIdInteger(traffic.volumeKS)}×${formatIdNumber(traffic.empKS, 2)}) + (${formatIdInteger(traffic.volumeBB)}×${formatIdNumber(traffic.empBB, 2)}) + (${formatIdInteger(traffic.volumeTB)}×${formatIdNumber(traffic.empTB, 2)}) + (${formatIdInteger(traffic.volumeSM)}×${formatIdNumber(traffic.empSM, 2)})`,
      result: formatIdNumber(traffic.totalFlowSmp, 1),
      unit: "SMP/jam",
      tableRef: empTableRef,
      notes: `Alinyemen ${terrain}; total ${formatIdInteger(traffic.totalVehiclesPerHour)} kend/jam (MP ${formatIdNumber(traffic.compositionPct.mp, 1)}%, KS ${formatIdNumber(traffic.compositionPct.ks, 1)}%, BB ${formatIdNumber(traffic.compositionPct.bb, 1)}%, TB ${formatIdNumber(traffic.compositionPct.tb, 1)}%, SM ${formatIdNumber(traffic.compositionPct.sm, 1)}%).`,
    },
    {
      id: `${id}-interurban-c0`,
      order: 2,
      title: "Penentuan Kapasitas Dasar (Alinyemen & Tipe Jalan)",
      symbol: "C₀",
      formula: isTwoLane
        ? "C₀ = Kapasitas dasar 2/2-TT sesuai alinyemen"
        : "C₀ = Kapasitas dasar per lajur × Jumlah lajur analisis",
      substitution: isTwoLane
        ? `${formatIdInteger(c0PerUnit)}`
        : `${formatIdInteger(c0PerUnit)} × ${analyzedLanes} lajur`,
      result: formatIdInteger(c0Total),
      unit: "SMP/jam",
      tableRef: "Tabel Kapasitas Dasar Jalan Luar Kota (PKJI 2023 — Draft)",
    },
    {
      id: `${id}-interurban-capacity`,
      order: 3,
      title: `Perhitungan Kapasitas (${label})`,
      symbol: "C",
      formula: "C = C₀ × FC_LJ × FC_PA × FC_HS",
      substitution: `${formatIdInteger(c0Total)} × ${formatIdNumber(fcLJ, 3)} × ${formatIdNumber(fcPA, 3)} × ${formatIdNumber(fcHS, 3)}`,
      result: formatIdNumber(capacityValue, 1),
      unit: "SMP/jam",
      tableRef: "Tabel FCLJ, FCPA, FCHS Jalan Luar Kota (PKJI 2023 — Draft)",
      notes: isDivided
        ? "Untuk jalan terbagi, FCPA = 1,00 dan tidak digunakan FC_UK."
        : `Pemisah arah ${splitLabel} → FCPA = ${formatIdNumber(fcPA, 3)} (tanpa FC_UK).`,
    },
    {
      id: `${id}-interurban-dj`,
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
      id: `${id}-interurban-vb`,
      order: 5,
      title: "Perhitungan Kecepatan Arus Bebas MP",
      symbol: "V_B",
      formula: "V_B = (V_BD + V_BL) × FV_BHS × FV_BFJ",
      substitution: `(${formatIdNumber(vBD, 1)} + (${formatIdNumber(vBL, 2)})) × ${formatIdNumber(fvBHS, 3)} × ${formatIdNumber(fvBFJ, 3)}`,
      result: formatIdNumber(freeFlowSpeedValue, 1),
      unit: "km/jam",
      tableRef: "Tabel VBD, VBL, FVBHS, FVBFJ Jalan Luar Kota (PKJI 2023 — Draft)",
    },
    {
      id: `${id}-interurban-vt`,
      order: 6,
      title: "Estimasi Kecepatan Tempuh & Waktu Tempuh",
      symbol: "V_T & w_T",
      formula: "V_T = f(V_B, D_J);  w_T = (P / V_T) × 60",
      substitution: `V_T = ${formatIdNumber(freeFlowSpeedValue, 1)} × ${formatIdNumber(vtRatioLookup.value, 3)};  w_T = (${formatIdNumber(segmentLengthKm, 2)} / ${formatIdNumber(travelSpeedKmPerHour, 1)}) × 60`,
      result: `${formatIdNumber(travelSpeedKmPerHour, 1)} km/jam (${formatIdNumber(travelTimeMinutes, 2)} mnt)`,
      unit: "",
      tableRef:
        "Kurva Hubungan VT terhadap DJ & VB Jalan Luar Kota (PKJI 2023 — Draft)",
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
      valueSmpPerHour: roundTo(capacityValue, 2),
    },
    freeFlowSpeed: {
      vBD,
      vBL: roundTo(vBL, 2),
      fvBHS: roundTo(fvBHS, 4),
      fvBFJ: roundTo(fvBFJ, 4),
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

export function calculateInterurbanRoad(
  rawInput: InterurbanRoadInput
): InterurbanRoadResult {
  const input = normalizeInterurbanRoadInput(rawInput);
  const warnings: string[] = [];
  const geometry = getInterurbanRoadGeometryMeta(input);
  const isTwoLane = input.roadType === "2/2-TT";
  const isDivided = geometry.isDivided;
  const tableGroup: "2/2-TT" | "multilane" = isTwoLane ? "2/2-TT" : "multilane";

  const segmentLengthKm = Math.max(0.05, input.segmentLengthKm);
  const widthM = Math.max(1.0, input.laneOrCarriagewayWidthM);
  const shoulderWidthM = Math.max(0, input.shoulderWidthM);
  const effectiveVolumeMode = input.volumeMode;

  const dir1Label = input.direction1Label.trim() || "Arah 1";
  const dir2Label = input.direction2Label.trim() || "Arah 2";

  let dir1Vol: InterurbanTrafficVolume;
  let dir2Vol: InterurbanTrafficVolume;
  let directionalSplitInfo: DirectionalSplitSummary;

  if (effectiveVolumeMode === "per_arah") {
    dir1Vol = sanitizeVol(input.direction1Volume);
    dir2Vol = sanitizeVol(input.direction2Volume);
    const q1 = dir1Vol.mp + dir1Vol.ks + dir1Vol.bb + dir1Vol.tb + dir1Vol.sm;
    const q2 = dir2Vol.mp + dir2Vol.ks + dir2Vol.bb + dir2Vol.tb + dir2Vol.sm;
    const total = q1 + q2;
    const pct1 = total > 0 ? (q1 / total) * 100 : 50;
    const pct2 = total > 0 ? 100 - pct1 : 50;
    directionalSplitInfo = {
      source: "volume_otomatis",
      direction1Pct: roundTo(pct1, 1),
      direction2Pct: roundTo(pct2, 1),
      dominantPct: roundTo(Math.max(pct1, pct2), 1),
      splitLabel: `${formatIdNumber(pct1, 1)}% – ${formatIdNumber(pct2, 1)}%`,
    };
  } else {
    const totalVol = sanitizeVol({
      mp: input.volumeMP,
      ks: input.volumeKS,
      bb: input.volumeBB,
      tb: input.volumeTB,
      sm: input.volumeSM,
    });
    const split1 = DIRECTIONAL_SPLIT_NUMERIC[input.directionalSplit] ?? 50;
    const split2 = 100 - split1;
    dir1Vol = {
      mp: (totalVol.mp * split1) / 100,
      ks: (totalVol.ks * split1) / 100,
      bb: (totalVol.bb * split1) / 100,
      tb: (totalVol.tb * split1) / 100,
      sm: (totalVol.sm * split1) / 100,
    };
    dir2Vol = {
      mp: (totalVol.mp * split2) / 100,
      ks: (totalVol.ks * split2) / 100,
      bb: (totalVol.bb * split2) / 100,
      tb: (totalVol.tb * split2) / 100,
      sm: (totalVol.sm * split2) / 100,
    };
    directionalSplitInfo = {
      source: "manual_input",
      direction1Pct: split1,
      direction2Pct: split2,
      dominantPct: Math.max(split1, split2),
      splitLabel: `${split1}% – ${split2}%`,
    };
  }

  // Faktor koreksi bersama
  const c0PerUnit = isTwoLane
    ? INTERURBAN_C0_TABLE["2/2-TT"][input.terrain]
    : input.roadType === "4/2-TT"
      ? INTERURBAN_C0_TABLE["4/2-TT"][input.terrain]
      : INTERURBAN_C0_TABLE.divided_per_lane[input.terrain];

  const c0PerAnalysisUnit = isTwoLane
    ? c0PerUnit
    : c0PerUnit * geometry.analyzedLanes;

  const fcLJLookup = interpolateLinear(
    widthM,
    isTwoLane ? INTERURBAN_FCLJ_2_2_TT : INTERURBAN_FCLJ_PER_LANE
  );
  if (fcLJLookup.clamped) {
    warnings.push(
      `Lebar ${isTwoLane ? "jalur total" : "per lajur"} (${formatIdNumber(widthM, 2)} m) berada di luar rentang tabel FCLJ; nilai batas tabel digunakan.`
    );
  }
  const fcLJ = fcLJLookup.value;

  let fcPA = 1.0;
  if (!isDivided) {
    const splitKey = input.roadType === "2/2-TT" ? "2/2-TT" : "4/2-TT";
    const fcPALookup = interpolateLinear(
      directionalSplitInfo.dominantPct,
      INTERURBAN_FCPA_POINTS[splitKey]
    );
    fcPA = fcPALookup.value;
    if (fcPALookup.clamped) {
      warnings.push(
        `Pemisah arah dominan (${formatIdNumber(directionalSplitInfo.dominantPct, 1)}%) melampaui rentang tabel FCPA (50–80%); nilai batas tabel digunakan.`
      );
    }
  }

  const fcHSLookup = interpolateLinear(
    shoulderWidthM,
    INTERURBAN_FCHS_TABLE[tableGroup][input.sideFriction]
  );
  if (fcHSLookup.clamped) {
    warnings.push(
      `Lebar bahu efektif Lbe (${formatIdNumber(shoulderWidthM, 2)} m) berada di luar rentang tabel FCHS (0,5–2,0 m); nilai batas tabel digunakan.`
    );
  }
  const fcHS = fcHSLookup.value;

  const vBD = INTERURBAN_VBD_TABLE[input.roadType][input.terrain];
  const vBL = interpolateLinear(
    widthM,
    isTwoLane ? INTERURBAN_VBL_2_2_TT : INTERURBAN_VBL_PER_LANE
  ).value;
  const fvBHS = interpolateLinear(
    shoulderWidthM,
    INTERURBAN_FVBHS_TABLE[tableGroup][input.sideFriction]
  ).value;
  const fvBFJ = INTERURBAN_FVBFJ_TABLE[input.roadFunction];

  // =========================================================================
  // KASUS A: JALAN TAK TERBAGI (2/2-TT, 4/2-TT) — Analisis Utama Total 2 Arah + Rincian Arah
  // =========================================================================
  if (!isDivided) {
    const combinedVol: InterurbanTrafficVolume = {
      mp: dir1Vol.mp + dir2Vol.mp,
      ks: dir1Vol.ks + dir2Vol.ks,
      bb: dir1Vol.bb + dir2Vol.bb,
      tb: dir1Vol.tb + dir2Vol.tb,
      sm: dir1Vol.sm + dir2Vol.sm,
    };

    const { breakdown: totalTraffic, tableRef } = buildInterurbanTraffic({
      volume: combinedVol,
      roadType: input.roadType,
      terrain: input.terrain,
    });

    const sharedEmp = {
      empMP: totalTraffic.empMP,
      empKS: totalTraffic.empKS,
      empBB: totalTraffic.empBB,
      empTB: totalTraffic.empTB,
      empSM: totalTraffic.empSM,
      tableRef,
    };

    const totalUnit = analyzeSingleInterurbanUnit({
      id: "ruas",
      label: "Total 2 Arah (Ruas)",
      traffic: totalTraffic,
      empTableRef: tableRef,
      isTwoLane,
      isDivided: false,
      analyzedLanes: geometry.analyzedLanes,
      terrain: input.terrain,
      segmentLengthKm,
      c0PerUnit,
      c0Total: c0PerAnalysisUnit,
      fcLJ,
      fcPA,
      fcHS,
      vBD,
      vBL,
      fvBHS,
      fvBFJ,
      splitLabel: directionalSplitInfo.splitLabel,
    });

    const halfC0 = c0PerAnalysisUnit / 2;
    const dir1Traffic = buildInterurbanTraffic({
      volume: dir1Vol,
      roadType: input.roadType,
      terrain: input.terrain,
      overrideEmp: sharedEmp,
    }).breakdown;
    const dir2Traffic = buildInterurbanTraffic({
      volume: dir2Vol,
      roadType: input.roadType,
      terrain: input.terrain,
      overrideEmp: sharedEmp,
    }).breakdown;

    const dir1Unit = analyzeSingleInterurbanUnit({
      id: "arah_1",
      label: dir1Label,
      traffic: dir1Traffic,
      empTableRef: tableRef,
      isTwoLane,
      isDivided: false,
      analyzedLanes: geometry.analyzedLanes / 2,
      terrain: input.terrain,
      segmentLengthKm,
      c0PerUnit: halfC0,
      c0Total: halfC0,
      fcLJ,
      fcPA,
      fcHS,
      vBD,
      vBL,
      fvBHS,
      fvBFJ,
      splitLabel: directionalSplitInfo.splitLabel,
    });

    const dir2Unit = analyzeSingleInterurbanUnit({
      id: "arah_2",
      label: dir2Label,
      traffic: dir2Traffic,
      empTableRef: tableRef,
      isTwoLane,
      isDivided: false,
      analyzedLanes: geometry.analyzedLanes / 2,
      terrain: input.terrain,
      segmentLengthKm,
      c0PerUnit: halfC0,
      c0Total: halfC0,
      fcLJ,
      fcPA,
      fcHS,
      vBD,
      vBL,
      fvBHS,
      fvBFJ,
      splitLabel: directionalSplitInfo.splitLabel,
    });

    if (totalUnit.performance.degreeOfSaturation > 1.0) {
      warnings.push(
        `Derajat kejenuhan total 2 arah melebihi 1,00 (DJ = ${formatIdNumber(totalUnit.performance.degreeOfSaturation, 2)}). Arus lewat jenuh.`
      );
    }

    return {
      verificationState: INTERURBAN_TABLES_VERIFICATION_STATE,
      effectiveVolumeMode,
      geometry,
      directionalSplitInfo,
      traffic: totalUnit.traffic,
      capacity: totalUnit.capacity,
      freeFlowSpeed: totalUnit.freeFlowSpeed,
      performance: totalUnit.performance,
      directions: [dir1Unit, dir2Unit],
      criticalDirectionLabel: `Total 2 Arah (${input.roadType})`,
      criticalDegreeOfSaturation: totalUnit.performance.degreeOfSaturation,
      warnings,
      steps: totalUnit.steps,
    };
  }

  // =========================================================================
  // KASUS B: JALAN TERBAGI (4/2-T, 6/2-T) — Analisis Per Arah Independen + Rekap 1 Ruas
  // =========================================================================
  const dir1Built = buildInterurbanTraffic({
    volume: dir1Vol,
    roadType: input.roadType,
    terrain: input.terrain,
  });
  const dir2Built = buildInterurbanTraffic({
    volume: dir2Vol,
    roadType: input.roadType,
    terrain: input.terrain,
  });

  const dir1Unit = analyzeSingleInterurbanUnit({
    id: "arah_1",
    label: dir1Label,
    traffic: dir1Built.breakdown,
    empTableRef: dir1Built.tableRef,
    isTwoLane: false,
    isDivided: true,
    analyzedLanes: geometry.analyzedLanes,
    terrain: input.terrain,
    segmentLengthKm,
    c0PerUnit,
    c0Total: c0PerAnalysisUnit,
    fcLJ,
    fcPA: 1.0,
    fcHS,
    vBD,
    vBL,
    fvBHS,
    fvBFJ,
    splitLabel: directionalSplitInfo.splitLabel,
  });

  const dir2Unit = analyzeSingleInterurbanUnit({
    id: "arah_2",
    label: dir2Label,
    traffic: dir2Built.breakdown,
    empTableRef: dir2Built.tableRef,
    isTwoLane: false,
    isDivided: true,
    analyzedLanes: geometry.analyzedLanes,
    terrain: input.terrain,
    segmentLengthKm,
    c0PerUnit,
    c0Total: c0PerAnalysisUnit,
    fcLJ,
    fcPA: 1.0,
    fcHS,
    vBD,
    vBL,
    fvBHS,
    fvBFJ,
    splitLabel: directionalSplitInfo.splitLabel,
  });

  const totalMP = dir1Built.breakdown.volumeMP + dir2Built.breakdown.volumeMP;
  const totalKS = dir1Built.breakdown.volumeKS + dir2Built.breakdown.volumeKS;
  const totalBB = dir1Built.breakdown.volumeBB + dir2Built.breakdown.volumeBB;
  const totalTB = dir1Built.breakdown.volumeTB + dir2Built.breakdown.volumeTB;
  const totalSM = dir1Built.breakdown.volumeSM + dir2Built.breakdown.volumeSM;
  const totalVeh = totalMP + totalKS + totalBB + totalTB + totalSM;

  const totalFlowMP =
    dir1Built.breakdown.flowMP_smp + dir2Built.breakdown.flowMP_smp;
  const totalFlowKS =
    dir1Built.breakdown.flowKS_smp + dir2Built.breakdown.flowKS_smp;
  const totalFlowBB =
    dir1Built.breakdown.flowBB_smp + dir2Built.breakdown.flowBB_smp;
  const totalFlowTB =
    dir1Built.breakdown.flowTB_smp + dir2Built.breakdown.flowTB_smp;
  const totalFlowSM =
    dir1Built.breakdown.flowSM_smp + dir2Built.breakdown.flowSM_smp;
  const totalFlowSmp =
    totalFlowMP + totalFlowKS + totalFlowBB + totalFlowTB + totalFlowSM;

  const combinedCapacity =
    dir1Unit.capacity.valueSmpPerHour + dir2Unit.capacity.valueSmpPerHour;
  const combinedDj =
    combinedCapacity > 0 ? totalFlowSmp / combinedCapacity : 0;

  const weightedVt =
    totalFlowSmp > 0
      ? (dir1Unit.performance.travelSpeedKmPerHour *
          dir1Built.breakdown.totalFlowSmp +
          dir2Unit.performance.travelSpeedKmPerHour *
            dir2Built.breakdown.totalFlowSmp) /
        totalFlowSmp
      : dir1Unit.performance.travelSpeedKmPerHour;
  const combinedHours = segmentLengthKm / Math.max(8, weightedVt);
  const combinedMinutes = combinedHours * 60;

  const criticalDir =
    dir1Unit.performance.degreeOfSaturation >=
    dir2Unit.performance.degreeOfSaturation
      ? dir1Unit
      : dir2Unit;

  if (criticalDir.performance.degreeOfSaturation > 1.0) {
    warnings.push(
      `Arah kritis (${criticalDir.label}) mengalami arus lewat jenuh (DJ = ${formatIdNumber(criticalDir.performance.degreeOfSaturation, 2)} > 1,00).`
    );
  }

  const pct = (val: number) =>
    totalVeh > 0 ? roundTo((val / totalVeh) * 100, 1) : 0;

  const combinedTraffic: InterurbanTrafficBreakdown = {
    volumeMP: roundTo(totalMP, 1),
    volumeKS: roundTo(totalKS, 1),
    volumeBB: roundTo(totalBB, 1),
    volumeTB: roundTo(totalTB, 1),
    volumeSM: roundTo(totalSM, 1),
    totalVehiclesPerHour: roundTo(totalVeh, 1),
    compositionPct: {
      mp: pct(totalMP),
      ks: pct(totalKS),
      bb: pct(totalBB),
      tb: pct(totalTB),
      sm: pct(totalSM),
    },
    empMP: 1.0,
    empKS: totalKS > 0 ? roundTo(totalFlowKS / totalKS, 2) : dir1Built.breakdown.empKS,
    empBB: totalBB > 0 ? roundTo(totalFlowBB / totalBB, 2) : dir1Built.breakdown.empBB,
    empTB: totalTB > 0 ? roundTo(totalFlowTB / totalTB, 2) : dir1Built.breakdown.empTB,
    empSM: totalSM > 0 ? roundTo(totalFlowSM / totalSM, 2) : dir1Built.breakdown.empSM,
    flowMP_smp: roundTo(totalFlowMP, 2),
    flowKS_smp: roundTo(totalFlowKS, 2),
    flowBB_smp: roundTo(totalFlowBB, 2),
    flowTB_smp: roundTo(totalFlowTB, 2),
    flowSM_smp: roundTo(totalFlowSM, 2),
    totalFlowSmp: roundTo(totalFlowSmp, 2),
  };

  return {
    verificationState: INTERURBAN_TABLES_VERIFICATION_STATE,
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
      valueSmpPerHour: roundTo(combinedCapacity, 2),
    },
    freeFlowSpeed: dir1Unit.freeFlowSpeed,
    performance: {
      degreeOfSaturation: roundTo(combinedDj, 3),
      travelSpeedKmPerHour: roundTo(weightedVt, 2),
      travelTimeHours: roundTo(combinedHours, 4),
      travelTimeMinutes: roundTo(combinedMinutes, 2),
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
