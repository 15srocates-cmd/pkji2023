import { describe, expect, it } from "vitest";
import {
  calculateUnsignalizedIntersection,
  DEFAULT_UNSIGNALIZED_INPUT,
} from "./calculate";

describe("calculateUnsignalizedIntersection (PKJI 2023 Engine)", () => {
  it("menghitung kapasitas, DJ, tundaan total, peluang antrian, dan 6 langkah untuk simpang-3 (322)", () => {
    const res = calculateUnsignalizedIntersection(DEFAULT_UNSIGNALIZED_INPUT);

    expect(res.geometry.code).toBe("322");
    expect(res.geometry.arms).toBe(3);
    expect(res.capacity.c0).toBe(2700);
    expect(res.capacity.valueSmpPerHour).toBeGreaterThan(0);
    expect(res.performance.degreeOfSaturation).toBeCloseTo(
      res.traffic.totalFlowSmp / res.capacity.valueSmpPerHour,
      2
    );
    expect(res.performance.totalDelaySecPerSmp).toBeCloseTo(
      res.performance.trafficDelaySecPerSmp +
        res.performance.geometricDelaySecPerSmp,
      2
    );
    expect(res.performance.queueProbabilityUpperPct).toBeGreaterThanOrEqual(
      res.performance.queueProbabilityLowerPct
    );
    expect(res.steps).toHaveLength(6);
  });

  it("menetapkan FBKa = 1.0 untuk simpang-4 (422) dan meningkatkan kapasitas saat ada median lebar", () => {
    const noMedian = calculateUnsignalizedIntersection({
      ...DEFAULT_UNSIGNALIZED_INPUT,
      intersectionType: "422",
      majorMedian: "tanpa_median",
    });

    const wideMedian = calculateUnsignalizedIntersection({
      ...DEFAULT_UNSIGNALIZED_INPUT,
      intersectionType: "422",
      majorMedian: "median_lebar",
    });

    expect(noMedian.geometry.arms).toBe(4);
    expect(noMedian.capacity.fBKa).toBe(1);
    expect(wideMedian.capacity.fM).toBe(1.2);
    expect(wideMedian.capacity.valueSmpPerHour).toBeGreaterThan(
      noMedian.capacity.valueSmpPerHour
    );
  });

  it("memberikan peringatan dan status melebihi ambang ketika arus lewat jenuh", () => {
    const overloaded = calculateUnsignalizedIntersection({
      ...DEFAULT_UNSIGNALIZED_INPUT,
      majorVolumeMP: 2200,
      majorVolumeKS: 300,
      majorVolumeSM: 1800,
      minorVolumeMP: 900,
    });

    expect(overloaded.performance.degreeOfSaturation).toBeGreaterThan(1.0);
    expect(overloaded.performance.pkjiStatus.meetsPkjiThreshold).toBe(false);
    expect(overloaded.warnings.length).toBeGreaterThan(0);
  });
});
