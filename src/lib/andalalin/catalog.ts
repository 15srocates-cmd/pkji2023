import type {
  AndalalinBand,
  AndalalinCategory,
  AndalalinGroup,
  AndalalinGroupId,
  AndalalinType,
  FixedAndalalinType,
  MetricAndalalinType,
  TripAndalalinType,
} from "./types";

export const ANDALALIN_REGULATION = {
  name: "Permenhub PM 17 Tahun 2021",
  fullName: "Penyelenggaraan Analisis Dampak Lalu Lintas",
  url: "https://peraturan.bpk.go.id/Details/284234/permenhub-no-17-tahun-2021",
} as const;

export const ANDALALIN_DOCUMENTS = {
  tinggi: {
    type: "dokumen_andalalin",
    label: "Dokumen Andalalin",
    description:
      "Disusun tenaga ahli bersertifikat Penyusun Andalalin dan diajukan untuk persetujuan.",
  },
  sedang: {
    type: "rekomendasi_teknis",
    label: "Rekomendasi Teknis",
    description:
      "Rekomendasi teknis penanganan dampak lalu lintas yang disusun tenaga ahli bersertifikat.",
  },
  rendah: {
    type: "standar_teknis",
    label: "Standar Teknis",
    description:
      "Pemenuhan standar teknis penanganan dampak lalu lintas dan gambaran umum lokasi.",
  },
} as const;

function band(
  category: AndalalinCategory,
  min: number,
  minInclusive: boolean,
  label: string,
  max?: number
): AndalalinBand {
  return max === undefined
    ? { category, min, minInclusive, label }
    : { category, min, minInclusive, max, label };
}

function fixedType(
  groupId: AndalalinGroupId,
  id: string,
  label: string,
  page: string,
  fixedCategory: AndalalinCategory,
  sizeDescription = "Wajib"
): FixedAndalalinType {
  return { kind: "fixed", id, groupId, label, page, fixedCategory, sizeDescription };
}

function metricType(
  groupId: AndalalinGroupId,
  id: string,
  label: string,
  page: string,
  metricLabel: string,
  unit: string,
  step: number,
  bands: readonly AndalalinBand[]
): MetricAndalalinType {
  return {
    kind: "metric",
    id,
    groupId,
    label,
    page,
    metric: { label: metricLabel, unit, step, bands },
  };
}

function tripType(
  groupId: AndalalinGroupId,
  id: string,
  label: string,
  page: string
): TripAndalalinType {
  return { kind: "trip", id, groupId, label, page };
}

