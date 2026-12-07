"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  Download,
  History,
  Printer,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import {
  ALIGNMENT_TERRAIN_OPTIONS,
  calculateInterurbanRoad,
  DEFAULT_INTERURBAN_ROAD_INPUT,
  DIRECTIONAL_SPLIT_OPTIONS,
  formatIdInteger,
  formatIdNumber,
  INTERURBAN_ROAD_TYPE_OPTIONS,
  normalizeInterurbanRoadInput,
  ROAD_FUNCTION_OPTIONS,
  SIDE_FRICTION_OPTIONS,
  type AlignmentTerrain,
  type InterurbanRoadInput,
  type InterurbanRoadType,
  type InterurbanTrafficVolume,
  type LosGrade,
  type RoadFunctionClass,
  type VolumeInputMode,
} from "@/lib/pkji2023";
import { createLocalHistoryStore } from "@/lib/storage/createHistoryStore";
import { StepByStepPanel } from "../urban-road/StepByStepPanel";
import { InterurbanCrossSectionSvg } from "./InterurbanCrossSectionSvg";

type StepViewTab = "utama" | "arah_1" | "arah_2";

interface InterurbanSummary {
  roadType: InterurbanRoadType;
  terrain: AlignmentTerrain;
  totalFlowSmp: number;
  capacitySmp: number;
  dj: number;
  vtKmH: number;
  losGrade: LosGrade;
}

const interurbanHistoryStore = createLocalHistoryStore<
  InterurbanRoadInput,
  InterurbanSummary
>({
  storageKey: "pkji-studio:interurban-road:history:v1",
  schema: "pkji-studio.interurban-road-history.v1",
});

function getLosBadgeClasses(grade: LosGrade): string {
  switch (grade) {
    case "A":
    case "B":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "C":
    case "D":
      return "border-amber-200 bg-amber-50 text-amber-900";
    case "E":
    case "F":
      return "border-rose-200 bg-rose-50 text-rose-800";
  }
}

