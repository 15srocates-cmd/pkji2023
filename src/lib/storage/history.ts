import type { UrbanRoadInput, UrbanRoadResult } from "@/lib/pkji2023";

export interface SavedUrbanCalculation {
  id: string;
  savedAt: string;
  input: UrbanRoadInput;
  summary: {
    roadType: UrbanRoadInput["roadType"];
    totalFlowSmp: number;
    capacitySmp: number;
    dj: number;
    vtKmH: number;
    losGrade: UrbanRoadResult["performance"]["los"]["grade"];
  };
}

export interface HistoryExportPayload {
  schema: "pkji-studio.urban-road-history.v1";
  exportedAt: string;
  items: SavedUrbanCalculation[];
}

const STORAGE_KEY = "pkji-studio:urban-road:history:v1";
const MAX_ITEMS = 50;

const EMPTY_HISTORY: SavedUrbanCalculation[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedSnapshot: SavedUrbanCalculation[] = EMPTY_HISTORY;

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeUrbanHistory(listener: () => void): () => void {
  listeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      cachedRaw = null;
      listener();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

export function getUrbanHistoryServerSnapshot(): SavedUrbanCalculation[] {
  return EMPTY_HISTORY;
}

export function getUrbanHistorySnapshot(): SavedUrbanCalculation[] {
  if (typeof window === "undefined") return EMPTY_HISTORY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = EMPTY_HISTORY;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedSnapshot = Array.isArray(parsed)
      ? (parsed as SavedUrbanCalculation[])
      : EMPTY_HISTORY;
    return cachedSnapshot;
  } catch {
    return EMPTY_HISTORY;
  }
}

export function persistUrbanHistory(items: SavedUrbanCalculation[]): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = items.slice(0, MAX_ITEMS);
    const raw = JSON.stringify(trimmed);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedSnapshot = trimmed;
    emitChange();
  } catch {
    // Abaikan jika kuota localStorage penuh
  }
}

export function createSavedUrbanCalculation(
  input: UrbanRoadInput,
  result: UrbanRoadResult
): SavedUrbanCalculation {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `calc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id,
    savedAt: new Date().toISOString(),
    input: { ...input },
    summary: {
      roadType: input.roadType,
      totalFlowSmp: result.traffic.totalFlowSmp,
      capacitySmp: result.capacity.valueSmpPerHour,
      dj: result.performance.degreeOfSaturation,
      vtKmH: result.performance.travelSpeedKmPerHour,
      losGrade: result.performance.los.grade,
    },
  };
}

export function buildHistoryExportJson(items: SavedUrbanCalculation[]): string {
  const payload: HistoryExportPayload = {
    schema: "pkji-studio.urban-road-history.v1",
    exportedAt: new Date().toISOString(),
    items,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseHistoryImportJson(
  jsonText: string
): SavedUrbanCalculation[] {
  const parsed = JSON.parse(jsonText) as Partial<HistoryExportPayload>;
  if (
    parsed.schema !== "pkji-studio.urban-road-history.v1" ||
    !Array.isArray(parsed.items)
  ) {
    throw new Error(
      "Format file JSON tidak dikenali. Pastikan file berasal dari fitur ekspor Andalalin Studio."
    );
  }

  return parsed.items.filter(
    (item): item is SavedUrbanCalculation =>
      Boolean(item && typeof item.id === "string" && item.input && item.summary)
  );
}
