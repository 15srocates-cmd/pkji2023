import type { CalculationStep } from "../types";
import { formatIdInteger, formatIdNumber, roundTo } from "../utils";
import { evaluateIntersectionLos } from "./los";
import {
  computeFactorApproachWidth,
  computeFactorMinorRatio,
  INTERSECTION_TYPE_OPTIONS,
  MAJOR_MEDIAN_OPTIONS,
  UNSIGNALIZED_EMP,
  UNSIGNALIZED_FHS_BASE,
  UNSIGNALIZED_FUK_TABLE,
  UNSIGNALIZED_TABLES_VERIFICATION_STATE,
} from "./tables";
import type {
  UnsignalizedGeometryMeta,
  UnsignalizedIntersectionInput,
  UnsignalizedIntersectionResult,
} from "./types";

const PKJI_DJ_THRESHOLD = 0.85;

export const DEFAULT_UNSIGNALIZED_INPUT: UnsignalizedIntersectionInput = {
  intersectionName: "Simpang Jl. Ahmad Yani – Jl. Melati",
  intersectionType: "322",
  majorApproachWidthM: 3.5,
  minorApproachWidthM: 3.0,
  majorMedian: "tanpa_median",
  citySize: "0_5_to_1_0",
  roadEnvironment: "komersial",
  sideFriction: "sedang",
  majorVolumeMP: 680,
  majorVolumeKS: 95,
  majorVolumeSM: 720,
  majorLeftTurnPct: 12,
  majorRightTurnPct: 14,
  minorVolumeMP: 260,
  minorVolumeKS: 35,
  minorVolumeSM: 380,
  minorLeftTurnPct: 55,
  minorRightTurnPct: 45,
  volumeKTB: 35,
};

export function getUnsignalizedGeometryMeta(
  input: Pick<
    UnsignalizedIntersectionInput,
    "intersectionType" | "majorApproachWidthM" | "minorApproachWidthM"
  >
): UnsignalizedGeometryMeta {
  const option =
    INTERSECTION_TYPE_OPTIONS.find((item) => item.code === input.intersectionType) ??
    INTERSECTION_TYPE_OPTIONS[0];

  const majorW = Math.max(2.0, input.majorApproachWidthM);
  const minorW = Math.max(2.0, input.minorApproachWidthM);

  // Simpang-3 memiliki 2 lengan mayor + 1 lengan minor; Simpang-4 memiliki 2 lengan mayor + 2 lengan minor
  const averageApproachWidthM =
    option.arms === 3 ? (2 * majorW + minorW) / 3 : (majorW + minorW) / 2;

  return {
    code: option.code,
    label: option.label,
    arms: option.arms,
    minorLanes: option.minorLanes,
    majorLanes: option.majorLanes,
    averageApproachWidthM: roundTo(averageApproachWidthM, 2),
  };
}

