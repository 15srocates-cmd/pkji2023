import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { InterurbanRoadCalculator } from "@/components/interurban-road/InterurbanRoadCalculator";

export const metadata: Metadata = {
  title: "Kalkulator Jalan Luar Kota PKJI 2023",
  description:
    "Hitung kapasitas (C), derajat kejenuhan (DJ), kecepatan arus bebas (VB), kecepatan tempuh (VT), waktu tempuh, dan LOS ruas jalan luar kota sesuai PKJI 2023.",
};

export default function InterurbanRoadCalculatorPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="no-print mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            PKJI 2023 • Modul Jalan Luar Kota
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Kalkulator Jalan Luar Kota
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Analisis operasional ruas jalan antar kota untuk tipe 2/2-TT, 4/2-TT,
            4/2-T, dan 6/2-T pada alinyemen datar, perbukitan, maupun
            pegunungan.
          </p>
        </div>

        <Link
          href="/referensi/jalan-luar-kota"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <BookOpen className="h-4 w-4 text-blue-700" />
          Panduan Rumus & Tabel
        </Link>
      </div>

      <InterurbanRoadCalculator />
    </div>
  );
}
