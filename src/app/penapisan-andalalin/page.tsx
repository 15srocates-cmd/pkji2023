import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { AndalalinClassifier } from "@/components/andalalin/AndalalinClassifier";
import { ANDALALIN_REGULATION } from "@/lib/andalalin";

export const metadata: Metadata = {
  title: "Penapisan Kategori Andalalin — PM 17/2021",
  description:
    "Penapisan tiga langkah mengacu Permenhub PM 17 Tahun 2021: tentukan kategori bangkitan lalu lintas (Tinggi/Sedang/Rendah) dan dokumen wajib dari jenis serta ukuran rencana pembangunan.",
};

export default function AndalalinScreeningPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="relative overflow-hidden rounded-2xl border border-slate-200 bg-hero-mesh p-6 shadow-sm sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-grid-slate"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
              Tahap 1 • Regulasi ANDALALIN • PM 17 Tahun 2021
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Penapisan Kategori Andalalin
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Tiga langkah untuk menetapkan kategori bangkitan lalu lintas dan
              dokumen wajib menurut Lampiran I Permenhub PM 17 Tahun 2021. Hasil
              penapisan menjadi dasar sebelum analisis kinerja jalan dengan PKJI
              2023.
            </p>
          </div>

          <a
            href={ANDALALIN_REGULATION.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50"
          >
            Buka regulasi di JDIH BPK
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      <div className="mt-8">
        <AndalalinClassifier />
      </div>
    </div>
  );
}
