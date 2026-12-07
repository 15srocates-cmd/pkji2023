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

describe("calculateUrbanRoad (PKJI 2023 Engine)", () => {
  it("menghitung kapasitas, DJ, VB, VT, waktu tempuh, dan 6 langkah untuk 2/2-TT", () => {
    const result = calculateUrbanRoad(DEFAULT_URBAN_ROAD_INPUT);

    expect(result.geometry.roadType).toBe("2/2-TT");
    expect(result.geometry.isDivided).toBe(false);
    expect(result.traffic.totalVehiclesPerHour).toBe(1920);
    expect(result.traffic.totalFlowSmp).toBeGreaterThan(0);
    expect(result.capacity.c0Total).toBe(2900);
    expect(result.capacity.valueSmpPerHour).toBeGreaterThan(0);
    expect(result.performance.degreeOfSaturation).toBeCloseTo(
      result.traffic.totalFlowSmp / result.capacity.valueSmpPerHour,
      2
    );
    expect(result.freeFlowSpeed.valueKmPerHour).toBeGreaterThan(
      result.performance.travelSpeedKmPerHour
    );
    expect(result.steps).toHaveLength(6);
  });

  it("mengabaikan pemisah arah (FCPA = 1.0) untuk jalan terbagi 4/2-T dan satu arah 2/1", () => {
    const divided = calculateUrbanRoad({
      ...DEFAULT_URBAN_ROAD_INPUT,
      roadType: "4/2-T",
      laneOrCarriagewayWidthM: 3.5,
      directionalSplit: "70-30",
    });

    expect(divided.capacity.fcPA).toBe(1);
    expect(divided.capacity.c0Total).toBe(3300);

    const oneWay = calculateUrbanRoad({
      ...DEFAULT_URBAN_ROAD_INPUT,
      roadType: "2/1",
      laneOrCarriagewayWidthM: 3.5,
      directionalSplit: "70-30",
    });

    expect(oneWay.capacity.fcPA).toBe(1);
    expect(oneWay.geometry.isOneWay).toBe(true);
    expect(oneWay.capacity.c0Total).toBe(3300);
  });

  it("menandai status melebihi ambang PKJI ketika DJ > 0.85 dan LOS F ketika DJ > 1.0", () => {
    const congested = calculateUrbanRoad({
      ...DEFAULT_URBAN_ROAD_INPUT,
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