export function InterurbanRoadCalculator() {
  const [input, setInput] = useState<InterurbanRoadInput>(
    DEFAULT_INTERURBAN_ROAD_INPUT
  );
  const [stepTab, setStepTab] = useState<StepViewTab>("utama");
  const history = useSyncExternalStore(
    interurbanHistoryStore.subscribe,
    interurbanHistoryStore.getSnapshot,
    interurbanHistoryStore.getServerSnapshot
  );
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const result = useMemo(() => calculateInterurbanRoad(input), [input]);

  const currentRoadOption =
    INTERURBAN_ROAD_TYPE_OPTIONS.find((opt) => opt.value === input.roadType) ??
    INTERURBAN_ROAD_TYPE_OPTIONS[0];
  const isDivided = currentRoadOption.isDivided;

  const handleRoadTypeChange = (nextType: InterurbanRoadType) => {
    const nextOption = INTERURBAN_ROAD_TYPE_OPTIONS.find(
      (opt) => opt.value === nextType
    );
    setInput((prev) => ({
      ...prev,
      roadType: nextType,
      laneOrCarriagewayWidthM:
        nextOption?.defaultWidthM ?? prev.laneOrCarriagewayWidthM,
    }));
    setStepTab("utama");
  };

  const handleVolumeModeChange = (nextMode: VolumeInputMode) => {
    setInput((prev) => {
      if (nextMode === prev.volumeMode) return prev;
      if (nextMode === "total_ruas") {
        return {
          ...prev,
          volumeMode: "total_ruas",
          volumeMP: prev.direction1Volume.mp + prev.direction2Volume.mp,
          volumeKS: prev.direction1Volume.ks + prev.direction2Volume.ks,
          volumeBB: prev.direction1Volume.bb + prev.direction2Volume.bb,
          volumeTB: prev.direction1Volume.tb + prev.direction2Volume.tb,
          volumeSM: prev.direction1Volume.sm + prev.direction2Volume.sm,
        };
      }
      const split1 = result.directionalSplitInfo.direction1Pct / 100;
      const d1: InterurbanTrafficVolume = {
        mp: Math.round(prev.volumeMP * split1),
        ks: Math.round(prev.volumeKS * split1),
        bb: Math.round(prev.volumeBB * split1),
        tb: Math.round(prev.volumeTB * split1),
        sm: Math.round(prev.volumeSM * split1),
      };
      return {
        ...prev,
        volumeMode: "per_arah",
        direction1Volume: d1,
        direction2Volume: {
          mp: Math.max(0, prev.volumeMP - d1.mp),
          ks: Math.max(0, prev.volumeKS - d1.ks),
          bb: Math.max(0, prev.volumeBB - d1.bb),
          tb: Math.max(0, prev.volumeTB - d1.tb),
          sm: Math.max(0, prev.volumeSM - d1.sm),
        },
      };
    });
  };

  const updateNumber = (field: keyof InterurbanRoadInput, raw: string) => {
    const val = Number.parseFloat(raw);
    setInput((prev) => ({
      ...prev,
      [field]: Number.isFinite(val) ? val : 0,
    }));
  };

  const updateDirectionVolume = (
    dir: "direction1Volume" | "direction2Volume",
    veh: keyof InterurbanTrafficVolume,
    raw: string
  ) => {
    const val = Number.parseFloat(raw);
    setInput((prev) => ({
      ...prev,
      [dir]: {
        ...prev[dir],
        [veh]: Number.isFinite(val) ? val : 0,
      },
    }));
  };

  const handleSave = () => {
    const record = interurbanHistoryStore.createRecord(input, {
      roadType: input.roadType,
      terrain: input.terrain,
      totalFlowSmp: result.traffic.totalFlowSmp,
      capacitySmp: result.capacity.valueSmpPerHour,
      dj: result.criticalDegreeOfSaturation,
      vtKmH: result.performance.travelSpeedKmPerHour,
      losGrade: result.performance.los.grade,
    });
    interurbanHistoryStore.persist([record, ...history]);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleExportJson = () => {
    const json = interurbanHistoryStore.buildExportJson(history);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pkji-studio-jalan-luar-kota-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = interurbanHistoryStore.parseImportJson(await file.text());
      const merged = new Map(
        [...imported, ...history].map((item) => [item.id, item])
      );
      interurbanHistoryStore.persist(
        Array.from(merged.values()).sort(
          (a, b) =>
            new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
        )
      );
      setImportError(null);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : "Gagal membaca file JSON."
      );
    }
    e.target.value = "";
  };

  const activeSteps =
    stepTab === "arah_1" && result.directions[0]
      ? result.directions[0].steps
      : stepTab === "arah_2" && result.directions[1]
        ? result.directions[1].steps
        : result.steps;

  const dir1Analysis = result.directions[0];
  const dir2Analysis = result.directions[1];

  return (
    <div className="space-y-6">
      {!SITE_CONFIG.verificationBanner.verified && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>{SITE_CONFIG.verificationBanner.message}</p>
        </div>
      )}

      <div className="print-only mb-4 border-b border-slate-300 pb-3">
        <p className="text-lg font-bold text-slate-900">
          Laporan Perhitungan Jalan Luar Kota — {SITE_CONFIG.name}
        </p>
        <p className="text-xs text-slate-600">
          Segmen: {input.segmentName || "-"} • Tipe: {input.roadType} (Alinyemen{" "}
          {input.terrain}) • PA: {result.directionalSplitInfo.splitLabel} •
          Acuan: {SITE_CONFIG.guideline.fullName} (
          {SITE_CONFIG.guideline.documentCode})
        </p>
      </div>

      {/* Action toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            Modul Jalan Luar Kota • Analisis Per Arah & Per Ruas
          </p>
          <p className="text-sm text-slate-600">
            Pemisah arah (PA), FC_PA, komposisi 5 kelas kendaraan, dan EMP
            dihitung otomatis dari volume lalu lintas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800"
          >
            {savedFeedback ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Tersimpan
              </>
            ) : (
              <>
                <BookmarkPlus className="h-4 w-4" />
                Simpan Riwayat
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Cetak / Save PDF
          </button>

          <button
            type="button"
            onClick={() => {
              setInput(DEFAULT_INTERURBAN_ROAD_INPUT);
              setStepTab("utama");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form Input */}
        <aside className="space-y-5 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">
              1. Identitas Segmen
            </h2>
            <div className="mt-3 space-y-3">
              <div>
                <label
                  htmlFor="iu-name"
                  className="block text-xs font-medium text-slate-700"
                >
                  Nama Ruas / Koridor Antar Kota
                </label>
                <input
                  id="iu-name"
                  type="text"
                  value={input.segmentName}
                  onChange={(e) =>
                    setInput((p) => ({ ...p, segmentName: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label
                  htmlFor="iu-length"
                  className="block text-xs font-medium text-slate-700"
                >
                  Panjang Segmen Jalan (km)
                </label>
                <input
                  id="iu-length"
                  type="number"
                  min={0.1}
                  step={0.5}
                  value={input.segmentLengthKm}
                  onChange={(e) => updateNumber("segmentLengthKm", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">
              2. Geometrik, Alinyemen & Lingkungan
            </h2>
            <div className="mt-3 space-y-3.5">
              <div>
                <label
                  htmlFor="iu-type"
                  className="block text-xs font-medium text-slate-700"
                >
                  Tipe Jalan Luar Kota
                </label>
                <select
                  id="iu-type"
                  value={input.roadType}
                  onChange={(e) =>
                    handleRoadTypeChange(e.target.value as InterurbanRoadType)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {INTERURBAN_ROAD_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="iu-terrain"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Tipe Alinyemen (Medan)
                  </label>
                  <select
                    id="iu-terrain"
                    value={input.terrain}
                    onChange={(e) =>
                      setInput((p) => ({
                        ...p,
                        terrain: e.target.value as AlignmentTerrain,
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {ALIGNMENT_TERRAIN_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="iu-func"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Kelas Fungsi Jalan
                  </label>
                  <select
                    id="iu-func"
                    value={input.roadFunction}
                    onChange={(e) =>
                      setInput((p) => ({
                        ...p,
                        roadFunction: e.target.value as RoadFunctionClass,
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {ROAD_FUNCTION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="iu-width"
                    className="block text-xs font-medium text-slate-700"
                  >
                    {currentRoadOption.widthInputLabel}
                  </label>
                  <input
                    id="iu-width"
                    type="number"
                    min={2.5}
                    max={14}
                    step={0.25}
                    value={input.laneOrCarriagewayWidthM}
                    onChange={(e) =>
                      updateNumber("laneOrCarriagewayWidthM", e.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="iu-shoulder"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Lebar Bahu Efektif Lbe (m)
                  </label>
                  <input
                    id="iu-shoulder"
                    type="number"
                    min={0}
                    max={4}
                    step={0.25}
                    value={input.shoulderWidthM}
                    onChange={(e) => updateNumber("shoulderWidthM", e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="iu-hs"
                  className="block text-xs font-medium text-slate-700"
                >
                  Kelas Hambatan Samping (KHS)
                </label>
                <select
                  id="iu-hs"
                  value={input.sideFriction}
                  onChange={(e) =>
                    setInput((p) => ({
                      ...p,
                      sideFriction: e.target
                        .value as InterurbanRoadInput["sideFriction"],
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {SIDE_FRICTION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 3. Volume Lalu Lintas */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                3. Volume Lalu Lintas (kend/jam)
              </h2>
              <div className="no-print inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => handleVolumeModeChange("per_arah")}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    input.volumeMode === "per_arah"
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Per Arah
                </button>
                <button
                  type="button"
                  onClick={() => handleVolumeModeChange("total_ruas")}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    input.volumeMode === "total_ruas"
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Satu Ruas
                </button>
              </div>
            </div>

            {input.volumeMode === "per_arah" ? (
              <div className="mt-3 space-y-4">
                <p className="text-xs text-slate-500">
                  Input per arah untuk 5 kelas kendaraan (MP, KS, BB, TB, SM).
                  Pemisah arah dan EMP dihitung otomatis.
                </p>

                {/* Arah 1 */}
                <div className="rounded-lg border border-blue-100 bg-blue-50/40 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={input.direction1Label}
                      onChange={(e) =>
                        setInput((p) => ({
                          ...p,
                          direction1Label: e.target.value,
                        }))
                      }
                      aria-label="Label Arah 1"
                      className="w-full rounded border border-transparent bg-transparent text-xs font-bold text-blue-900 hover:border-blue-200 focus:border-blue-400 focus:bg-white focus:px-2 focus:py-0.5 focus:outline-none"
                    />
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-blue-700">
                      {formatIdNumber(result.directionalSplitInfo.direction1Pct, 1)}%
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-5 gap-1.5">
                    {(
                      [
                        { key: "mp", label: "MP", emp: dir1Analysis?.traffic.empMP ?? 1 },
                        { key: "ks", label: "KS", emp: dir1Analysis?.traffic.empKS ?? 1.2 },
                        { key: "bb", label: "BB", emp: dir1Analysis?.traffic.empBB ?? 1.2 },
                        { key: "tb", label: "TB", emp: dir1Analysis?.traffic.empTB ?? 1.6 },
                        { key: "sm", label: "SM", emp: dir1Analysis?.traffic.empSM ?? 0.6 },
                      ] as const
                    ).map((v) => (
                      <div key={v.key}>
                        <label className="block text-[10px] font-medium text-slate-700">
                          {v.label}{" "}
                          <span className="font-mono text-slate-400">
                            ×{formatIdNumber(v.emp, 1)}
                          </span>
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={5}
                          value={input.direction1Volume[v.key]}
                          onChange={(e) =>
                            updateDirectionVolume(
                              "direction1Volume",
                              v.key,
                              e.target.value
                            )
                          }
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-1.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                  {dir1Analysis && (
                    <p className="mt-2 text-[11px] text-slate-600">
                      Total:{" "}
                      <strong>
                        {formatIdInteger(dir1Analysis.traffic.totalVehiclesPerHour)}{" "}
                        kend/j
                      </strong>{" "}
                      ({formatIdInteger(dir1Analysis.traffic.totalFlowSmp)} SMP/j)
                    </p>
                  )}
                </div>

                {/* Arah 2 */}
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={input.direction2Label}
                      onChange={(e) =>
                        setInput((p) => ({
                          ...p,
                          direction2Label: e.target.value,
                        }))
                      }
                      aria-label="Label Arah 2"
                      className="w-full rounded border border-transparent bg-transparent text-xs font-bold text-slate-800 hover:border-slate-300 focus:border-blue-400 focus:bg-white focus:px-2 focus:py-0.5 focus:outline-none"
                    />
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-slate-600">
                      {formatIdNumber(result.directionalSplitInfo.direction2Pct, 1)}%
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-5 gap-1.5">
                    {(
                      [
                        { key: "mp", label: "MP", emp: dir2Analysis?.traffic.empMP ?? 1 },
                        { key: "ks", label: "KS", emp: dir2Analysis?.traffic.empKS ?? 1.2 },
                        { key: "bb", label: "BB", emp: dir2Analysis?.traffic.empBB ?? 1.2 },
                        { key: "tb", label: "TB", emp: dir2Analysis?.traffic.empTB ?? 1.6 },
                        { key: "sm", label: "SM", emp: dir2Analysis?.traffic.empSM ?? 0.6 },
                      ] as const
                    ).map((v) => (
                      <div key={v.key}>
                        <label className="block text-[10px] font-medium text-slate-700">
                          {v.label}{" "}
                          <span className="font-mono text-slate-400">
                            ×{formatIdNumber(v.emp, 1)}
                          </span>
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={5}
                          value={input.direction2Volume[v.key]}
                          onChange={(e) =>
                            updateDirectionVolume(
                              "direction2Volume",
                              v.key,
                              e.target.value
                            )
                          }
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-1.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                  {dir2Analysis && (
                    <p className="mt-2 text-[11px] text-slate-600">
                      Total:{" "}
                      <strong>
                        {formatIdInteger(dir2Analysis.traffic.totalVehiclesPerHour)}{" "}
                        kend/j
                      </strong>{" "}
                      ({formatIdInteger(dir2Analysis.traffic.totalFlowSmp)} SMP/j)
                    </p>
                  )}
                </div>

                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                  <span className="font-semibold">Pemisah Arah Otomatis:</span>{" "}
                  <span className="font-mono font-bold">
                    {result.directionalSplitInfo.splitLabel}
                  </span>{" "}
                  → FC_PA ={" "}
                  <span className="font-mono font-bold">
                    {formatIdNumber(result.capacity.fcPA, 3)}
                  </span>{" "}
                  {isDivided && "(jalan terbagi: FC_PA = 1,00)"}
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                <div>
                  <label
                    htmlFor="iu-split"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Pemisah Arah (Manual)
                  </label>
                  <select
                    id="iu-split"
                    value={input.directionalSplit}
                    onChange={(e) =>
                      setInput((p) => ({
                        ...p,
                        directionalSplit: e.target
                          .value as InterurbanRoadInput["directionalSplit"],
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {DIRECTIONAL_SPLIT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2.5">
                  {[
                    { id: "volumeMP" as const, label: "Mobil Penumpang (MP)", emp: result.traffic.empMP },
                    { id: "volumeKS" as const, label: "Kendaraan Sedang (KS)", emp: result.traffic.empKS },
                    { id: "volumeBB" as const, label: "Bus Besar (BB)", emp: result.traffic.empBB },
                    { id: "volumeTB" as const, label: "Truk Besar (TB)", emp: result.traffic.empTB },
                    { id: "volumeSM" as const, label: "Sepeda Motor (SM)", emp: result.traffic.empSM },
                  ].map((field) => (
                    <div key={field.id}>
                      <label
                        htmlFor={`iu-${field.id}`}
                        className="flex items-center justify-between text-xs font-medium text-slate-700"
                      >
                        <span>{field.label}</span>
                        <span className="font-mono text-[11px] text-slate-400">
                          EMP = {formatIdNumber(field.emp, 2)}
                        </span>
                      </label>
                      <input
                        id={`iu-${field.id}`}
                        type="number"
                        min={0}
                        step={10}
                        value={input[field.id]}
                        onChange={(e) => updateNumber(field.id, e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Hasil & Sketsa */}
        <div className="space-y-5 lg:col-span-7">
          <InterurbanCrossSectionSvg
            geometry={result.geometry}
            shoulderWidthM={input.shoulderWidthM}
            terrain={input.terrain}
          />

          {result.warnings.length > 0 && (
            <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <p className="font-semibold">Catatan Perhitungan:</p>
              <ul className="list-disc space-y-1 pl-4">
                {result.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <section className="rounded-xl border border-slate-200 bg-white p-5 print-break-inside-avoid">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Ringkasan Kinerja Jalan Luar Kota
                </h2>
                <p className="text-xs text-slate-500">
                  {input.segmentName || "Segmen Tanpa Nama"} •{" "}
                  {result.geometry.label} • PA:{" "}
                  {result.directionalSplitInfo.splitLabel}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  result.performance.pkjiStatus.meetsPkjiThreshold
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                {result.performance.pkjiStatus.meetsPkjiThreshold
                  ? "✓ Memenuhi PKJI (DJ ≤ 0,85)"
                  : "✕ Melebihi Batas PKJI (DJ > 0,85)"}
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Arus Total Ruas (q)
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900">
                  {formatIdInteger(result.traffic.totalFlowSmp)}
                </p>
                <p className="text-[11px] text-slate-500">
                  SMP/jam ({formatIdInteger(result.traffic.totalVehiclesPerHour)}{" "}
                  kend/jam)
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Kapasitas Total (C)
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900">
                  {formatIdInteger(result.capacity.valueSmpPerHour)}
                </p>
                <p className="text-[11px] text-slate-500">
                  SMP/jam (C₀ = {formatIdInteger(result.capacity.c0Total)})
                </p>
              </div>

              <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3.5">
                <p className="text-[11px] font-medium text-blue-800">
                  {isDivided ? "DJ Kritis (Per Arah)" : "Derajat Kejenuhan (D_J)"}
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-blue-900">
                  {formatIdNumber(result.criticalDegreeOfSaturation, 2)}
                </p>
                <p className="truncate text-[11px] text-blue-700">
                  {isDivided
                    ? `Kritis: ${result.criticalDirectionLabel}`
                    : "Ambang ideal PKJI ≤ 0,85"}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Kecepatan Tempuh (V_T)
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900">
                  {formatIdNumber(result.performance.travelSpeedKmPerHour, 1)}{" "}
                  <span className="text-xs font-medium text-slate-600">
                    km/jam
                  </span>
                </p>
                <p className="text-[11px] text-slate-500">
                  Waktu: {formatIdNumber(result.performance.travelTimeMinutes, 2)}{" "}
                  mnt (V_B = {formatIdNumber(result.freeFlowSpeed.valueKmPerHour, 1)})
                </p>
              </div>
            </div>

            {/* Tabel Perbandingan Per Arah & Ruas */}
            {result.directions.length === 2 && (
              <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-600">
                      <th className="px-3 py-2">Arah / Lingkup</th>
                      <th className="px-2.5 py-2 text-right">kend/j</th>
                      <th className="px-2.5 py-2 text-right">EMP TB</th>
                      <th className="px-2.5 py-2 text-right">q (SMP/j)</th>
                      <th className="px-2.5 py-2 text-right">C (SMP/j)</th>
                      <th className="px-2.5 py-2 text-right">D_J</th>
                      <th className="px-2.5 py-2 text-right">V_T</th>
                      <th className="px-2.5 py-2 text-center">LOS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {result.directions.map((dir) => {
                      const isCritical =
                        isDivided && dir.label === result.criticalDirectionLabel;
                      return (
                        <tr
                          key={dir.id}
                          className={isCritical ? "bg-blue-50/50" : "bg-white"}
                        >
                          <td className="px-3 py-2 font-sans font-semibold text-slate-800">
                            {dir.label}
                            {isCritical && (
                              <span className="ml-1.5 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800">
                                Kritis
                              </span>
                            )}
                          </td>
                          <td className="px-2.5 py-2 text-right">
                            {formatIdInteger(dir.traffic.totalVehiclesPerHour)}
                          </td>
                          <td className="px-2.5 py-2 text-right text-slate-600">
                            {formatIdNumber(dir.traffic.empTB, 1)}
                          </td>
                          <td className="px-2.5 py-2 text-right font-semibold">
                            {formatIdInteger(dir.traffic.totalFlowSmp)}
                          </td>
                          <td className="px-2.5 py-2 text-right">
                            {formatIdInteger(dir.capacity.valueSmpPerHour)}
                          </td>
                          <td className="px-2.5 py-2 text-right font-bold text-slate-900">
                            {formatIdNumber(dir.performance.degreeOfSaturation, 2)}
                          </td>
                          <td className="px-2.5 py-2 text-right">
                            {formatIdNumber(dir.performance.travelSpeedKmPerHour, 1)}
                          </td>
                          <td className="px-2.5 py-2 text-center font-bold">
                            {dir.performance.los.grade}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold">
                      <td className="px-3 py-2 font-sans font-bold text-slate-900">
                        Total 1 Ruas (2 Arah)
                        {!isDivided && (
                          <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            Acuan PKJI
                          </span>
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-right">
                        {formatIdInteger(result.traffic.totalVehiclesPerHour)}
                      </td>
                      <td className="px-2.5 py-2 text-right text-slate-600">
                        {formatIdNumber(result.traffic.empTB, 1)}
                      </td>
                      <td className="px-2.5 py-2 text-right">
                        {formatIdInteger(result.traffic.totalFlowSmp)}
                      </td>
                      <td className="px-2.5 py-2 text-right">
                        {formatIdInteger(result.capacity.valueSmpPerHour)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-extrabold text-blue-800">
                        {formatIdNumber(result.performance.degreeOfSaturation, 2)}
                      </td>
                      <td className="px-2.5 py-2 text-right">
                        {formatIdNumber(result.performance.travelSpeedKmPerHour, 1)}
                      </td>
                      <td className="px-2.5 py-2 text-center font-extrabold">
                        {result.performance.los.grade}
                      </td>
                    </tr>
                  </tbody>
                </table>
                <p className="border-t border-slate-100 bg-slate-50/70 px-3 py-1.5 text-[11px] text-slate-500">
                  Komposisi total ruas: MP {result.traffic.compositionPct.mp}% •
                  KS {result.traffic.compositionPct.ks}% • BB{" "}
                  {result.traffic.compositionPct.bb}% • TB{" "}
                  {result.traffic.compositionPct.tb}% • SM{" "}
                  {result.traffic.compositionPct.sm}%
                </p>
              </div>
            )}

            {/* LOS Pendamping */}
            <div
              className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5 ${getLosBadgeClasses(
                result.performance.los.grade
              )}`}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/80 font-mono text-xl font-extrabold shadow-xs">
                  {result.performance.los.grade}
                </div>
                <div>
                  <p className="text-sm font-bold">
                    Tingkat Pelayanan Ruas (LOS) {result.performance.los.grade} —{" "}
                    {result.performance.los.label}
                  </p>
                  <p className="text-xs opacity-90">
                    {result.performance.los.description}
                  </p>
                </div>
              </div>
              <span className="rounded-md bg-white/70 px-2.5 py-1 font-mono text-xs font-semibold">
                {result.performance.los.djRangeText}
              </span>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              {result.performance.los.sourceNote}
            </p>

            {/* Faktor koreksi */}
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4">
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">FC_LJ:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.capacity.fcLJ, 3)}
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">FC_PA:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.capacity.fcPA, 3)}
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">FC_HS:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.capacity.fcHS, 3)}
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">FV_BFJ:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.freeFlowSpeed.fvBFJ, 3)}
                </span>
              </div>
            </div>
          </section>

          {/* Selector Step-by-Step */}
          {result.directions.length === 2 && (
            <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
              <span className="text-xs font-semibold text-slate-700">
                Tampilkan Rincian Langkah Perhitungan:
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setStepTab("utama")}
                  className={`rounded-md px-2.5 py-1 ${
                    stepTab === "utama"
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  {!isDivided ? "Total Ruas" : "Arah Kritis"}
                </button>
                <button
                  type="button"
                  onClick={() => setStepTab("arah_1")}
                  className={`rounded-md px-2.5 py-1 ${
                    stepTab === "arah_1"
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  Arah 1
                </button>
                <button
                  type="button"
                  onClick={() => setStepTab("arah_2")}
                  className={`rounded-md px-2.5 py-1 ${
                    stepTab === "arah_2"
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  Arah 2
                </button>
              </div>
            </div>
          )}

          <StepByStepPanel steps={activeSteps} />

          {/* Riwayat Lokal */}
          <section className="no-print rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-blue-700" />
                <h2 className="text-sm font-bold text-slate-900">
                  Riwayat Jalan Luar Kota ({history.length})
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  disabled={history.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Import JSON
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </div>
            </div>

            {importError && (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {importError}
              </div>
            )}

            {history.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
                Belum ada riwayat tersimpan untuk modul Jalan Luar Kota.
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 hover:bg-slate-50"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setInput(normalizeInterurbanRoadInput(item.input));
                        setStepTab("utama");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.input.segmentName || "Segmen Tanpa Nama"}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.summary.roadType} ({item.summary.terrain}) • q ={" "}
                        {formatIdInteger(item.summary.totalFlowSmp)} • C ={" "}
                        {formatIdInteger(item.summary.capacitySmp)} • DJ ={" "}
                        <span className="font-semibold text-slate-800">
                          {formatIdNumber(item.summary.dj, 2)}
                        </span>{" "}
                        • LOS {item.summary.losGrade}
                      </p>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setInput(normalizeInterurbanRoadInput(item.input));
                          setStepTab("utama");
                        }}
                        className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        Muat
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          interurbanHistoryStore.persist(
                            history.filter((x) => x.id !== item.id)
                          )
                        }
                        aria-label="Hapus riwayat"
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
