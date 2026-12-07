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
  calculateUnsignalizedIntersection,
  CITY_SIZE_OPTIONS,
  DEFAULT_UNSIGNALIZED_INPUT,
  formatIdInteger,
  formatIdNumber,
  INTERSECTION_SIDE_FRICTION_OPTIONS,
  INTERSECTION_TYPE_OPTIONS,
  MAJOR_MEDIAN_OPTIONS,
  ROAD_ENVIRONMENT_OPTIONS,
  type CitySizeClass,
  type IntersectionSideFriction,
  type IntersectionTypeCode,
  type LosGrade,
  type MajorMedianType,
  type RoadEnvironmentType,
  type UnsignalizedIntersectionInput,
} from "@/lib/pkji2023";
import { createLocalHistoryStore } from "@/lib/storage/createHistoryStore";
import { StepByStepPanel } from "../urban-road/StepByStepPanel";
import { IntersectionSvg } from "./IntersectionSvg";

interface UnsignalizedSummary {
  intersectionType: IntersectionTypeCode;
  totalFlowSmp: number;
  capacitySmp: number;
  dj: number;
  totalDelaySec: number;
  losGrade: LosGrade;
}

const unsignalizedHistoryStore = createLocalHistoryStore<
  UnsignalizedIntersectionInput,
  UnsignalizedSummary
