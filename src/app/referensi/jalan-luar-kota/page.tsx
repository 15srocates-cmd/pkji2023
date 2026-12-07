import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Calculator } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";

export const metadata: Metadata = {
  title: "Panduan & Referensi Jalan Luar Kota PKJI 2023",
  description:
    "Ringkasan alur perhitungan, klasifikasi 5 jenis kendaraan (MP, KS, BB, TB, SM), alinyemen datar/bukit/gunung, dan rumus kapasitas Jalan Luar Kota PKJI 2023.",
};

const INTERURBAN_FORMULAS = [
  {
    step: "Langkah 1",
    title: "Konversi Arus Lalu Lintas (5 Kelas Kendaraan)",
    formula:
      "q = (Q_MP×EMP_MP) + (Q_KS×EMP_KS) + (Q_BB×EMP_BB) + (Q_TB×EMP_TB) + (Q_SM×EMP_SM)",
    detail:
      "Berbeda dengan Jalan Perkotaan, Jalan Luar Kota memisahkan Kendaraan Sedang (KS), Bus Besar (BB), dan Truk Besar (TB) karena pengaruh kelandaian alinyemen (datar, perbukitan, pegunungan) terhadap kendaraan berat sangat signifikan.",
  },
  {
    step: "Langkah 2",
    title: "Kapasitas Ruas Jalan Luar Kota (C)",
    formula: "C = C₀ × FC_LJ × FC_PA × FC_HS",
    detail:
      "Kapasitas dasar C₀ bergantung pada tipe jalan (2/2-TT, 4/2-TT, 4/2-T, 6/2-T) dan alinyemen. Pada Jalan Luar Kota tidak digunakan faktor ukuran kota (FC_UK).",
  },
  {
    step: "Langkah 3",
    title: "Derajat Kejenuhan (D_J)",
    formula: "D_J = q / C",
    detail:
      "Nilai ambang batas kinerja operasional ideal pada PKJI 2023 adalah D_J ≤ 0,85.",
  },
  {
    step: "Langkah 4",
    title: "Kecepatan Arus Bebas MP (V_B)",
    formula: "V_B = (V_BD + V_BL) × FV_BHS × FV_BFJ",
    detail:
      "Menggunakan kecepatan arus bebas dasar sesuai tipe jalan & alinyemen (V_BD), penyesuaian lebar jalur/lajur (V_BL), faktor hambatan samping & bahu (FV_BHS), serta faktor kelas fungsi jalan (FV_BFJ: Arteri, Kolektor, Lokal).",
  },
  {
    step: "Langkah 5",
    title: "Kecepatan Tempuh (V_T) & Waktu Tempuh (w_T)",
    formula: "V_T = f(V_B, D_J)   dan   w_T = (P / V_T) × 60 menit",
    detail:
      "Kecepatan tempuh dihitung dari kurva hubungan V_T vs D_J sesuai tipe jalan, lalu digunakan untuk memperoleh waktu tempuh melintasi segmen sepanjang P km.",
  },
];

export default function InterurbanReferencePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            Referensi Keteknikan • {SITE_CONFIG.guideline.documentCode}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Panduan Perhitungan Jalan Luar Kota (PKJI 2023)
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Ringkasan perbedaan utama, simbol, dan langkah perhitungan analisis
            operasional segmen Jalan Luar Kota menurut PKJI 2023 Bina Marga.
          </p>
        </div>

        <Link
          href="/kalkulator/jalan-luar-kota"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"
        >
          <Calculator className="h-4 w-4" />
          Buka Kalkulator
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {!SITE_CONFIG.verificationBanner.verified && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>{SITE_CONFIG.verificationBanner.message}</p>
        </div>
      )}

      <section className="mt-8 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Alur Rumus Analisis Operasional
        </h2>
        <div className="grid gap-4">
          {INTERURBAN_FORMULAS.map((card) => (
            <article
              key={card.step}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                {card.step}
              </p>
              <h3 className="mt-1 text-base font-bold text-slate-900">
                {card.title}
              </h3>
              <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-900 sm:text-sm">
                {card.formula}
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                {card.detail}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
