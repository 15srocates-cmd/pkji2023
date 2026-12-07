import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { UnsignalizedCalculator } from "@/components/unsignalized-intersection/UnsignalizedCalculator";

export const metadata: Metadata = {
  title: "Kalkulator Simpang Tak Bersinyal PKJI 2023",
  description:
    "Hitung kapasitas (C), derajat kejenuhan (DJ), tundaan lalu lintas (TLL), tundaan geometrik (TG), tundaan total (T), peluang antrian (PA), dan LOS simpang tak bersinyal sesuai PKJI 2023.",
};

export default function UnsignalizedIntersectionPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="no-print mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            PKJI 2023 • Modul Simpang Non-APILL
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Kalkulator Simpang Tak Bersinyal
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Analisis kapasitas, derajat kejenuhan, tundaan simpang, dan peluang
            antrian pada simpang 3 lengan (322–344) dan simpang 4 lengan
            (422–444).
          </p>
        </div>

        <Link
          href="/referensi/simpang-tak-bersinyal"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <BookOpen className="h-4 w-4 text-blue-700" />
          Panduan Rumus & Tabel
        </Link>
      </div>

      <UnsignalizedCalculator />
    </div>
  );
}
