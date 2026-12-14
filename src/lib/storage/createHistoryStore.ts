export interface SavedCalculationRecord<TInput, TSummary> {
  id: string;
  savedAt: string;
  input: TInput;
  summary: TSummary;
}

export interface GenericHistoryExportPayload<TInput, TSummary> {
  schema: string;
  exportedAt: string;
  items: SavedCalculationRecord<TInput, TSummary>[];
}

export function createLocalHistoryStore<TInput, TSummary>(options: {
  storageKey: string;
  schema: string;
  maxItems?: number;
}) {
  const { storageKey, schema, maxItems = 50 } = options;

  const EMPTY: SavedCalculationRecord<TInput, TSummary>[] = [];
  const listeners = new Set<() => void>();
  let cachedRaw: string | null = null;
  let cachedSnapshot: SavedCalculationRecord<TInput, TSummary>[] = EMPTY;

  function emitChange() {
    for (const listener of listeners) {
      listener();
    }
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === storageKey) {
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

  function getServerSnapshot(): SavedCalculationRecord<TInput, TSummary>[] {
    return EMPTY;
  }

  function getSnapshot(): SavedCalculationRecord<TInput, TSummary>[] {
    if (typeof window === "undefined") return EMPTY;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw === cachedRaw) {
        return cachedSnapshot;
      }
      cachedRaw = raw;
      if (!raw) {
        cachedSnapshot = EMPTY;
        return cachedSnapshot;
      }
      const parsed = JSON.parse(raw) as unknown;
      cachedSnapshot = Array.isArray(parsed)
        ? (parsed as SavedCalculationRecord<TInput, TSummary>[])
        : EMPTY;
      return cachedSnapshot;
    } catch {
      return EMPTY;
    }
  }

  function persist(items: SavedCalculationRecord<TInput, TSummary>[]): void {
    if (typeof window === "undefined") return;
    try {
      const trimmed = items.slice(0, maxItems);
      const raw = JSON.stringify(trimmed);
      window.localStorage.setItem(storageKey, raw);
      cachedRaw = raw;
      cachedSnapshot = trimmed;
      emitChange();
    } catch {
      // Abaikan jika kuota localStorage penuh
    }
  }

  function createRecord(
    input: TInput,
    summary: TSummary
  ): SavedCalculationRecord<TInput, TSummary> {
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `calc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    return {
      id,
      savedAt: new Date().toISOString(),
      input: { ...input },
      summary,
    };
  }

  function buildExportJson(
    items: SavedCalculationRecord<TInput, TSummary>[]
  ): string {
    const payload: GenericHistoryExportPayload<TInput, TSummary> = {
      schema,
      exportedAt: new Date().toISOString(),
      items,
    };
    return JSON.stringify(payload, null, 2);
  }

  function parseImportJson(
    jsonText: string
  ): SavedCalculationRecord<TInput, TSummary>[] {
    const parsed = JSON.parse(jsonText) as Partial<
      GenericHistoryExportPayload<TInput, TSummary>
    >;
    if (parsed.schema !== schema || !Array.isArray(parsed.items)) {
      throw new Error(
        "Format file JSON tidak sesuai dengan modul ini. Pastikan file berasal dari ekspor Andalalin Studio."
      );
    }
    return parsed.items.filter(
      (item): item is SavedCalculationRecord<TInput, TSummary> =>
        Boolean(item && typeof item.id === "string" && item.input && item.summary)
    );
  }

  return {
    subscribe,
    getSnapshot,
    getServerSnapshot,
    persist,
    createRecord,
    buildExportJson,
    parseImportJson,
  };
}
