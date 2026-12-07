"use client";

import { useRef } from "react";
import { Download, History, Trash2, Upload } from "lucide-react";
import { formatIdInteger, formatIdNumber } from "@/lib/pkji2023";
import type { SavedUrbanCalculation } from "@/lib/storage/history";

interface HistoryPanelProps {
  items: SavedUrbanCalculation[];
  onLoad: (item: SavedUrbanCalculation) => void;
  onDelete: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => void;
  importError: string | null;
}

export function HistoryPanel({
  items,
  onLoad,
  onDelete,
  onExportJson,
  onImportJson,
  importError,
}: HistoryPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onImportJson(text);
    e.target.value = "";
  };

  return (
    <section className="no-print rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-blue-700" />
          <h2 className="text-sm font-bold text-slate-900">
            Riwayat Perhitungan Lokal ({items.length})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportJson}
            disabled={items.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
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
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      <p className="mt-1 text-xs text-slate-500">
        Tersimpan otomatis di browser Anda (<code>localStorage</code>) tanpa
        perlu akun. Gunakan Export/Import JSON untuk mencadangkan atau berbagi
        file antar perangkat.
      </p>

      {importError && (
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {importError}
        </div>
      )}

      {items.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
          Belum ada riwayat tersimpan. Klik tombol{" "}
          <span className="font-semibold text-slate-700">Simpan Riwayat</span>{" "}
          di atas untuk menyimpan skenario perhitungan ini.
        </div>
      ) : (
        <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 p-3 hover:bg-slate-50"
            >
              <button
                type="button"
                onClick={() => onLoad(item)}
                className="min-w-0 flex-1 text-left"
              >
                <p className="truncate text-sm font-semibold text-slate-900">
                  {item.input.segmentName || "Segmen Tanpa Nama"}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">
                    {item.summary.roadType}
                  </span>{" "}
                  • q = {formatIdInteger(item.summary.totalFlowSmp)} SMP/jam • C
                  = {formatIdInteger(item.summary.capacitySmp)} SMP/jam • DJ ={" "}
                  <span className="font-semibold text-slate-800">
                    {formatIdNumber(item.summary.dj, 2)}
                  </span>{" "}
                  • LOS {item.summary.losGrade}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {new Date(item.savedAt).toLocaleString("id-ID")}
                </p>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onLoad(item)}
                  className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                >
                  Muat
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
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
  );
}
