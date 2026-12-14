import { describe, expect, it } from "vitest";
import { ANDALALIN_GROUPS } from "./catalog";
import { determineAndalalin, evaluateTripCategory } from "./determine";

function determineCategory(typeId: string, sizeValue: number) {
  const result = determineAndalalin({ typeId, sizeValue });
  return result.status === "wajib" ? result.category : result.status;
}

describe("determineAndalalin — tipe dengan kategori tetap", () => {
  it("menetapkan Kawasan TOD sebagai Bangkitan Tinggi dengan Dokumen Andalalin", () => {
    const result = determineAndalalin({ typeId: "kawasan-tod" });
    expect(result.status).toBe("wajib");
    if (result.status !== "wajib") return;
    expect(result.category).toBe("tinggi");
    expect(result.categoryLabel).toBe("Bangkitan Tinggi");
    expect(result.documentType).toBe("dokumen_andalalin");
    expect(result.documentLabel).toBe("Dokumen Andalalin");
    expect(result.legalBasis).toBe("Lampiran I PM 17/2021, hlm. 48");
  });

  it("menetapkan Pelabuhan pengumpan lokal sebagai Bangkitan Sedang", () => {
    const result = determineAndalalin({ typeId: "pelabuhan-pengumpan-lokal" });
    expect(result.status === "wajib" && result.category).toBe("sedang");
    expect(result.status === "wajib" && result.documentLabel).toBe(
      "Rekomendasi Teknis"
    );
  });
});

describe("determineAndalalin — batas band metrik", () => {
  it("perdagangan: 3000 → sedang, 3001 → tinggi", () => {
    expect(determineCategory("perdagangan", 3000)).toBe("sedang");
    expect(determineCategory("perdagangan", 3001)).toBe("tinggi");
  });

  it("perdagangan: 1001 → sedang, 1000 → rendah, 500 → rendah, 499 → tidak_wajib", () => {
    expect(determineCategory("perdagangan", 1001)).toBe("sedang");
    expect(determineCategory("perdagangan", 1000)).toBe("rendah");
    expect(determineCategory("perdagangan", 500)).toBe("rendah");
    expect(determineCategory("perdagangan", 499)).toBe("tidak_wajib");
  });

  it("ruko tidak punya kategori tinggi", () => {
    expect(determineCategory("ruko", 6000)).toBe("sedang");
    expect(determineCategory("ruko", 5000)).toBe("rendah");
    expect(determineCategory("ruko", 2000)).toBe("rendah");
    expect(determineCategory("ruko", 1999)).toBe("tidak_wajib");
  });

  it("pendidikan memakai batas inklusif 500 dan eksklusif 1500", () => {
    expect(determineCategory("pendidikan", 1500)).toBe("sedang");
    expect(determineCategory("pendidikan", 1501)).toBe("tinggi");
    expect(determineCategory("pendidikan", 499)).toBe("tidak_wajib");
  });

  it("pelabuhan khusus: 50.000 → rendah, 50.001 → sedang, 100.001 → tinggi", () => {
    expect(determineCategory("pelabuhan-khusus", 50000)).toBe("rendah");
    expect(determineCategory("pelabuhan-khusus", 50001)).toBe("sedang");
    expect(determineCategory("pelabuhan-khusus", 100001)).toBe("tinggi");
  });
});

