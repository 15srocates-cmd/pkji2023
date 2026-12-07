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
  SIDE_FRICTION_OPTIONS,
  URBAN_ROAD_TYPE_OPTIONS,
  type LosGrade,
  type UrbanRoadInput,
  type UrbanRoadType,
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
    setInput(item.input);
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

  return (
    <div className="space-y-6">
      {/* Banner status verifikasi tabel PKJI 2023 */}
      {!SITE_CONFIG.verificationBanner.verified && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>{SITE_CONFIG.verificationBanner.message}</p>
        </div>
      )}

      {/* Header Print (hanya terlihat saat cetak / Save as PDF) */}
      <div className="print-only mb-4 border-b border-slate-300 pb-3">
        <p className="text-lg font-bold text-slate-900">
          Laporan Perhitungan Kapasitas Jalan Perkotaan — {SITE_CONFIG.name}
        </p>
        <p className="text-xs text-slate-600">
          Segmen: {input.segmentName || "-"} • Tipe Jalan: {input.roadType} (
          {result.geometry.analysisScopeLabel}) • Acuan:{" "}
          {SITE_CONFIG.guideline.fullName} ({SITE_CONFIG.guideline.documentCode}
          )
        </p>
      </div>

      {/* Action bar atas */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            Modul Jalan Perkotaan • Analisis Operasional
          </p>
          <p className="text-sm text-slate-600">
            Hasil diperbarui otomatis secara <em>real-time</em> saat Anda
            mengubah parameter.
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
            onClick={() => setInput(DEFAULT_URBAN_ROAD_INPUT)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Grid Utama: Input (Kiri) & Visualisasi + Hasil (Kanan) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Panel Input */}
        <aside className="space-y-5 lg:col-span-5">
          {/* Identitas Segmen */}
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
                  placeholder="Contoh: Jl. Sudirman — Segmen A"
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

          {/* Geometrik & Lingkungan */}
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
                    updateNumberField(
                      "laneOrCarriagewayWidthM",
                      e.target.value
                    )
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

              {isUndivided && (
                <div>
                  <label
                    htmlFor="directionalSplit"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Pemisah Arah (SP — khusus 2/2-TT)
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
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    {DIRECTIONAL_SPLIT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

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

          {/* Volume Lalu Lintas */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">
              3. Volume Lalu Lintas (kend/jam)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Masukkan arus jam puncak untuk ruang lingkup:{" "}
              <span className="font-semibold text-slate-700">
                {result.geometry.analysisScopeLabel}
              </span>
              .
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              <div>
                <label
                  htmlFor="volumeMP"
                  className="flex items-center justify-between text-xs font-medium text-slate-700"
                >
                  <span>Mobil Penumpang (MP)</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    EMP = {formatIdNumber(result.traffic.empMP, 2)}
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
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="volumeKS"
                  className="flex items-center justify-between text-xs font-medium text-slate-700"
                >
                  <span>Kendaraan Sedang / Berat (KS)</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    EMP = {formatIdNumber(result.traffic.empKS, 2)}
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
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="volumeSM"
                  className="flex items-center justify-between text-xs font-medium text-slate-700"
                >
                  <span>Sepeda Motor (SM)</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    EMP = {formatIdNumber(result.traffic.empSM, 2)}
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
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            </div>
          </div>
        </aside>

        {/* Panel Hasil & Visualisasi */}
        <div className="space-y-5 lg:col-span-7">
          {/* Sketsa Potongan Melintang SVG Otomatis */}
          <CrossSectionSvg
            geometry={result.geometry}
            sideType={input.sideType}
            shoulderOrCurbWidthM={input.shoulderOrCurbWidthM}
          />

          {/* Peringatan batas tabel / lewat jenuh */}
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
                  {result.geometry.label}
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
                  Arus Lalu Lintas (q)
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
                  Kapasitas Ruas (C)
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
                  Derajat Kejenuhan (D_J)
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-blue-900">
                  {formatIdNumber(result.performance.degreeOfSaturation, 2)}
                </p>
                <p className="text-[11px] text-blue-700">
                  Ambang ideal PKJI ≤ 0,85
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
                  Waktu tempuh:{" "}
                  {formatIdNumber(result.performance.travelTimeMinutes, 2)} mnt
                  (V_B ={" "}
                  {formatIdNumber(result.freeFlowSpeed.valueKmPerHour, 1)})
                </p>
              </div>
            </div>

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
                    Tingkat Pelayanan (LOS) {result.performance.los.grade} —{" "}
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
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">V_BD:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.freeFlowSpeed.vBD, 1)}
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">V_BL:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.freeFlowSpeed.vBL, 2)}
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">FV_BHS:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.freeFlowSpeed.fvBHS, 3)}
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">FV_BUK:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.freeFlowSpeed.fvBUK, 3)}
                </span>
              </div>
            </div>
          </section>

          {/* Rincian Langkah Perhitungan */}
          <StepByStepPanel steps={result.steps} />

          {/* Panel Riwayat Lokal & JSON */}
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
