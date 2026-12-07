import { describe, expect, it } from "vitest";
import {
  calculateInterurbanRoad,
  DEFAULT_INTERURBAN_ROAD_INPUT,
} from "./calculate";

describe("calculateInterurbanRoad (PKJI 2023 Engine — Per Arah & Ruas)", () => {
  it("menghitung pemisah arah (PA) & interpolasi FCPA otomatis dari volume Arah 1 & Arah 2 pada 2/2-TT", () => {
    const res = calculateInterurbanRoad({
      ...DEFAULT_INTERURBAN_ROAD_INPUT,
      roadType: "2/2-TT",
      volumeMode: "per_arah",
      direction1Volume: { mp: 400, ks: 100, bb: 20, tb: 60, sm: 320 }, // 900 (60%)
      direction2Volume: { mp: 260, ks: 70, bb: 15, tb: 35, sm: 220 }, // 600 (40%)
    });

    expect(res.directionalSplitInfo.source).toBe("volume_otomatis");
    expect(res.directionalSplitInfo.direction1Pct).toBeCloseTo(60, 1);
    expect(res.capacity.fcPA).toBeCloseTo(0.94, 3);
    expect(res.traffic.totalVehiclesPerHour).toBe(1500);
    expect(res.directions).toHaveLength(2);
    expect(res.steps).toHaveLength(6);
  });

  it("meningkatkan EMP truk besar dan menurunkan C0 & VB pada alinyemen pegunungan", () => {
    const datar = calculateInterurbanRoad({
      ...DEFAULT_INTERURBAN_ROAD_INPUT,
      terrain: "datar",
    });
    const gunung = calculateInterurbanRoad({
      ...DEFAULT_INTERURBAN_ROAD_INPUT,
      terrain: "gunung",
    });

    expect(gunung.traffic.empTB).toBeGreaterThan(datar.traffic.empTB);
    expect(gunung.capacity.c0Total).toBeLessThan(datar.capacity.c0Total);
    expect(gunung.freeFlowSpeed.valueKmPerHour).toBeLessThan(
      datar.freeFlowSpeed.valueKmPerHour
    );
    expect(gunung.performance.degreeOfSaturation).toBeGreaterThan(
      datar.performance.degreeOfSaturation
    );
  });

  it("menghitung EMP & kinerja secara independen per arah pada jalan terbagi 4/2-T", () => {
    const divided = calculateInterurbanRoad({
      ...DEFAULT_INTERURBAN_ROAD_INPUT,
      roadType: "4/2-T",
      laneOrCarriagewayWidthM: 3.5,
      volumeMode: "per_arah",
      // Arah 1 arus tinggi (>= 2250 kend/jam -> tier 2)
      direction1Volume: { mp: 1400, ks: 300, bb: 80, tb: 180, sm: 500 },
      // Arah 2 arus rendah (< 1250 kend/jam -> tier 0)
      direction2Volume: { mp: 400, ks: 80, bb: 20, tb: 50, sm: 200 },
    });

    const [arah1, arah2] = divided.directions;
    expect(arah1.capacity.fcPA).toBe(1);
    expect(arah1.capacity.c0Total).toBe(3800);
    expect(arah1.traffic.empTB).not.toBe(arah2.traffic.empTB);
    expect(arah1.performance.degreeOfSaturation).toBeGreaterThan(
      arah2.performance.degreeOfSaturation
    );
    expect(divided.criticalDirectionLabel).toBe(arah1.label);
  });
});