describe("determineAndalalin — kegiatan berbasis bangkitan perjalanan", () => {
  it("evaluateTripCategory memakai OR antara jam sibuk dan harian", () => {
    expect(evaluateTripCategory(1600, 0)).toBe("tinggi");
    expect(evaluateTripCategory(0, 10001)).toBe("tinggi");
    expect(evaluateTripCategory(500, 0)).toBe("sedang");
    expect(evaluateTripCategory(0, 3000)).toBe("sedang");
    expect(evaluateTripCategory(100, 0)).toBe("rendah");
    expect(evaluateTripCategory(0, 700)).toBe("rendah");
    expect(evaluateTripCategory(99, 699)).toBeUndefined();
  });

  it("menetapkan kategori dari satu nilai saja", () => {
    expect(
      determineAndalalin({ typeId: "kegiatan-perjalanan", peakTripsPerHour: 1600 })
    ).toMatchObject({ status: "wajib", category: "tinggi" });
    expect(
      determineAndalalin({ typeId: "kegiatan-perjalanan", dailyTripsPerDay: 10001 })
    ).toMatchObject({ status: "wajib", category: "tinggi" });
  });

  it("peak 99 + daily 699 dan nol semua → tidak_wajib", () => {
    expect(
      determineAndalalin({
        typeId: "kegiatan-perjalanan",
        peakTripsPerHour: 99,
        dailyTripsPerDay: 699,
      }).status
    ).toBe("tidak_wajib");
    expect(
      determineAndalalin({
        typeId: "kegiatan-perjalanan",
        peakTripsPerHour: 0,
        dailyTripsPerDay: 0,
      }).status
    ).toBe("tidak_wajib");
  });
});

describe("determineAndalalin — input tidak valid", () => {
  it("menolak jenis pembangunan tak dikenal", () => {
    expect(determineAndalalin({ typeId: "tidak-ada" })).toEqual({
      status: "tidak_valid",
      reason: "Jenis pembangunan tidak dikenal.",
    });
  });

  it("menolak ukuran yang hilang atau negatif", () => {
    expect(determineAndalalin({ typeId: "perdagangan" }).status).toBe(
      "tidak_valid"
    );
    expect(
      determineAndalalin({ typeId: "perdagangan", sizeValue: -1 }).status
    ).toBe("tidak_valid");
  });

  it("menolak nilai perjalanan negatif dan input perjalanan kosong", () => {
    expect(
      determineAndalalin({
        typeId: "kegiatan-perjalanan",
        peakTripsPerHour: -1,
      }).status
    ).toBe("tidak_valid");
    expect(determineAndalalin({ typeId: "kegiatan-perjalanan" }).status).toBe(
      "tidak_valid"
    );
  });
});

describe("integritas katalog Lampiran I", () => {
  const metricTypes = ANDALALIN_GROUPS.flatMap((group) =>
    group.types.filter((type) => type.kind === "metric")
  );

  it("setiap tipe metrik punya band berurutan tanpa celah", () => {
    expect(metricTypes.length).toBeGreaterThan(0);

    for (const type of metricTypes) {
      const { bands } = type.metric;
      expect(bands.length, `${type.id} tanpa band`).toBeGreaterThan(0);
      expect(bands[0].max, `${type.id} band teratas`).toBeUndefined();
      expect(bands[bands.length - 1].max, `${type.id} band terbawah`).toBeDefined();

      const order = ["tinggi", "sedang", "rendah"] as const;
      const expectedOrder = order.slice(order.indexOf(bands[0].category));
      expect(
        bands.map((band) => band.category),
        `${type.id} urutan kategori`
      ).toEqual(expectedOrder.slice(0, bands.length));

      for (let i = 0; i < bands.length - 1; i += 1) {
        expect(bands[i].minInclusive, `${type.id} band ${i}`).toBe(false);
        expect(bands[i].min, `${type.id} sambungan ${i}`).toBe(
          bands[i + 1].max
        );
      }
    }
  });

  it("memetakan kategori ke dokumen yang tepat", () => {
    const expected = {
      perdagangan: [
        [3001, "dokumen_andalalin"],
        [1500, "rekomendasi_teknis"],
        [700, "standar_teknis"],
      ],
    } as const;

    for (const [value, documentType] of expected.perdagangan) {
      const result = determineAndalalin({ typeId: "perdagangan", sizeValue: value });
      expect(result.status === "wajib" && result.documentType).toBe(documentType);
    }
  });
});
