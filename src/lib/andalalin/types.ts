export type AndalalinCategory = "tinggi" | "sedang" | "rendah";

export type AndalalinDocumentType =
  | "dokumen_andalalin"
  | "rekomendasi_teknis"
  | "standar_teknis";

export type AndalalinGroupId =
  | "pusat-kegiatan"
  | "perumahan"
  | "infrastruktur"
  | "lainnya";

export interface AndalalinBand {
  category: AndalalinCategory;
  min: number;
  /** true = nilai >= min; false = nilai > min */
  minInclusive: boolean;
  /** Batas atas inklusif; undefined = tanpa batas. */
  max?: number;
  /** Label siap tampil, sudah memuat satuan. */
  label: string;
}

export interface AndalalinMetric {
  label: string;
  unit: string;
  step: number;
  bands: readonly AndalalinBand[];
}

interface AndalalinTypeBase {
  id: string;
  groupId: AndalalinGroupId;
  label: string;
  /** Halaman Lampiran I, mis. "45" atau "45–46". */
  page: string;
}

export interface FixedAndalalinType extends AndalalinTypeBase {
  kind: "fixed";
  fixedCategory: AndalalinCategory;
  sizeDescription: string;
}

export interface MetricAndalalinType extends AndalalinTypeBase {
  kind: "metric";
  metric: AndalalinMetric;
}

export interface TripAndalalinType extends AndalalinTypeBase {
  kind: "trip";
}

export type AndalalinType =
  | FixedAndalalinType
  | MetricAndalalinType
  | TripAndalalinType;

export interface AndalalinGroup {
  id: AndalalinGroupId;
  label: string;
  types: readonly AndalalinType[];
}