export const ANDALALIN_GROUPS: readonly AndalalinGroup[] = [
  {
    id: "pusat-kegiatan",
    label: "Pusat Kegiatan",
    types: [
      metricType("pusat-kegiatan", "perdagangan", "Perdagangan dan perbelanjaan", "45", "Luas lantai bangunan", "m²", 1, [
        band("tinggi", 3000, false, "> 3.000 m²"),
        band("sedang", 1000, false, "1.001–3.000 m²", 3000),
        band("rendah", 500, true, "500–1.000 m²", 1000),
      ]),
      metricType("pusat-kegiatan", "perkantoran", "Perkantoran", "45", "Luas lantai bangunan", "m²", 1, [
        band("tinggi", 10000, false, "> 10.000 m²"),
        band("sedang", 4000, false, "4.001–10.000 m²", 10000),
        band("rendah", 1000, true, "1.000–4.000 m²", 4000),
      ]),
      metricType("pusat-kegiatan", "industri", "Industri", "45", "Luas lahan", "m²", 1, [
        band("tinggi", 10000, false, "> 10.000 m²"),
        band("sedang", 5000, false, "5.001–10.000 m²", 10000),
        band("rendah", 2500, true, "2.500–5.000 m²", 5000),
      ]),
      metricType("pusat-kegiatan", "pergudangan", "Pergudangan", "45", "Luas lahan", "m²", 1, [
        band("tinggi", 500000, false, "> 500.000 m²"),
        band("sedang", 170000, false, "170.001–500.000 m²", 500000),
        band("rendah", 40000, true, "40.000–170.000 m²", 170000),
      ]),
      fixedType("pusat-kegiatan", "kawasan-pariwisata", "Kawasan pariwisata", "45", "tinggi", "Wajib — kawasan pariwisata"),
      metricType("pusat-kegiatan", "tempat-wisata", "Tempat wisata", "45", "Luas lahan", "ha", 0.1, [
        band("tinggi", 10, false, "> 10 ha"),
        band("sedang", 5, false, "5,0–10,0 ha", 10),
        band("rendah", 1, true, "1,0–5,0 ha", 5),
      ]),
      metricType("pusat-kegiatan", "pendidikan", "Fasilitas pendidikan (sekolah/universitas)", "45–46", "Jumlah siswa", "siswa", 1, [
        band("tinggi", 1500, false, "> 1.500 siswa"),
        band("sedang", 500, true, "500–1.500 siswa", 1500),
      ]),
      metricType("pusat-kegiatan", "rumah-sakit", "Rumah sakit", "46", "Jumlah tempat tidur", "TT", 1, [
        band("tinggi", 700, false, "> 700 TT"),
        band("sedang", 200, false, "201–700 TT", 700),
        band("rendah", 75, true, "75–200 TT", 200),
      ]),
      metricType("pusat-kegiatan", "bank", "Bank", "46", "Luas lantai bangunan", "m²", 1, [
        band("tinggi", 3000, false, "> 3.000 m²"),
        band("sedang", 1000, false, "1.001–3.000 m²", 3000),
        band("rendah", 500, true, "500–1.000 m²", 1000),
      ]),
    ],
  },
  {
    id: "perumahan",
    label: "Perumahan dan Permukiman",
    types: [
      metricType("perumahan", "perumahan-sederhana", "Perumahan sederhana", "46", "Jumlah unit", "unit", 1, [
        band("tinggi", 1000, false, "> 1.000 unit"),
        band("sedang", 400, false, "401–1.000 unit", 1000),
        band("rendah", 150, true, "150–400 unit", 400),
      ]),
      metricType("perumahan", "perumahan-menengah-atas", "Perumahan menengah-atas / townhouse / cluster", "46", "Jumlah unit", "unit", 1, [
        band("tinggi", 500, false, "> 500 unit"),
        band("sedang", 300, false, "301–500 unit", 500),
        band("rendah", 100, true, "100–300 unit", 300),
      ]),
      metricType("perumahan", "rusun-sederhana", "Rumah susun sederhana", "46", "Jumlah unit", "unit", 1, [
        band("sedang", 800, false, "> 800 unit"),
        band("rendah", 150, true, "150–800 unit", 800),
      ]),
      metricType("perumahan", "apartemen", "Apartemen", "46", "Jumlah unit", "unit", 1, [
        band("tinggi", 500, false, "> 500 unit"),
        band("sedang", 300, false, "301–500 unit", 500),
        band("rendah", 50, true, "50–300 unit", 300),
      ]),
    ],
  },
  {
    id: "infrastruktur",
    label: "Infrastruktur",
    types: [
      fixedType("infrastruktur", "akses-jalan-tol", "Akses ke dan dari jalan tol", "46", "tinggi"),
      fixedType("infrastruktur", "pelabuhan-utama", "Pelabuhan utama", "46", "tinggi", "Wajib — melayani angkutan laut dalam negeri dan internasional"),
      fixedType("infrastruktur", "pelabuhan-pengumpul", "Pelabuhan pengumpul", "46", "tinggi", "Wajib — jangkauan pelayanan antarprovinsi"),
      fixedType("infrastruktur", "pelabuhan-pengumpan-regional", "Pelabuhan pengumpan regional", "47", "sedang", "Wajib — jangkauan pelayanan dalam provinsi"),
      fixedType("infrastruktur", "pelabuhan-pengumpan-lokal", "Pelabuhan pengumpan lokal", "47", "sedang", "Wajib — jangkauan pelayanan dalam kabupaten/kota"),
      metricType("infrastruktur", "pelabuhan-khusus", "Pelabuhan khusus", "47", "Luas lahan", "m²", 1, [
        band("tinggi", 100000, false, "> 100.000 m²"),
        band("sedang", 50000, false, "50.001–100.000 m²", 100000),
        band("rendah", 0, true, "≤ 50.000 m²", 50000),
      ]),
      fixedType("infrastruktur", "pelabuhan-sungai-lintas-provinsi", "Pelabuhan sungai/danau/penyeberangan lintas provinsi & antarnegara", "47", "tinggi", "Wajib — sesuai lintas pelayanan"),
      fixedType("infrastruktur", "pelabuhan-sungai-lintas-kabkota", "Pelabuhan sungai/danau/penyeberangan lintas kabupaten/kota", "47", "sedang", "Wajib — sesuai lintas pelayanan"),
      fixedType("infrastruktur", "pelabuhan-sungai-dalam-kabkota", "Pelabuhan sungai/danau/penyeberangan lintas dalam kabupaten/kota", "47", "rendah", "Wajib — sesuai lintas pelayanan"),
      fixedType("infrastruktur", "bandara-primer", "Bandara pengumpul skala pelayanan primer", "47", "tinggi", "Wajib — ≥ 5 juta orang/tahun"),
      fixedType("infrastruktur", "bandara-sekunder", "Bandara pengumpul skala pelayanan sekunder", "47", "tinggi", "Wajib — 1–5 juta orang/tahun"),
      fixedType("infrastruktur", "bandara-tersier", "Bandara pengumpul skala pelayanan tersier", "47", "sedang", "Wajib — 500 ribu–1 juta orang/tahun"),
      fixedType("infrastruktur", "bandara-pengumpan", "Bandara pengumpan (spoke)", "47", "rendah"),
      fixedType("infrastruktur", "terminal-tipe-a", "Terminal penumpang tipe A", "47", "tinggi", "Wajib — AKAP dan lintas batas antarnegara"),
      fixedType("infrastruktur", "terminal-tipe-b", "Terminal penumpang tipe B", "47", "sedang", "Wajib — AKDP dan angkutan kota"),
      fixedType("infrastruktur", "terminal-tipe-c", "Terminal penumpang tipe C", "47", "rendah", "Wajib — angkutan pedesaan"),
      fixedType("infrastruktur", "terminal-barang", "Terminal angkutan barang", "48", "tinggi"),
      fixedType("infrastruktur", "terminal-peti-kemas", "Terminal peti kemas", "48", "tinggi"),
      fixedType("infrastruktur", "stasiun-besar", "Stasiun kereta api kelas besar", "48", "tinggi"),
      fixedType("infrastruktur", "stasiun-sedang", "Stasiun kereta api kelas sedang", "48", "sedang"),
      fixedType("infrastruktur", "stasiun-kecil", "Stasiun kereta api kelas kecil", "48", "rendah"),
      fixedType("infrastruktur", "pool-kendaraan", "Pool kendaraan", "48", "sedang"),
      metricType("infrastruktur", "parkir-umum", "Fasilitas parkir untuk umum", "48", "Jumlah satuan ruang parkir", "SRP", 1, [
        band("tinggi", 300, false, "> 300 SRP"),
        band("sedang", 100, true, "100–300 SRP", 300),
      ]),
    ],
  },
  {
    id: "lainnya",
    label: "Pusat Kegiatan / Permukiman / Infrastruktur Lainnya",
    types: [
      metricType("lainnya", "spbu", "Stasiun pengisian bahan bakar", "48", "Jumlah dispenser", "dispenser", 1, [
        band("tinggi", 6, false, "> 6 dispenser"),
        band("sedang", 2, false, "3–6 dispenser", 6),
        band("rendah", 1, true, "1–2 dispenser", 2),
      ]),
      metricType("lainnya", "hotel", "Hotel", "48", "Jumlah kamar", "kamar", 1, [
        band("tinggi", 300, false, "> 300 kamar"),
        band("sedang", 120, false, "121–300 kamar", 300),
        band("rendah", 75, true, "75–120 kamar", 120),
      ]),
      metricType("lainnya", "gedung-pertemuan", "Gedung pertemuan", "48", "Luas lantai bangunan", "m²", 1, [
        band("tinggi", 3000, false, "> 3.000 m²"),
        band("sedang", 1000, true, "1.000–3.000 m²", 3000),
      ]),
      metricType("lainnya", "restoran", "Restoran", "48", "Jumlah tempat duduk", "tempat duduk", 1, [
        band("sedang", 300, false, "> 300 tempat duduk"),
        band("rendah", 100, true, "100–300 tempat duduk", 300),
      ]),
      metricType("lainnya", "fasilitas-olahraga", "Fasilitas olahraga (indoor/outdoor)", "48", "Luas lahan", "m²", 1, [
        band("tinggi", 20000, false, "> 20.000 m²"),
        band("sedang", 5000, false, "5.001–20.000 m²", 20000),
        band("rendah", 1000, true, "1.000–5.000 m²", 5000),
      ]),
      fixedType("lainnya", "kawasan-tod", "Kawasan TOD (Transit Oriented Development)", "48", "tinggi"),
      metricType("lainnya", "asrama", "Asrama", "48", "Jumlah kamar", "kamar", 1, [
        band("sedang", 700, false, "> 700 kamar"),
        band("rendah", 150, true, "150–700 kamar", 700),
      ]),
      metricType("lainnya", "ruko", "Ruko", "49", "Luas lantai bangunan", "m²", 1, [
        band("sedang", 5000, false, "> 5.000 m²"),
        band("rendah", 2000, true, "2.000–5.000 m²", 5000),
      ]),
      fixedType("lainnya", "flyover", "Jalan layang (flyover)", "49", "tinggi"),
      fixedType("lainnya", "underpass", "Lintas bawah (underpass)", "49", "tinggi"),
      fixedType("lainnya", "terowongan", "Terowongan (tunnel)", "49", "tinggi"),
      fixedType("lainnya", "jembatan", "Jembatan", "49", "tinggi"),
      fixedType("lainnya", "rest-area-a", "Rest area tipe A", "49", "tinggi"),
      fixedType("lainnya", "rest-area-b", "Rest area tipe B", "49", "sedang"),
      fixedType("lainnya", "rest-area-c", "Rest area tipe C", "49", "rendah"),
      tripType("lainnya", "kegiatan-perjalanan", "Kegiatan lain berbasis bangkitan perjalanan", "49–50"),
    ],
  },
];

export function getAndalalinType(typeId: string): AndalalinType | undefined {
  for (const group of ANDALALIN_GROUPS) {
    const found = group.types.find((type) => type.id === typeId);
    if (found) return found;
  }
  return undefined;
}

export function getAndalalinGroup(
  groupId: AndalalinGroupId
): AndalalinGroup | undefined {
  return ANDALALIN_GROUPS.find((group) => group.id === groupId);
}