>({
  storageKey: "pkji-studio:unsignalized-intersection:history:v1",
  schema: "pkji-studio.unsignalized-intersection-history.v1",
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

export function UnsignalizedCalculator() {
  const [input, setInput] = useState<UnsignalizedIntersectionInput>(
    DEFAULT_UNSIGNALIZED_INPUT
  );
  const history = useSyncExternalStore(
    unsignalizedHistoryStore.subscribe,
    unsignalizedHistoryStore.getSnapshot,
    unsignalizedHistoryStore.getServerSnapshot
  );
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const result = useMemo(
    () => calculateUnsignalizedIntersection(input),
    [input]
  );

  const isThreeArm = result.geometry.arms === 3;

  const updateNumber = (
    field: keyof UnsignalizedIntersectionInput,
    raw: string
  ) => {
    const val = Number.parseFloat(raw);
    setInput((prev) => ({
      ...prev,
      [field]: Number.isFinite(val) ? val : 0,
    }));
  };

  const handleIntersectionTypeChange = (nextCode: IntersectionTypeCode) => {
    const nextIsThreeArm = nextCode.startsWith("3");
    setInput((prev) => ({
      ...prev,
      intersectionType: nextCode,
      minorLeftTurnPct: nextIsThreeArm ? 55 : 25,
      minorRightTurnPct: nextIsThreeArm ? 45 : 25,
    }));
  };

  const handleSave = () => {
    const record = unsignalizedHistoryStore.createRecord(input, {
      intersectionType: input.intersectionType,
      totalFlowSmp: result.traffic.totalFlowSmp,
      capacitySmp: result.capacity.valueSmpPerHour,
      dj: result.performance.degreeOfSaturation,
      totalDelaySec: result.performance.totalDelaySecPerSmp,
      losGrade: result.performance.los.grade,
    });
    unsignalizedHistoryStore.persist([record, ...history]);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleExportJson = () => {
    const json = unsignalizedHistoryStore.buildExportJson(history);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pkji-studio-simpang-tak-bersinyal-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = unsignalizedHistoryStore.parseImportJson(
        await file.text()
      );
      const merged = new Map(
        [...imported, ...history].map((item) => [item.id, item])
      );
      unsignalizedHistoryStore.persist(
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

  const majorThroughPct = Math.max(
    0,
    100 - input.majorLeftTurnPct - input.majorRightTurnPct
  );
  const minorThroughPct = isThreeArm
    ? 0
    : Math.max(0, 100 - input.minorLeftTurnPct - input.minorRightTurnPct);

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
          Laporan Perhitungan Simpang Tak Bersinyal — {SITE_CONFIG.name}
        </p>
        <p className="text-xs text-slate-600">
          Simpang: {input.intersectionName || "-"} • Tipe:{" "}
          {input.intersectionType} • Acuan: {SITE_CONFIG.guideline.fullName} (
          {SITE_CONFIG.guideline.documentCode})
        </p>
      </div>

      {/* Action toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            Modul Simpang Tak Bersinyal (Non-APILL) • Analisis Operasional
          </p>
          <p className="text-sm text-slate-600">
            Mendukung simpang 3 lengan (322–344) dan 4 lengan (422–444) lengkap
            dengan tundaan & peluang antrian.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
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
            onClick={() => setInput(DEFAULT_UNSIGNALIZED_INPUT)}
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
          {/* 1. Identitas & Geometrik Simpang */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">
              1. Identitas & Geometrik Simpang
            </h2>
            <div className="mt-3 space-y-3.5">
              <div>
                <label
                  htmlFor="us-name"
                  className="block text-xs font-medium text-slate-700"
                >
                  Nama Lokasi Simpang
                </label>
                <input
                  id="us-name"
                  type="text"
                  value={input.intersectionName}
                  onChange={(e) =>
                    setInput((p) => ({
                      ...p,
                      intersectionName: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="us-type"
                  className="block text-xs font-medium text-slate-700"
                >
                  Kode Tipe Simpang (IT)
                </label>
                <select
                  id="us-type"
                  value={input.intersectionType}
                  onChange={(e) =>
                    handleIntersectionTypeChange(
                      e.target.value as IntersectionTypeCode
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {INTERSECTION_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="us-major-w"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Lebar Pendekat Mayor (m)
                  </label>
                  <input
                    id="us-major-w"
                    type="number"
                    min={2.5}
                    max={10}
                    step={0.25}
                    value={input.majorApproachWidthM}
                    onChange={(e) =>
                      updateNumber("majorApproachWidthM", e.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="us-minor-w"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Lebar Pendekat Minor (m)
                  </label>
                  <input
                    id="us-minor-w"
                    type="number"
                    min={2.5}
                    max={10}
                    step={0.25}
                    value={input.minorApproachWidthM}
                    onChange={(e) =>
                      updateNumber("minorApproachWidthM", e.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="us-median"
                  className="block text-xs font-medium text-slate-700"
                >
                  Median pada Jalan Mayor
                </label>
                <select
                  id="us-median"
                  value={input.majorMedian}
                  onChange={(e) =>
                    setInput((p) => ({
                      ...p,
                      majorMedian: e.target.value as MajorMedianType,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {MAJOR_MEDIAN_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 2. Lingkungan & Hambatan Samping */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">
              2. Lingkungan & Hambatan Samping
            </h2>
            <div className="mt-3 space-y-3">
              <div>
                <label
                  htmlFor="us-city"
                  className="block text-xs font-medium text-slate-700"
                >
                  Ukuran Kota
                </label>
                <select
                  id="us-city"
                  value={input.citySize}
                  onChange={(e) =>
                    setInput((p) => ({
                      ...p,
                      citySize: e.target.value as CitySizeClass,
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

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="us-env"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Tipe Lingkungan
                  </label>
                  <select
                    id="us-env"
                    value={input.roadEnvironment}
                    onChange={(e) =>
                      setInput((p) => ({
                        ...p,
                        roadEnvironment: e.target.value as RoadEnvironmentType,
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    {ROAD_ENVIRONMENT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="us-hs"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Hambatan Samping
                  </label>
                  <select
                    id="us-hs"
                    value={input.sideFriction}
                    onChange={(e) =>
                      setInput((p) => ({
                        ...p,
                        sideFriction: e.target
                          .value as IntersectionSideFriction,
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    {INTERSECTION_SIDE_FRICTION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Arus Lalu Lintas Jalan Mayor */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">
              3. Arus Jalan Mayor (kend/jam)
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="us-maj-mp"
                  className="block text-xs font-medium text-slate-700"
                >
                  MP (EMP 1,0)
                </label>
                <input
                  id="us-maj-mp"
                  type="number"
                  min={0}
                  step={10}
                  value={input.majorVolumeMP}
                  onChange={(e) => updateNumber("majorVolumeMP", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="us-maj-ks"
                  className="block text-xs font-medium text-slate-700"
                >
                  KS (EMP 1,3)
                </label>
                <input
                  id="us-maj-ks"
                  type="number"
                  min={0}
                  step={5}
                  value={input.majorVolumeKS}
                  onChange={(e) => updateNumber("majorVolumeKS", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="us-maj-sm"
                  className="block text-xs font-medium text-slate-700"
                >
                  SM (EMP 0,5)
                </label>
                <input
                  id="us-maj-sm"
                  type="number"
                  min={0}
                  step={10}
                  value={input.majorVolumeSM}
                  onChange={(e) => updateNumber("majorVolumeSM", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="us-maj-lt"
                  className="block text-xs font-medium text-slate-700"
                >
                  Belok Kiri Mayor (%)
                </label>
                <input
                  id="us-maj-lt"
                  type="number"
                  min={0}
                  max={100}
                  value={input.majorLeftTurnPct}
                  onChange={(e) =>
                    updateNumber("majorLeftTurnPct", e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="us-maj-rt"
                  className="block text-xs font-medium text-slate-700"
                >
                  Belok Kanan Mayor (%)
                </label>
                <input
                  id="us-maj-rt"
                  type="number"
                  min={0}
                  max={100}
                  value={input.majorRightTurnPct}
                  onChange={(e) =>
                    updateNumber("majorRightTurnPct", e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Sisa proporsi arus Lurus Jalan Mayor:{" "}
              <span className="font-semibold text-slate-700">
                {formatIdNumber(majorThroughPct, 0)}%
              </span>
            </p>
          </div>

          {/* 4. Arus Jalan Minor & KTB */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">
              4. Arus Jalan Minor & KTB (kend/jam)
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="us-min-mp"
                  className="block text-xs font-medium text-slate-700"
                >
                  MP (EMP 1,0)
                </label>
                <input
                  id="us-min-mp"
                  type="number"
                  min={0}
                  step={10}
                  value={input.minorVolumeMP}
                  onChange={(e) => updateNumber("minorVolumeMP", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="us-min-ks"
                  className="block text-xs font-medium text-slate-700"
                >
                  KS (EMP 1,3)
                </label>
                <input
                  id="us-min-ks"
                  type="number"
                  min={0}
                  step={5}
                  value={input.minorVolumeKS}
                  onChange={(e) => updateNumber("minorVolumeKS", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="us-min-sm"
                  className="block text-xs font-medium text-slate-700"
                >
                  SM (EMP 0,5)
                </label>
                <input
                  id="us-min-sm"
                  type="number"
                  min={0}
                  step={10}
                  value={input.minorVolumeSM}
                  onChange={(e) => updateNumber("minorVolumeSM", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="us-min-lt"
                  className="block text-xs font-medium text-slate-700"
                >
                  Belok Kiri Minor (%)
                </label>
                <input
                  id="us-min-lt"
                  type="number"
                  min={0}
                  max={100}
                  value={input.minorLeftTurnPct}
                  onChange={(e) =>
                    updateNumber("minorLeftTurnPct", e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="us-min-rt"
                  className="block text-xs font-medium text-slate-700"
                >
                  Belok Kanan Minor (%)
                </label>
                <input
                  id="us-min-rt"
                  type="number"
                  min={0}
                  max={100}
                  value={input.minorRightTurnPct}
                  onChange={(e) =>
                    updateNumber("minorRightTurnPct", e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              {isThreeArm
                ? "Pada Simpang-3, seluruh arus Minor membelok (Lurus = 0%; proporsi BKi & BKa otomatis dinormalisasi ke 100%)."
                : `Sisa proporsi arus Lurus Jalan Minor: ${formatIdNumber(minorThroughPct, 0)}%`}
            </p>

            <div className="mt-3 border-t border-slate-100 pt-3">
              <label
                htmlFor="us-ktb"
                className="flex items-center justify-between text-xs font-medium text-slate-700"
              >
                <span>Kendaraan Tak Bermotor Total — KTB (kend/jam)</span>
                <span className="font-mono text-[11px] text-slate-400">
                  R_KTB = {formatIdNumber(result.traffic.ratioKtb, 3)}
                </span>
              </label>
              <input
                id="us-ktb"
                type="number"
                min={0}
                step={5}
                value={input.volumeKTB}
                onChange={(e) => updateNumber("volumeKTB", e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </aside>

        {/* Hasil & Sketsa Denah */}
        <div className="space-y-5 lg:col-span-7">
          <IntersectionSvg
            geometry={result.geometry}
            majorApproachWidthM={input.majorApproachWidthM}
            minorApproachWidthM={input.minorApproachWidthM}
            majorMedian={input.majorMedian}
            majorFlowSmp={result.traffic.majorFlowSmp}
            minorFlowSmp={result.traffic.minorFlowSmp}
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
                  Ringkasan Kinerja Simpang Tak Bersinyal
                </h2>
                <p className="text-xs text-slate-500">
                  {input.intersectionName || "Simpang Tanpa Nama"} •{" "}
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
                  Arus Total (q_TOT)
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900">
                  {formatIdInteger(result.traffic.totalFlowSmp)}
                </p>
                <p className="text-[11px] text-slate-500">
                  SMP/jam (R_mi = {formatIdNumber(result.traffic.ratioMinorFlow, 2)})
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Kapasitas Simpang (C)
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900">
                  {formatIdInteger(result.capacity.valueSmpPerHour)}
                </p>
                <p className="text-[11px] text-slate-500">
                  SMP/jam (C₀ = {formatIdInteger(result.capacity.c0)})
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
                  Tundaan Total (T)
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900">
                  {formatIdNumber(result.performance.totalDelaySecPerSmp, 1)}{" "}
                  <span className="text-xs font-medium text-slate-600">
                    det/SMP
                  </span>
                </p>
                <p className="text-[11px] text-slate-500">
                  Peluang antrian:{" "}
                  {formatIdNumber(
                    result.performance.queueProbabilityLowerPct,
                    0
                  )}
                  –
                  {formatIdNumber(
                    result.performance.queueProbabilityUpperPct,
                    0
                  )}
                  %
                </p>
              </div>
            </div>

            {/* Rincian Tundaan */}
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">T_LL Simpang:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.performance.trafficDelaySecPerSmp, 1)} dt
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">T_LL Mayor:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(
                    result.performance.majorTrafficDelaySecPerSmp,
                    1
                  )}{" "}
                  dt
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">T_LL Minor:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(
                    result.performance.minorTrafficDelaySecPerSmp,
                    1
                  )}{" "}
                  dt
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">T_Geometrik:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(
                    result.performance.geometricDelaySecPerSmp,
                    1
                  )}{" "}
                  dt
                </span>
              </div>
            </div>

            {/* Kartu LOS Simpang */}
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
                    Tingkat Pelayanan Simpang (LOS){" "}
                    {result.performance.los.grade} —{" "}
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

            {/* Faktor Koreksi Kapasitas */}
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4">
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">F_LP:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.capacity.fLP, 3)}
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">F_M:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.capacity.fM, 2)}
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">F_UK:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.capacity.fUK, 2)}
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">F_HS:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.capacity.fHS, 3)}
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">F_BKi:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.capacity.fBKi, 3)}
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">F_BKa:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.capacity.fBKa, 3)}
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">F_Rmi:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.capacity.fRmi, 3)}
                </span>
              </div>
              <div className="rounded bg-slate-50 px-2.5 py-2">
                <span className="text-slate-500">L_R:</span>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {formatIdNumber(result.geometry.averageApproachWidthM, 2)} m
                </span>
              </div>
            </div>
          </section>

          <StepByStepPanel steps={result.steps} />

          {/* Riwayat Lokal */}
          <section className="no-print rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-blue-700" />
                <h2 className="text-sm font-bold text-slate-900">
                  Riwayat Simpang Tak Bersinyal ({history.length})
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
                Belum ada riwayat tersimpan untuk modul Simpang Tak Bersinyal.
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
                        setInput(item.input);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.input.intersectionName || "Simpang Tanpa Nama"}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Tipe {item.summary.intersectionType} • q ={" "}
                        {formatIdInteger(item.summary.totalFlowSmp)} • C ={" "}
                        {formatIdInteger(item.summary.capacitySmp)} • DJ ={" "}
                        <span className="font-semibold text-slate-800">
                          {formatIdNumber(item.summary.dj, 2)}
                        </span>{" "}
                        • T = {formatIdNumber(item.summary.totalDelaySec, 1)}{" "}
                        det/SMP • LOS {item.summary.losGrade}
                      </p>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setInput(item.input)}
                        className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        Muat
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          unsignalizedHistoryStore.persist(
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
