import { ANDALALIN_DOCUMENTS, getAndalalinType } from "./catalog";
import type {
  AndalalinCategory,
  AndalalinDocumentType,
  AndalalinType,
} from "./types";

export interface AndalalinInput {
  typeId: string;
  sizeValue?: number;
  peakTripsPerHour?: number;
  dailyTripsPerDay?: number;
}

export type AndalalinDetermination =
  | {
      status: "wajib";
      type: AndalalinType;
      category: AndalalinCategory;
      categoryLabel: string;
      documentType: AndalalinDocumentType;
      documentLabel: string;
      matchedRule: string;
      legalBasis: string;
    }
  | {
      status: "tidak_wajib";
      type: AndalalinType;
      reason: string;
      legalBasis: string;
    }
  | {
      status: "tidak_valid";
      type?: AndalalinType;
      reason: string;
    };

const CATEGORY_LABELS: Record<AndalalinCategory, string> = {
  tinggi: "Bangkitan Tinggi",
  sedang: "Bangkitan Sedang",
  rendah: "Bangkitan Rendah",
};

const TRIP_RULES: Record<AndalalinCategory, string> = {
  tinggi: "≥ 1.500 perjalanan/jam atau > 10.000 perjalanan/hari",
  sedang: "≥ 500 perjalanan/jam atau ≥ 3.000 perjalanan/hari",
  rendah: "≥ 100 perjalanan/jam atau ≥ 700 perjalanan/hari",
};

function legalBasisFor(type: AndalalinType): string {
  return `Lampiran I PM 17/2021, hlm. ${type.page}`;
}

function requiredResult(
  type: AndalalinType,
  category: AndalalinCategory,
  matchedRule: string
): AndalalinDetermination {
  const document = ANDALALIN_DOCUMENTS[category];
  return {
    status: "wajib",
    type,
    category,
    categoryLabel: CATEGORY_LABELS[category],
    documentType: document.type,
    documentLabel: document.label,
    matchedRule,
    legalBasis: legalBasisFor(type),
  };
}

export function evaluateTripCategory(
  peakTripsPerHour: number,
  dailyTripsPerDay: number
): AndalalinCategory | undefined {
  if (peakTripsPerHour > 1500 || dailyTripsPerDay > 10000) return "tinggi";
  if (peakTripsPerHour >= 500 || dailyTripsPerDay >= 3000) return "sedang";
  if (peakTripsPerHour >= 100 || dailyTripsPerDay >= 700) return "rendah";
  return undefined;
}

export function determineAndalalin(
  input: AndalalinInput
): AndalalinDetermination {
  const type = getAndalalinType(input.typeId);
  if (!type) {
    return { status: "tidak_valid", reason: "Jenis pembangunan tidak dikenal." };
  }

  if (type.kind === "fixed") {
    return requiredResult(
      type,
      type.fixedCategory,
      "Wajib — kategori ditetapkan langsung oleh Lampiran I"
    );
  }

  if (type.kind === "metric") {
    const value = input.sizeValue;
    if (value === undefined || !Number.isFinite(value) || value < 0) {
      return {
        status: "tidak_valid",
        type,
        reason: "Masukkan ukuran yang valid (≥ 0).",
      };
    }

    const match = type.metric.bands.find((band) => {
      const aboveMin = band.minInclusive ? value >= band.min : value > band.min;
      const belowMax = band.max === undefined || value <= band.max;
      return aboveMin && belowMax;
    });

    if (!match) {
      return {
        status: "tidak_wajib",
        type,
        reason:
          "Nilai berada di bawah ambang minimum yang tercantum pada Lampiran I PM 17/2021.",
        legalBasis: legalBasisFor(type),
      };
    }

    return requiredResult(type, match.category, match.label);
  }

  const peakRaw = input.peakTripsPerHour;
  const dailyRaw = input.dailyTripsPerDay;
  const peakProvided = peakRaw !== undefined && Number.isFinite(peakRaw);
  const dailyProvided = dailyRaw !== undefined && Number.isFinite(dailyRaw);

  if (!peakProvided && !dailyProvided) {
    return {
      status: "tidak_valid",
      type,
      reason: "Isi minimal satu nilai perjalanan.",
    };
  }

  const peak = peakProvided ? peakRaw : 0;
  const daily = dailyProvided ? dailyRaw : 0;

  if (peak < 0 || daily < 0) {
    return {
      status: "tidak_valid",
      type,
      reason: "Nilai perjalanan tidak boleh negatif.",
    };
  }

  const category = evaluateTripCategory(peak, daily);
  if (!category) {
    return {
      status: "tidak_wajib",
      type,
      reason:
        "Nilai perjalanan berada di bawah ambang minimum Lampiran I PM 17/2021.",
      legalBasis: legalBasisFor(type),
    };
  }

  return requiredResult(type, category, TRIP_RULES[category]);
}
