import { describe, expect, it } from "vitest";
import { interpolateLinear } from "../utils";
import { calculateUrbanRoad, DEFAULT_URBAN_ROAD_INPUT } from "./calculate";

describe("interpolateLinear", () => {
  const points = [
    { x: 5, y: 0.56 },
    { x: 6, y: 0.87 },
    { x: 7, y: 1.0 },
  ];

  it("mengembalikan nilai eksak pada titik tabel", () => {
    expect(interpolateLinear(6, points)).toEqual({ value: 0.87, clamped: false });
  });

  it("melakukan interpolasi linier di antara dua titik", () => {
    const result = interpolateLinear(6.5, points);
    expect(result.clamped).toBe(false);
    expect(result.value).toBeCloseTo(0.935, 5);
  });

  it("melakukan clamp pada nilai di luar rentang tabel", () => {
    expect(interpolateLinear(4, points)).toEqual({ value: 0.56, clamped: true });
    expect(interpolateLinear(9, points)).toEqual({ value: 1.0, clamped: true });
  });
});

describe("calculateUrbanRoad (PKJI 2023 Engine — Per Arah & Ruas)", () => {
  it("menghitung pemisah arah (PA) & interpolasi FCPA otomatis dari volume Arah 1 & Arah 2 pada 2/2-TT", () => {
    const result = calculateUrbanRoad({
      ...DEFAULT_URBAN_ROAD_INPUT,
      roadType: "2/2-TT",
      volumeMode: "per_arah",
      direction1Volume: { mp: 620, ks: 100, sm: 520 }, // 1240 kend/jam (62%)
      direction2Volume: { mp: 380, ks: 60, sm: 320 }, // 760 kend/jam (38%)
    });

    expect(result.directionalSplitInfo.source).toBe("volume_otomatis");
    expect(result.directionalSplitInfo.direction1Pct).toBeCloseTo(62, 1);
    expect(result.directionalSplitInfo.direction2Pct).toBeCloseTo(38, 1);
    // Interpolasi linier 62% antara 60% (0.94) dan 65% (0.91) => 0.928
    expect(result.capacity.fcPA).toBeCloseTo(0.928, 3);
    expect(result.traffic.totalVehiclesPerHour).toBe(2000);
    expect(result.directions).toHaveLength(2);
    expect(result.steps).toHaveLength(6);
  });

  it("menghitung EMP, kapasitas, dan kinerja secara independen per arah pada jalan terbagi 4/2-T", () => {
    const divided = calculateUrbanRoad({
      ...DEFAULT_URBAN_ROAD_INPUT,
      roadType: "4/2-T",
      laneOrCarriagewayWidthM: 3.5,
      volumeMode: "per_arah",
      // Arah 1 padat (>= 1050 kend/jam => EMP KS=1.2, SM=0.25)
      direction1Volume: { mp: 900, ks: 150, sm: 600 },
      // Arah 2 sepi (< 1050 kend/jam => EMP KS=1.3, SM=0.40)
      direction2Volume: { mp: 300, ks: 50, sm: 200 },
    });

    expect(divided.directions).toHaveLength(2);
    const [arah1, arah2] = divided.directions;

    expect(arah1.capacity.fcPA).toBe(1);
    expect(arah2.capacity.fcPA).toBe(1);
    expect(arah1.capacity.c0Total).toBe(3300);
    expect(arah1.traffic.empKS).toBe(1.2);
    expect(arah1.traffic.empSM).toBe(0.25);
    expect(arah2.traffic.empKS).toBe(1.3);
    expect(arah2.traffic.empSM).toBe(0.4);
    expect(arah1.performance.degreeOfSaturation).toBeGreaterThan(
      arah2.performance.degreeOfSaturation
    );
    expect(divided.criticalDirectionLabel).toBe(arah1.label);
    expect(divided.capacity.valueSmpPerHour).toBeCloseTo(
      arah1.capacity.valueSmpPerHour + arah2.capacity.valueSmpPerHour,
      1
    );
  });

  it("mendukung mode input total_ruas dan jalan satu arah 2/1", () => {
    const oneWay = calculateUrbanRoad({
      ...DEFAULT_URBAN_ROAD_INPUT,
      roadType: "2/1",
      laneOrCarriagewayWidthM: 3.5,
      volumeMode: "total_ruas",
      volumeMP: 700,
      volumeKS: 100,
      volumeSM: 600,
    });

    expect(oneWay.geometry.isOneWay).toBe(true);
    expect(oneWay.directionalSplitInfo.source).toBe("satu_arah");
    expect(oneWay.capacity.fcPA).toBe(1);
    expect(oneWay.directions).toHaveLength(1);
  });

  it("menandai status melebihi ambang PKJI ketika DJ > 0.85 dan LOS F ketika DJ > 1.0", () => {
    const congested = calculateUrbanRoad({
      ...DEFAULT_URBAN_ROAD_INPUT,
      volumeMode: "total_ruas",
      volumeMP: 2400,
      volumeKS: 350,
      volumeSM: 1800,
    });

    expect(congested.performance.degreeOfSaturation).toBeGreaterThan(1.0);
    expect(congested.performance.pkjiStatus.meetsPkjiThreshold).toBe(false);
    expect(congested.performance.los.grade).toBe("F");
    expect(congested.warnings.length).toBeGreaterThan(0);
  });
});
