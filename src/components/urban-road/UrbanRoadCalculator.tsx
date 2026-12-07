"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  Printer,
  RotateCcw,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import {
  calculateUrbanRoad,
  CITY_SIZE_OPTIONS,
  DEFAULT_URBAN_ROAD_INPUT,
  DIRECTIONAL_SPLIT_OPTIONS,
  formatIdInteger,
  formatIdNumber,
  normalizeUrbanRoadInput,
  SIDE_FRICTION_OPTIONS,
  URBAN_ROAD_TYPE_OPTIONS,
  type LosGrade,
  type UrbanRoadInput,
  type UrbanRoadType,
  type UrbanTrafficVolume,
  type VolumeInputMode,
} from "@/lib/pkji2023";
import {
  buildHistoryExportJson,
  createSavedUrbanCalculation,
  getUrbanHistoryServerSnapshot,
  getUrbanHistorySnapshot,
  parseHistoryImportJson,
  persistUrbanHistory,
  subscribeUrbanHistory,
  type SavedUrbanCalculation,
} from "@/lib/storage/history";
import { CrossSectionSvg } from "./CrossSectionSvg";
import { HistoryPanel } from "./HistoryPanel";
import { StepByStepPanel } from "./StepByStepPanel";

type StepViewTab = "utama" | "arah_1" | "arah_2";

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