export function calculateUnsignalizedIntersection(
  input: UnsignalizedIntersectionInput
): UnsignalizedIntersectionResult {
  const warnings: string[] = [];
  const option =
    INTERSECTION_TYPE_OPTIONS.find((item) => item.code === input.intersectionType) ??
    INTERSECTION_TYPE_OPTIONS[0];
  const geometry = getUnsignalizedGeometryMeta(input);

  // Sanitasi arus kendaraan
  const majorMP = Math.max(0, input.majorVolumeMP);
  const majorKS = Math.max(0, input.majorVolumeKS);
  const majorSM = Math.max(0, input.majorVolumeSM);

  const minorMP = Math.max(0, input.minorVolumeMP);
  const minorKS = Math.max(0, input.minorVolumeKS);
  const minorSM = Math.max(0, input.minorVolumeSM);
  const volumeKTB = Math.max(0, input.volumeKTB);

  // Normalisasi persentase belok agar tidak melebihi 100%
  const rawMajorLeft = Math.max(0, Math.min(100, input.majorLeftTurnPct));
  const rawMajorRight = Math.max(0, Math.min(100, input.majorRightTurnPct));
  const majorTurnSum = rawMajorLeft + rawMajorRight;
  const majorLeftPct =
    majorTurnSum > 100 ? (rawMajorLeft / majorTurnSum) * 100 : rawMajorLeft;
  const majorRightPct =
    majorTurnSum > 100 ? (rawMajorRight / majorTurnSum) * 100 : rawMajorRight;
  if (majorTurnSum > 100) {
    warnings.push(
      "Jumlah persentase Belok Kiri + Belok Kanan Jalan Mayor melebihi 100% dan telah dinormalisasi secara proporsional."
    );
  }

  let minorLeftPct = Math.max(0, Math.min(100, input.minorLeftTurnPct));
  let minorRightPct = Math.max(0, Math.min(100, input.minorRightTurnPct));
  if (geometry.arms === 3) {
    // Pada simpang-3, kendaraan dari jalan minor hanya bisa belok kiri atau belok kanan
    const minorSum = minorLeftPct + minorRightPct;
    if (minorSum === 0) {
      minorLeftPct = 50;
      minorRightPct = 50;
    } else if (Math.abs(minorSum - 100) > 0.01) {
      minorLeftPct = (minorLeftPct / minorSum) * 100;
      minorRightPct = 100 - minorLeftPct;
    }
  } else if (minorLeftPct + minorRightPct > 100) {
    const minorSum = minorLeftPct + minorRightPct;
    minorLeftPct = (minorLeftPct / minorSum) * 100;
    minorRightPct = (minorRightPct / minorSum) * 100;
    warnings.push(
      "Jumlah persentase Belok Kiri + Belok Kanan Jalan Minor melebihi 100% dan telah dinormalisasi secara proporsional."
    );
  }

  // 1. Konversi Arus ke SMP/jam & Rasio Gerakan
  const majorVehicles = majorMP + majorKS + majorSM;
  const minorVehicles = minorMP + minorKS + minorSM;
  const totalMotorizedVehicles = majorVehicles + minorVehicles;

  const majorFlowSmp =
    majorMP * UNSIGNALIZED_EMP.MP +
    majorKS * UNSIGNALIZED_EMP.KS +
    majorSM * UNSIGNALIZED_EMP.SM;
  const minorFlowSmp =
    minorMP * UNSIGNALIZED_EMP.MP +
    minorKS * UNSIGNALIZED_EMP.KS +
    minorSM * UNSIGNALIZED_EMP.SM;
  const totalFlowSmp = majorFlowSmp + minorFlowSmp;

  const leftTurnFlowSmp =
    majorFlowSmp * (majorLeftPct / 100) + minorFlowSmp * (minorLeftPct / 100);
  const rightTurnFlowSmp =
    majorFlowSmp * (majorRightPct / 100) + minorFlowSmp * (minorRightPct / 100);

  const ratioLeftTurn = totalFlowSmp > 0 ? leftTurnFlowSmp / totalFlowSmp : 0;
  const ratioRightTurn = totalFlowSmp > 0 ? rightTurnFlowSmp / totalFlowSmp : 0;
  const ratioTurningTotal = Math.min(1, ratioLeftTurn + ratioRightTurn);
  const ratioMinorFlow = totalFlowSmp > 0 ? minorFlowSmp / totalFlowSmp : 0;
  const ratioKtb =
    totalMotorizedVehicles > 0 ? volumeKTB / totalMotorizedVehicles : 0;

  // 2. Kapasitas Simpang Tak Bersinyal (C)
  const c0 = option.c0;
  const fLP = computeFactorApproachWidth(
    option.code,
    geometry.averageApproachWidthM
  );
  const medianOption =
    MAJOR_MEDIAN_OPTIONS.find((item) => item.value === input.majorMedian) ??
    MAJOR_MEDIAN_OPTIONS[0];
  const fM = medianOption.factor;
  const fUK = UNSIGNALIZED_FUK_TABLE[input.citySize];

  // Faktor hambatan samping & KTB
  const fhsBase = UNSIGNALIZED_FHS_BASE[input.roadEnvironment][input.sideFriction];
  const fHS = Math.max(0.5, fhsBase * (1 - Math.min(0.4, ratioKtb)));

  const fBKi = 0.84 + 1.61 * ratioLeftTurn;
  const fBKa = geometry.arms === 3 ? 1.09 - 0.922 * ratioRightTurn : 1.0;
  const fRmi = computeFactorMinorRatio(option.code, ratioMinorFlow);

  const capacityValue = c0 * fLP * fM * fUK * fHS * fBKi * fBKa * fRmi;

  // 3. Derajat Kejenuhan (DJ)
  const degreeOfSaturation =
    capacityValue > 0 ? totalFlowSmp / capacityValue : 0;

  // 4. Tundaan Lalu Lintas (TLL), Tundaan Geometrik (TG), & Tundaan Total (T)
  const effectiveDjForDelay = Math.min(degreeOfSaturation, 1.25);
  if (degreeOfSaturation >= 1.0) {
    warnings.push(
      `Simpang mengalami kondisi lewat jenuh (DJ = ${formatIdNumber(degreeOfSaturation, 2)} ≥ 1,00). Nilai tundaan & peluang antrian sangat tinggi dan menunjukkan perlunya rekayasa/APILL.`
    );
  }

  const trafficDelaySecPerSmp =
    effectiveDjForDelay <= 0.6
      ? 2 + 8.2078 * effectiveDjForDelay - (1 - effectiveDjForDelay) * 2
      : 1.0504 / (0.2742 - 0.2042 * effectiveDjForDelay) -
        (1 - effectiveDjForDelay) * 2;

  const majorTrafficDelaySecPerSmp =
    effectiveDjForDelay <= 0.6
      ? 1.8 + 5.8234 * effectiveDjForDelay - (1 - effectiveDjForDelay) * 1.8
      : 1.05034 / (0.346 - 0.246 * effectiveDjForDelay) -
        (1 - effectiveDjForDelay) * 1.8;

  const minorTrafficDelaySecPerSmp =
    minorFlowSmp > 0
      ? Math.max(
          trafficDelaySecPerSmp,
          (totalFlowSmp * trafficDelaySecPerSmp -
            majorFlowSmp * majorTrafficDelaySecPerSmp) /
            minorFlowSmp
        )
      : 0;

  const geometricDelaySecPerSmp =
    degreeOfSaturation < 1.0
      ? (1 - degreeOfSaturation) *
          (6 * ratioTurningTotal + 3 * (1 - ratioTurningTotal)) +
        4 * degreeOfSaturation
      : 4.0;

  const totalDelaySecPerSmp = trafficDelaySecPerSmp + geometricDelaySecPerSmp;

  // 5. Peluang Antrian (PA, %)
  const djForQueue = Math.min(degreeOfSaturation, 1.3);
  const queueProbabilityLowerPct = Math.max(
    0,
    9.02 * djForQueue +
      20.66 * Math.pow(djForQueue, 2) +
      10.49 * Math.pow(djForQueue, 3)
  );
  const queueProbabilityUpperPct = Math.max(
    queueProbabilityLowerPct,
    47.71 * djForQueue -
      24.68 * Math.pow(djForQueue, 2) +
      56.47 * Math.pow(djForQueue, 3)
  );

  // 6. Status PKJI & LOS Tundaan
  const meetsPkjiThreshold = degreeOfSaturation <= PKJI_DJ_THRESHOLD;
  const pkjiStatus = meetsPkjiThreshold
    ? {
        meetsPkjiThreshold: true,
        thresholdDj: PKJI_DJ_THRESHOLD,
        label: "Memenuhi Batas Ideal PKJI (DJ ≤ 0,85)",
        recommendation:
          "Kinerja simpang tak bersinyal masih stabil dalam batas yang disarankan PKJI 2023.",
      }
    : {
        meetsPkjiThreshold: false,
        thresholdDj: PKJI_DJ_THRESHOLD,
        label: "Melebihi Batas Ideal PKJI (DJ > 0,85)",
        recommendation:
          "Pertimbangkan pelebaran pendekat, pengaturan larangan belok kanan, pemasangan bundaran, atau peningkatan menjadi Simpang APILL.",
      };

  const los = evaluateIntersectionLos(totalDelaySecPerSmp);

  // 7. Langkah Perhitungan Step-by-Step
  const steps: CalculationStep[] = [
    {
      id: "unsig-flow",
      order: 1,
      title: "Arus Total Simpang & Rasio Gerakan",
      symbol: "q_TOT",
      formula: "q_TOT = q_mayor + q_minor;  R_mi = q_minor / q_TOT",
      substitution: `${formatIdNumber(majorFlowSmp, 1)} + ${formatIdNumber(minorFlowSmp, 1)} = ${formatIdNumber(totalFlowSmp, 1)} SMP/jam (R_BKi=${formatIdNumber(ratioLeftTurn, 2)}, R_BKa=${formatIdNumber(ratioRightTurn, 2)}, R_mi=${formatIdNumber(ratioMinorFlow, 2)}, R_KTB=${formatIdNumber(ratioKtb, 3)})`,
      result: formatIdNumber(totalFlowSmp, 1),
      unit: "SMP/jam",
      tableRef: "EMP Simpang Tak Bersinyal: MP=1,00; KS=1,30; SM=0,50 (Draft)",
    },
    {
      id: "unsig-geometry",
      order: 2,
      title: "Lebar Pendekat Rata-Rata & Faktor F_LP",
      symbol: "L_R & F_LP",
      formula:
        geometry.arms === 3
          ? "L_R = (2 × L_mayor + L_minor) / 3"
          : "L_R = (L_mayor + L_minor) / 2",
      substitution: `L_R = ${formatIdNumber(geometry.averageApproachWidthM, 2)} m → F_LP (${option.code}) = ${formatIdNumber(fLP, 3)}`,
      result: formatIdNumber(fLP, 3),
      unit: "(faktor)",
      tableRef: "Persamaan Faktor Lebar Pendekat Simpang (PKJI 2023 — Draft)",
    },
    {
      id: "unsig-capacity",
      order: 3,
      title: "Perhitungan Kapasitas Simpang Tak Bersinyal",
      symbol: "C",
      formula: "C = C₀ × F_LP × F_M × F_UK × F_HS × F_BKi × F_BKa × F_Rmi",
      substitution: `${formatIdInteger(c0)} × ${formatIdNumber(fLP, 3)} × ${formatIdNumber(fM, 2)} × ${formatIdNumber(fUK, 2)} × ${formatIdNumber(fHS, 3)} × ${formatIdNumber(fBKi, 3)} × ${formatIdNumber(fBKa, 3)} × ${formatIdNumber(fRmi, 3)}`,
      result: formatIdNumber(capacityValue, 1),
      unit: "SMP/jam",
      tableRef: `Tipe Simpang ${option.code} (C₀ = ${formatIdInteger(c0)} SMP/jam — Draft)`,
    },
    {
      id: "unsig-dj",
      order: 4,
      title: "Perhitungan Derajat Kejenuhan Simpang",
      symbol: "D_J",
      formula: "D_J = q_TOT / C",
      substitution: `${formatIdNumber(totalFlowSmp, 1)} / ${formatIdNumber(capacityValue, 1)}`,
      result: formatIdNumber(degreeOfSaturation, 2),
      unit: "(rasio)",
      notes: pkjiStatus.label,
    },
    {
      id: "unsig-delay",
      order: 5,
      title: "Tundaan Lalu Lintas, Tundaan Geometrik & Tundaan Total",
      symbol: "T",
      formula: "T = T_LL + T_G",
      substitution: `${formatIdNumber(trafficDelaySecPerSmp, 2)} + ${formatIdNumber(geometricDelaySecPerSmp, 2)} (T_LLma=${formatIdNumber(majorTrafficDelaySecPerSmp, 2)}, T_LLmi=${formatIdNumber(minorTrafficDelaySecPerSmp, 2)})`,
      result: formatIdNumber(totalDelaySecPerSmp, 2),
      unit: "det/SMP",
      tableRef: "Kurva Tundaan Simpang Tak Bersinyal (PKJI 2023 — Draft)",
    },
    {
      id: "unsig-queue",
      order: 6,
      title: "Estimasi Rentang Peluang Antrian",
      symbol: "P_A",
      formula: "P_A = f_bawah(D_J) s.d. f_atas(D_J)",
      substitution: `D_J = ${formatIdNumber(degreeOfSaturation, 2)} → ${formatIdNumber(queueProbabilityLowerPct, 1)}% s.d. ${formatIdNumber(queueProbabilityUpperPct, 1)}%`,
      result: `${formatIdNumber(queueProbabilityLowerPct, 0)}–${formatIdNumber(queueProbabilityUpperPct, 0)}`,
      unit: "%",
      tableRef: "Kurva Peluang Antrian Simpang Tak Bersinyal (PKJI 2023 — Draft)",
    },
  ];

  return {
    verificationState: UNSIGNALIZED_TABLES_VERIFICATION_STATE,
    geometry,
    traffic: {
      empMP: UNSIGNALIZED_EMP.MP,
      empKS: UNSIGNALIZED_EMP.KS,
      empSM: UNSIGNALIZED_EMP.SM,
      majorVehicles,
      minorVehicles,
      totalMotorizedVehicles,
      majorFlowSmp: roundTo(majorFlowSmp, 2),
      minorFlowSmp: roundTo(minorFlowSmp, 2),
      totalFlowSmp: roundTo(totalFlowSmp, 2),
      leftTurnFlowSmp: roundTo(leftTurnFlowSmp, 2),
      rightTurnFlowSmp: roundTo(rightTurnFlowSmp, 2),
      ratioLeftTurn: roundTo(ratioLeftTurn, 4),
      ratioRightTurn: roundTo(ratioRightTurn, 4),
      ratioTurningTotal: roundTo(ratioTurningTotal, 4),
      ratioMinorFlow: roundTo(ratioMinorFlow, 4),
      ratioKtb: roundTo(ratioKtb, 4),
    },
    capacity: {
      c0,
      fLP: roundTo(fLP, 4),
      fM: roundTo(fM, 4),
      fUK: roundTo(fUK, 4),
      fHS: roundTo(fHS, 4),
      fBKi: roundTo(fBKi, 4),
      fBKa: roundTo(fBKa, 4),
      fRmi: roundTo(fRmi, 4),
      valueSmpPerHour: roundTo(capacityValue, 2),
    },
    performance: {
      degreeOfSaturation: roundTo(degreeOfSaturation, 3),
      trafficDelaySecPerSmp: roundTo(trafficDelaySecPerSmp, 2),
      majorTrafficDelaySecPerSmp: roundTo(majorTrafficDelaySecPerSmp, 2),
      minorTrafficDelaySecPerSmp: roundTo(minorTrafficDelaySecPerSmp, 2),
      geometricDelaySecPerSmp: roundTo(geometricDelaySecPerSmp, 2),
      totalDelaySecPerSmp: roundTo(totalDelaySecPerSmp, 2),
      queueProbabilityLowerPct: roundTo(queueProbabilityLowerPct, 1),
      queueProbabilityUpperPct: roundTo(queueProbabilityUpperPct, 1),
      pkjiStatus,
      los,
    },
    warnings,
    steps,
  };
}
