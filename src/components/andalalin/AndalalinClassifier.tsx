"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FileCheck2, RotateCcw } from "lucide-react";
import {
  ANDALALIN_DOCUMENTS,
  ANDALALIN_GROUPS,
  type AndalalinCategory,
  type AndalalinDetermination,
  type AndalalinGroupId,
  determineAndalalin,
  getAndalalinGroup,
  getAndalalinType,
} from "@/lib/andalalin";
import { track } from "@/lib/analytics/umami";
import { AndalalinReferenceTable } from "./AndalalinReferenceTable";

const CATEGORY_BADGE_CLASS: Record<AndalalinCategory, string> = {
  tinggi: "border-rose-200 bg-rose-50 text-rose-800",
  sedang: "border-amber-200 bg-amber-50 text-amber-900",
  rendah: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

const CATEGORY_CARD_CLASS: Record<AndalalinCategory, string> = {
  tinggi: "border-rose-200 ring-1 ring-rose-100",
  sedang: "border-amber-200 ring-1 ring-amber-100",
  rendah: "border-emerald-200 ring-1 ring-emerald-100",
};

const STEP_DENSITY = ["Jenis kegiatan", "Ukuran / kriteria", "Kategori & dokumen"];

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const labelClass = "text-xs font-semibold text-slate-700";

function parseOrZero(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function StepHeading({
  step,
  title,
  citation,
}: {
  step: number;
  title: string;
  citation: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-800 font-mono text-xs font-bold text-white shadow-sm">
        {step}
      </span>
      <div>
        <h2 className="text-sm font-bold text-slate-900">
          Langkah {step} — {title}
        </h2>
        <p className="mt-0.5 text-[11px] font-medium text-slate-500">{citation}</p>
      </div>
    </div>
  );
}

export function AndalalinClassifier() {
  const [groupId, setGroupId] = useState<AndalalinGroupId>("pusat-kegiatan");
  const [typeId, setTypeId] = useState<string>(ANDALALIN_GROUPS[0].types[0].id);
  const [sizeValue, setSizeValue] = useState("");
  const [peakTrips, setPeakTrips] = useState("");
  const [dailyTrips, setDailyTrips] = useState("");

  const selectedGroup = getAndalalinGroup(groupId) ?? ANDALALIN_GROUPS[0];
  const selectedType = getAndalalinType(typeId) ?? selectedGroup.types[0];

  const hasSizeInput =
    selectedType.kind === "metric"
      ? sizeValue.trim() !== ""
      : selectedType.kind === "trip"
        ? peakTrips.trim() !== "" || dailyTrips.trim() !== ""
        : true;

  const result = useMemo<AndalalinDetermination | null>(() => {
    const type = getAndalalinType(typeId);
    if (!type) return null;

    if (type.kind === "fixed") {
      return determineAndalalin({ typeId });
    }

    if (type.kind === "metric") {
      const trimmed = sizeValue.trim();
      if (trimmed === "") return null;
      const parsed = Number.parseFloat(trimmed);
      if (!Number.isFinite(parsed)) return null;
      return determineAndalalin({ typeId, sizeValue: parsed });
    }

    if (peakTrips.trim() === "" && dailyTrips.trim() === "") return null;
    return determineAndalalin({
      typeId,
      peakTripsPerHour: parseOrZero(peakTrips),
      dailyTripsPerDay: parseOrZero(dailyTrips),
    });
  }, [typeId, sizeValue, peakTrips, dailyTrips]);

  const resultAccentClass =
    result?.status === "wajib" ? CATEGORY_CARD_CLASS[result.category] : "border-slate-200";

  const trackedEvents = useRef<Set<string>>(new Set());

  function trackOnce(key: string, event: string, data: Record<string, string>) {
    if (trackedEvents.current.has(key)) return;
    trackedEvents.current.add(key);
    track(event, data);
  }

  useEffect(() => {
    if (!hasSizeInput) return;
    const key = `langkah-2:${typeId}`;
    if (trackedEvents.current.has(key)) return;
    trackedEvents.current.add(key);
    track("penapisan-langkah-2", { jenis: typeId });
  }, [hasSizeInput, typeId]);

  useEffect(() => {
    if (result === null) return;
    const kategori = result.status === "wajib" ? result.category : "tidak-valid";
    const key = `langkah-3:${result.status}:${kategori}:${typeId}`;
    if (trackedEvents.current.has(key)) return;
    trackedEvents.current.add(key);
    track("penapisan-langkah-3", {
      status: result.status,
      kategori,
      jenis: typeId,
    });
  }, [result, typeId]);

  function handleGroupChange(nextGroupId: AndalalinGroupId) {
    const group = getAndalalinGroup(nextGroupId) ?? ANDALALIN_GROUPS[0];
    setGroupId(group.id);
    setTypeId(group.types[0].id);
    setSizeValue("");
    setPeakTrips("");
    setDailyTrips("");
    trackOnce(
      `langkah-1:${group.id}`,
      "penapisan-langkah-1",
      { kelompok: group.id },
    );
  }

  function handleTypeChange(nextTypeId: string) {
    setTypeId(nextTypeId);
    setSizeValue("");
    setPeakTrips("");
    setDailyTrips("");
    trackOnce(
      `langkah-1:${nextTypeId}`,
      "penapisan-langkah-1",
      { jenis: nextTypeId },
    );
  }

  function handleReset() {
    const firstGroup = ANDALALIN_GROUPS[0];
    setGroupId(firstGroup.id);
    setTypeId(firstGroup.types[0].id);
    setSizeValue("");
    setPeakTrips("");
    setDailyTrips("");
    trackedEvents.current.clear();
    track("penapisan-reset");
  }

  return (
    <div>
      <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 to-white p-4 text-xs leading-relaxed text-blue-900">
        Penapisan mengikuti urutan Lampiran I: <strong>jenis kegiatan</strong> →{" "}
        <strong>ukuran/kriteria</strong> → <strong>kategori &amp; dokumen</strong>.
        Rencana yang berada di bawah ambang ukuran tetap dapat wajib Andalalin
        bila menimbulkan dampak lalu lintas (Pasal 2 PM 17/2021).
      </div>

      <ol className="mt-4 grid grid-cols-3 gap-2 text-[11px] font-semibold">
        {STEP_DENSITY.map((label, index) => {
          const done =
            index === 0 ? true : index === 1 ? hasSizeInput : result !== null;
          return (
            <li
              key={label}
              className={`rounded-xl border px-3 py-2 leading-snug ${
                done
                  ? "border-blue-200 bg-blue-50 text-blue-800"
                  : "border-slate-200 bg-white text-slate-500"
              }`}
            >
              <span className="font-mono">{index + 1}.</span> {label}
            </li>
          );
        })}
      </ol>

      <div className="mt-4 space-y-4">
        <section
          id="langkah-1"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <StepHeading
            step={1}
            title="Identifikasi jenis rencana pembangunan"
            citation={`Acuan: Lampiran I PM 17/2021 — daftar jenis kegiatan, hlm. ${selectedType.page}`}
          />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="andalalin-group" className={labelClass}>
                Kelompok rencana pembangunan
              </label>
              <select
                id="andalalin-group"
                className={`mt-1.5 ${inputClass}`}
                value={groupId}
                onChange={(event) =>
                  handleGroupChange(event.target.value as AndalalinGroupId)
                }
              >
                {ANDALALIN_GROUPS.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="andalalin-type" className={labelClass}>
                Jenis rencana pembangunan
              </label>
              <select
                id="andalalin-type"
                className={`mt-1.5 ${inputClass}`}
                value={selectedType.id}
                onChange={(event) => handleTypeChange(event.target.value)}
              >
                {selectedGroup.types.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section
          id="langkah-2"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <StepHeading
            step={2}
            title="Masukkan ukuran atau kriteria bangkitan"
            citation={`Acuan: Lampiran I PM 17/2021 — kolom ukuran/kriteria, hlm. ${selectedType.page}`}
          />
          <div className="mt-4">
            {selectedType.kind === "metric" && (
              <div>
                <label htmlFor="andalalin-size" className={labelClass}>
                  {selectedType.metric.label}
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="andalalin-size"
                    type="number"
                    min={0}
                    step={selectedType.metric.step}
                    value={sizeValue}
                    placeholder="Masukkan nilai"
                    onChange={(event) => setSizeValue(event.target.value)}
                    className={`${inputClass} pr-20`}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                    {selectedType.metric.unit}
                  </span>
                </div>
              </div>
            )}

            {selectedType.kind === "trip" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="andalalin-peak" className={labelClass}>
                    Perjalanan baru pada jam sibuk
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="andalalin-peak"
                      type="number"
                      min={0}
                      step={1}
                      value={peakTrips}
                      placeholder="Masukkan nilai"
                      onChange={(event) => setPeakTrips(event.target.value)}
                      className={`${inputClass} pr-28`}
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                      kendaraan/jam
                    </span>
                  </div>
                </div>
                <div>
                  <label htmlFor="andalalin-daily" className={labelClass}>
                    Perjalanan baru per hari
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="andalalin-daily"
                      type="number"
                      min={0}
                      step={1}
                      value={dailyTrips}
                      placeholder="Masukkan nilai"
                      onChange={(event) => setDailyTrips(event.target.value)}
                      className={`${inputClass} pr-28`}
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                      kendaraan/hari
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 sm:col-span-2">
                  Isi minimal satu; kosong dianggap 0.
                </p>
              </div>
            )}

            {selectedType.kind === "fixed" && (
              <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                {selectedType.sizeDescription} — kategori ditetapkan langsung
                oleh Lampiran I, tanpa ambang ukuran.
              </p>
            )}
          </div>
        </section>

        <section
          id="langkah-3"
          aria-live="polite"
          className={`rounded-2xl border bg-white p-5 shadow-xs transition ${resultAccentClass}`}
        >
          <StepHeading
            step={3}
            title="Kategori bangkitan & dokumen wajib"
            citation="Acuan: Lampiran I PM 17/2021 — kolom kategori & dokumen"
          />
          <div className="mt-4">
            {result === null ? (
              <div>
                <p className="text-sm text-slate-500">
                  Masukkan ukuran atau nilai perjalanan untuk melihat penetapan.
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-rose-800">
                    Tinggi → Dokumen Andalalin
                  </span>
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-900">
                    Sedang → Rekomendasi Teknis
                  </span>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-800">
                    Rendah → Standar Teknis
                  </span>
                </div>
              </div>
            ) : result.status === "wajib" ? (
              <div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${CATEGORY_BADGE_CLASS[result.category]}`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {result.categoryLabel}
                </span>
                <p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <FileCheck2 className="h-4 w-4 text-blue-700" />
                  Wajib: {result.documentLabel}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {ANDALALIN_DOCUMENTS[result.category].description}
                </p>
                <dl className="mt-4 space-y-1.5 text-xs">
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold text-slate-700">Dasar band:</dt>
                    <dd className="text-slate-600">{result.matchedRule}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold text-slate-700">Rujukan:</dt>
                    <dd className="text-slate-600">{result.legalBasis}</dd>
                  </div>
                </dl>
              </div>
            ) : result.status === "tidak_wajib" ? (
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Di bawah ambang
                </span>
                <h3 className="mt-3 flex items-center gap-2 text-base font-bold text-slate-900">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Tidak termasuk ambang wajib Lampiran I
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {result.reason}
                </p>
                <p className="mt-2 text-xs text-slate-500">{result.legalBasis}</p>
              </div>
            ) : (
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Perlu koreksi
                </span>
                <h3 className="mt-3 flex items-center gap-2 text-base font-bold text-slate-900">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Input belum valid
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {result.reason}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Mulai ulang
        </button>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Alat bantu penyaringan awal. Penetapan resmi tetap dilakukan instansi
        berwenang; rencana di bawah ambang ukuran tetap dapat wajib Andalalin
        bila menimbulkan dampak lalu lintas (Pasal 2 PM 17/2021).
      </p>

      <details className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
        <summary className="cursor-pointer text-sm font-bold text-slate-900">
          Acuan lengkap: Lampiran I PM 17/2021 (hlm. 45–50)
        </summary>
        <AndalalinReferenceTable />
      </details>
    </div>
  );
}