export function UrbanRoadCalculator() {
  const [input, setInput] = useState<UrbanRoadInput>(DEFAULT_URBAN_ROAD_INPUT);
  const [stepTab, setStepTab] = useState<StepViewTab>("utama");
  const history = useSyncExternalStore(
    subscribeUrbanHistory,
    getUrbanHistorySnapshot,
    getUrbanHistoryServerSnapshot
  );
  const [importError, setImportError] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const result = useMemo(() => calculateUrbanRoad(input), [input]);

  const currentRoadOption =
    URBAN_ROAD_TYPE_OPTIONS.find((opt) => opt.value === input.roadType) ??
    URBAN_ROAD_TYPE_OPTIONS[0];
  const isOneWay = result.geometry.isOneWay;
  const isUndivided = input.roadType === "2/2-TT";

  const handleRoadTypeChange = (nextType: UrbanRoadType) => {
    const nextOption = URBAN_ROAD_TYPE_OPTIONS.find(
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
        // Sinkronkan total ruas dari jumlah Arah 1 + Arah 2
        return {
          ...prev,
          volumeMode: "total_ruas",
          volumeMP: prev.direction1Volume.mp + prev.direction2Volume.mp,
          volumeKS: prev.direction1Volume.ks + prev.direction2Volume.ks,
          volumeSM: prev.direction1Volume.sm + prev.direction2Volume.sm,
        };
      }
      // Beralih ke per_arah: pecah total ruas sesuai split saat ini
      const split1 = result.directionalSplitInfo.direction1Pct / 100;
      const d1Mp = Math.round(prev.volumeMP * split1);
      const d1Ks = Math.round(prev.volumeKS * split1);
      const d1Sm = Math.round(prev.volumeSM * split1);
      return {
        ...prev,
        volumeMode: "per_arah",
        direction1Volume: { mp: d1Mp, ks: d1Ks, sm: d1Sm },
        direction2Volume: {
          mp: Math.max(0, prev.volumeMP - d1Mp),
          ks: Math.max(0, prev.volumeKS - d1Ks),
          sm: Math.max(0, prev.volumeSM - d1Sm),
        },
      };
    });
  };

  const updateNumberField = (
    field: keyof UrbanRoadInput,
    rawValue: string
  ) => {
    const parsed = Number.parseFloat(rawValue);
    setInput((prev) => ({
      ...prev,
      [field]: Number.isFinite(parsed) ? parsed : 0,
    }));
  };

  const updateDirectionVolume = (
    dir: "direction1Volume" | "direction2Volume",
    veh: keyof UrbanTrafficVolume,
    rawValue: string
  ) => {
    const parsed = Number.parseFloat(rawValue);
    setInput((prev) => ({
      ...prev,
      [dir]: {
        ...prev[dir],
        [veh]: Number.isFinite(parsed) ? parsed : 0,
      },
    }));
  };

  const handleSaveHistory = () => {
    const entry = createSavedUrbanCalculation(input, result);
    persistUrbanHistory([entry, ...history]);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleDeleteHistory = (id: string) => {
    persistUrbanHistory(history.filter((item) => item.id !== id));
  };

  const handleLoadHistory = (item: SavedUrbanCalculation) => {
    setInput(normalizeUrbanRoadInput(item.input));
    setStepTab("utama");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExportJson = () => {
    const json = buildHistoryExportJson(history);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pkji-studio-jalan-perkotaan-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (jsonText: string) => {
    try {
      const imported = parseHistoryImportJson(jsonText);
      const mergedMap = new Map<string, SavedUrbanCalculation>();
      for (const item of [...imported, ...history]) {
        mergedMap.set(item.id, item);
      }
      const next = Array.from(mergedMap.values()).sort(
        (a, b) =>
          new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
      );
      persistUrbanHistory(next);
      setImportError(null);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : "Gagal membaca file JSON."
      );
    }
  };

  // Langkah perhitungan sesuai tab yang dipilih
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

      {/* Header Print */}
      <div className="print-only mb-4 border-b border-slate-300 pb-3">
        <p className="text-lg font-bold text-slate-900">
          Laporan Perhitungan Kapasitas Jalan Perkotaan — {SITE_CONFIG.name}
        </p>
        <p className="text-xs text-slate-600">
          Segmen: {input.segmentName || "-"} • Tipe Jalan: {input.roadType} (
          {result.geometry.analysisScopeLabel}) • Pemisah Arah:{" "}
          {result.directionalSplitInfo.splitLabel} • Acuan:{" "}
          {SITE_CONFIG.guideline.fullName} ({SITE_CONFIG.guideline.documentCode})
        </p>
      </div>

      {/* Action bar atas */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            Modul Jalan Perkotaan • Analisis Per Arah & Per Ruas
          </p>
          <p className="text-sm text-slate-600">
            Pemisah arah (PA), FC_PA, komposisi (%), dan EMP dihitung otomatis
            dari volume lalu lintas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveHistory}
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Cetak / Save PDF
          </button>

          <button
            type="button"
            onClick={() => {
              setInput(DEFAULT_URBAN_ROAD_INPUT);
              setStepTab("utama");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Grid Utama */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Panel Input */}
        <aside className="space-y-5 lg:col-span-5">
          {/* 1. Identitas Segmen */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">
              1. Identitas Segmen
            </h2>
            <div className="mt-3 space-y-3">
              <div>
                <label
                  htmlFor="segmentName"
                  className="block text-xs font-medium text-slate-700"
                >
                  Nama Ruas / Segmen Jalan
                </label>
                <input
                  id="segmentName"
                  type="text"
                  value={input.segmentName}
                  onChange={(e) =>
                    setInput((prev) => ({
                      ...prev,
                      segmentName: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="segmentLengthKm"
                  className="block text-xs font-medium text-slate-700"
                >
                  Panjang Segmen Jalan (km)
                </label>
                <input
                  id="segmentLengthKm"
                  type="number"
                  min={0.05}
                  step={0.1}
                  value={input.segmentLengthKm}
                  onChange={(e) =>
                    updateNumberField("segmentLengthKm", e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            </div>
          </div>

          {/* 2. Geometrik & Lingkungan */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">
              2. Geometrik & Lingkungan Jalan
            </h2>
            <div className="mt-3 space-y-3.5">
              <div>
                <label
                  htmlFor="roadType"
                  className="block text-xs font-medium text-slate-700"
                >
                  Tipe Jalan Perkotaan
                </label>
                <select
                  id="roadType"
                  value={input.roadType}
                  onChange={(e) =>
                    handleRoadTypeChange(e.target.value as UrbanRoadType)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {URBAN_ROAD_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="laneOrCarriagewayWidthM"
                  className="block text-xs font-medium text-slate-700"
                >
                  {currentRoadOption.widthInputLabel}
                </label>
                <input
                  id="laneOrCarriagewayWidthM"
                  type="number"
                  min={2.5}
                  max={16}
                  step={0.25}
                  value={input.laneOrCarriagewayWidthM}
                  onChange={(e) =>
                    updateNumberField("laneOrCarriagewayWidthM", e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  {currentRoadOption.widthHelperText}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sideType"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Tipe Tepi Jalan
                  </label>
                  <select
                    id="sideType"
                    value={input.sideType}
                    onChange={(e) =>
                      setInput((prev) => ({
                        ...prev,
                        sideType: e.target.value as UrbanRoadInput["sideType"],
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    <option value="bahu">Bahu Jalan (Lbe)</option>
                    <option value="kereb">Kereb & Penghalang (Lkp)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="shoulderOrCurbWidthM"
                    className="block text-xs font-medium text-slate-700"
                  >
                    {input.sideType === "bahu"
                      ? "Lebar Bahu Efektif Lbe (m)"
                      : "Jarak Kereb-Penghalang Lkp (m)"}
                  </label>
                  <input
                    id="shoulderOrCurbWidthM"
                    type="number"
                    min={0}
                    max={4}
                    step={0.25}
                    value={input.shoulderOrCurbWidthM}
                    onChange={(e) =>
                      updateNumberField("shoulderOrCurbWidthM", e.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="citySize"
                  className="block text-xs font-medium text-slate-700"
                >
                  Ukuran Kota (Jumlah Penduduk)
                </label>
                <select
                  id="citySize"
                  value={input.citySize}
                  onChange={(e) =>
                    setInput((prev) => ({
                      ...prev,
                      citySize: e.target.value as UrbanRoadInput["citySize"],
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {CITY_SIZE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="sideFriction"
                  className="block text-xs font-medium text-slate-700"
                >
                  Kelas Hambatan Samping (KHS)
                </label>
                <select
                  id="sideFriction"
                  value={input.sideFriction}
                  onChange={(e) =>
                    setInput((prev) => ({
                      ...prev,
                      sideFriction: e.target
                        .value as UrbanRoadInput["sideFriction"],
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {SIDE_FRICTION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500">
                  {
                    SIDE_FRICTION_OPTIONS.find(
                      (o) => o.value === input.sideFriction
                    )?.summary
                  }
                </p>
              </div>
            </div>
          </div>

          {/* 3. Volume Lalu Lintas (Per Arah vs Total Satu Ruas) */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                3. Volume Lalu Lintas (kend/jam)
              </h2>

              {!isOneWay && (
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
              )}
            </div>

            {isOneWay ? (
              <div className="mt-3 space-y-3">
                <p className="text-xs text-slate-500">
                  Jalan satu arah — masukkan arus jam puncak total untuk 1 arah.
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {(
                    [
                      { key: "mp", label: "MP", emp: result.traffic.empMP },
                      { key: "ks", label: "KS", emp: result.traffic.empKS },
                      { key: "sm", label: "SM", emp: result.traffic.empSM },
                    ] as const
                  ).map((item) => (
                    <div key={item.key}>
                      <label className="flex items-center justify-between text-xs font-medium text-slate-700">
                        <span>{item.label}</span>
                        <span className="font-mono text-[10px] text-slate-400">
                          EMP {formatIdNumber(item.emp, 2)}
                        </span>
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={10}
                        value={
                          input.volumeMode === "per_arah"
                            ? input.direction1Volume[item.key]
                            : item.key === "mp"
                              ? input.volumeMP
                              : item.key === "ks"
                                ? input.volumeKS
                                : input.volumeSM
                        }
                        onChange={(e) => {
                          if (input.volumeMode === "per_arah") {
                            updateDirectionVolume(
                              "direction1Volume",
                              item.key,
                              e.target.value
                            );
                          } else {
                            updateNumberField(
                              item.key === "mp"
                                ? "volumeMP"
                                : item.key === "ks"
                                  ? "volumeKS"
                                  : "volumeSM",
                              e.target.value
                            );
                          }
                        }}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : input.volumeMode === "per_arah" ? (
              <div className="mt-3 space-y-4">
                <p className="text-xs text-slate-500">
                  Masukkan volume tiap arah. Pemisah arah (PA), FC_PA, dan EMP
                  dihitung otomatis dari volume lalu lintas.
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
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          key: "mp",
                          label: "MP",
                          emp: dir1Analysis?.traffic.empMP ?? 1,
                        },
                        {
                          key: "ks",
                          label: "KS",
                          emp: dir1Analysis?.traffic.empKS ?? 1.2,
                        },
                        {
                          key: "sm",
                          label: "SM",
                          emp: dir1Analysis?.traffic.empSM ?? 0.25,
                        },
                      ] as const
                    ).map((v) => (
                      <div key={v.key}>
                        <label className="flex items-center justify-between text-[11px] font-medium text-slate-700">
                          <span>{v.label}</span>
                          <span className="font-mono text-[10px] text-slate-400">
                            ×{formatIdNumber(v.emp, 2)}
                          </span>
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={10}
                          value={input.direction1Volume[v.key]}
                          onChange={(e) =>
                            updateDirectionVolume(
                              "direction1Volume",
                              v.key,
                              e.target.value
                            )
                          }
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm"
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
                      ({formatIdInteger(dir1Analysis.traffic.totalFlowSmp)}{" "}
                      SMP/j) • MP {dir1Analysis.traffic.compositionPct.mp}%, KS{" "}
                      {dir1Analysis.traffic.compositionPct.ks}%, SM{" "}
                      {dir1Analysis.traffic.compositionPct.sm}%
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
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          key: "mp",
                          label: "MP",
                          emp: dir2Analysis?.traffic.empMP ?? 1,
                        },
                        {
                          key: "ks",
                          label: "KS",
                          emp: dir2Analysis?.traffic.empKS ?? 1.2,
                        },
                        {
                          key: "sm",
                          label: "SM",
                          emp: dir2Analysis?.traffic.empSM ?? 0.25,
                        },
                      ] as const
                    ).map((v) => (
                      <div key={v.key}>
                        <label className="flex items-center justify-between text-[11px] font-medium text-slate-700">
                          <span>{v.label}</span>
                          <span className="font-mono text-[10px] text-slate-400">
                            ×{formatIdNumber(v.emp, 2)}
                          </span>
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={10}
                          value={input.direction2Volume[v.key]}
                          onChange={(e) =>
                            updateDirectionVolume(
                              "direction2Volume",
                              v.key,
                              e.target.value
                            )
                          }
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm"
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
                      ({formatIdInteger(dir2Analysis.traffic.totalFlowSmp)}{" "}
                      SMP/j) • MP {dir2Analysis.traffic.compositionPct.mp}%, KS{" "}
                      {dir2Analysis.traffic.compositionPct.ks}%, SM{" "}
                      {dir2Analysis.traffic.compositionPct.sm}%
                    </p>
                  )}
                </div>

                {/* Pill Pemisah Arah Otomatis */}
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                  <span className="font-semibold">Pemisah Arah Otomatis:</span>{" "}
                  <span className="font-mono font-bold">
                    {result.directionalSplitInfo.splitLabel}
                  </span>{" "}
                  → FC_PA ={" "}
                  <span className="font-mono font-bold">
                    {formatIdNumber(result.capacity.fcPA, 3)}
                  </span>{" "}
                  {!isUndivided && "(jalan terbagi: FC_PA = 1,00)"}
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                <p className="text-xs text-slate-500">
                  Masukkan volume gabungan 2 arah (total ruas) beserta rasio
                  pemisah arahnya.
                </p>

                <div>
                  <label
                    htmlFor="directionalSplit"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Pemisah Arah (Manual)
                  </label>
                  <select
                    id="directionalSplit"
                    value={input.directionalSplit}
                    onChange={(e) =>
                      setInput((prev) => ({
                        ...prev,
                        directionalSplit: e.target
                          .value as UrbanRoadInput["directionalSplit"],
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {DIRECTIONAL_SPLIT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label
                      htmlFor="volumeMP"
                      className="flex items-center justify-between text-xs font-medium text-slate-700"
                    >
                      <span>MP</span>
                      <span className="font-mono text-[10px] text-slate-400">
                        ×{formatIdNumber(result.traffic.empMP, 2)}
                      </span>
                    </label>
                    <input
                      id="volumeMP"
                      type="number"
                      min={0}
                      step={10}
                      value={input.volumeMP}
                      onChange={(e) =>
                        updateNumberField("volumeMP", e.target.value)
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="volumeKS"
                      className="flex items-center justify-between text-xs font-medium text-slate-700"
                    >
                      <span>KS</span>
                      <span className="font-mono text-[10px] text-slate-400">
                        ×{formatIdNumber(result.traffic.empKS, 2)}
                      </span>
                    </label>
                    <input
                      id="volumeKS"
                      type="number"
                      min={0}
                      step={10}
                      value={input.volumeKS}
                      onChange={(e) =>
                        updateNumberField("volumeKS", e.target.value)
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="volumeSM"
                      className="flex items-center justify-between text-xs font-medium text-slate-700"
                    >
                      <span>SM</span>
                      <span className="font-mono text-[10px] text-slate-400">
                        ×{formatIdNumber(result.traffic.empSM, 2)}
                      </span>
                    </label>
                    <input
                      id="volumeSM"
                      type="number"
                      min={0}
                      step={10}
                      value={input.volumeSM}
                      onChange={(e) =>
                        updateNumberField("volumeSM", e.target.value)
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Panel Hasil & Visualisasi */}
        <div className="space-y-5 lg:col-span-7">
          <CrossSectionSvg
            geometry={result.geometry}
            sideType={input.sideType}
            shoulderOrCurbWidthM={input.shoulderOrCurbWidthM}
          />

          {result.warnings.length > 0 && (
            <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <p className="font-semibold">Catatan Perhitungan:</p>
              <ul className="list-disc space-y-1 pl-4">
                {result.warnings.map((warn, idx) => (
                  <li key={idx}>{warn}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Kartu Ringkasan Kinerja */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 print-break-inside-avoid">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Ringkasan Kinerja Lalu Lintas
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
                  {result.geometry.isDivided
                    ? "DJ Kritis (Per Arah)"
                    : "Derajat Kejenuhan (D_J)"}
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-blue-900">
                  {formatIdNumber(result.criticalDegreeOfSaturation, 2)}
                </p>
                <p className="truncate text-[11px] text-blue-700">
                  {result.geometry.isDivided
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
                  mnt (V_B ={" "}
                  {formatIdNumber(result.freeFlowSpeed.valueKmPerHour, 1)})
                </p>
              </div>
            </div>

            {/* Tabel Perbandingan Kinerja Per Arah & Rekapitulasi Ruas */}
            {!isOneWay && result.directions.length === 2 && (
              <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-600">
                      <th className="px-3 py-2">Arah / Lingkup</th>
                      <th className="px-2.5 py-2 text-right">kend/j</th>
                      <th className="px-2.5 py-2 text-right">EMP (KS/SM)</th>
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
                        result.geometry.isDivided &&
                        dir.label === result.criticalDirectionLabel;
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
                            {formatIdNumber(dir.traffic.empKS, 2)} /{" "}
                            {formatIdNumber(dir.traffic.empSM, 2)}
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
                    {/* Baris Total Ruas */}
                    <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold">
                      <td className="px-3 py-2 font-sans font-bold text-slate-900">
                        Total 1 Ruas (2 Arah)
                        {isUndivided && (
                          <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            Acuan PKJI
                          </span>
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-right">
                        {formatIdInteger(result.traffic.totalVehiclesPerHour)}
                      </td>
                      <td className="px-2.5 py-2 text-right text-slate-600">
                        {formatIdNumber(result.traffic.empKS, 2)} /{" "}
                        {formatIdNumber(result.traffic.empSM, 2)}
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
                  {isUndivided
                    ? "Pada jalan 2/2-TT, evaluasi resmi PKJI 2023 menggunakan baris Total 1 Ruas (2 Arah); baris per arah menampilkan rincian porsi beban masing-masing arah."
                    : "Pada jalan terbagi, evaluasi resmi PKJI 2023 dilakukan per arah dengan EMP masing-masing arah; baris Total 1 Ruas menampilkan rekapitulasi gabungan koridor."}
                </p>
              </div>
            )}

            {/* Kartu LOS Pendamping */}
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

            {/* Ringkasan Faktor Koreksi */}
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
                <span className="text-slate-500">FC_UK:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.capacity.fcUK, 3)}
                </span>
              </div>
            </div>
          </section>

          {/* Selector Step-by-Step (Utama / Arah 1 / Arah 2) */}
          {!isOneWay && result.directions.length === 2 && (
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
                  {isUndivided ? "Total Ruas" : "Arah Kritis"}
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

          <HistoryPanel
            items={history}
            onLoad={handleLoadHistory}
            onDelete={handleDeleteHistory}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            importError={importError}
          />
        </div>
      </div>
    </div>
  );
}
