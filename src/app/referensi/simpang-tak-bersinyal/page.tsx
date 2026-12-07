import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Calculator } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { INTERSECTION_LOS_BANDS } from "@/lib/pkji2023";

export const metadata: Metadata = {
  title: "Panduan & Referensi Simpang Tak Bersinyal PKJI 2023",
  description:
    "Ringkasan kode tipe simpang (322–444), rumus kapasitas, derajat kejenuhan, tundaan lalu lintas & geometrik, peluang antrian, serta tabel LOS Simpang Tak Bersinyal PKJI 2023.",
};

const UNSIGNALIZED_FORMULAS = [
  {
    step: "Langkah 1",
    title: "Arus Total Simpang & Rasio Gerakan",
    formula:
      "q_TOT = q_mayor + q_minor;  R_BKi = q_BKi/q_TOT;  R_BKa = q_BKa/q_TOT;  R_mi = q_minor/q_TOT",
    detail:
      "Volume kendaraan bermotor jalan mayor dan jalan minor dikonversi ke SMP/jam, lalu dihitung rasio belok kiri (R_BKi), belok kanan (R_BKa), rasio arus minor (R_mi), serta rasio kendaraan tak bermotor (R_KTB).",
  },
  {
    step: "Langkah 2",
    title: "Kapasitas Simpang Tak Bersinyal (C)",
    formula: "C = C₀ × F_LP × F_M × F_UK × F_HS × F_BKi × F_BKa × F_Rmi",
    detail:
      "Kapasitas dasar C₀ sesuai kode tipe simpang (322–444) dikalikan faktor lebar pendekat rata-rata (F_LP), median mayor (F_M), ukuran kota (F_UK), hambatan samping & KTB (F_HS), belok kiri (F_BKi), belok kanan (F_BKa), dan rasio arus minor (F_Rmi).",
  },
  {
    step: "Langkah 3",
    title: "Derajat Kejenuhan Simpang (D_J)",
    formula: "D_J = q_TOT / C",
    detail:
      "Ambang batas ideal operasional PKJI 2023 adalah D_J ≤ 0,85. Nilai lebih besar mengindikasikan kebutuhan rekayasa geometrik, manajemen belok, atau pemasangan APILL.",
  },
  {
    step: "Langkah 4",
    title: "Tundaan Simpang Total (T)",
    formula: "T = T_LL + T_G   (detik/SMP)",
    detail:
      "Tundaan total adalah jumlah Tundaan Lalu Lintas rata-rata simpang (T_LL, fungsi dari D_J) ditambah Tundaan Geometrik (T_G, fungsi dari D_J dan proporsi kendaraan membelok).",
  },
  {
    step: "Langkah 5",
    title: "Peluang Antrian (P_A)",
    formula: "P_A = rentang batas bawah s.d. batas atas (%)",
    detail:
      "Menggambarkan persentase kemungkinan terjadinya antrian lebih dari 2 kendaraan pada pendekat simpang sebagai fungsi dari D_J.",
  },
];

export default function UnsignalizedReferencePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            Referensi Keteknikan • {SITE_CONFIG.guideline.documentCode}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Panduan Simpang Tak Bersinyal (PKJI 2023)
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Ringkasan rumus kapasitas, derajat kejenuhan, tundaan, peluang
            antrian, serta pemetaan LOS simpang untuk penyusunan ANDALALIN.
          </p>
        </div>

        <Link
          href="/kalkulator/simpang-tak-bersinyal"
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
          {UNSIGNALIZED_FORMULAS.map((card) => (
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

      <section className="mt-10 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">
          Tabel Tingkat Pelayanan Simpang (LOS A–F) Berdasarkan Tundaan
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">
          Sebagai pendamping laporan ANDALALIN mengacu{" "}
          <strong>{SITE_CONFIG.guideline.losReference}</strong>:
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                <th className="px-3 py-2.5">LOS</th>
                <th className="px-3 py-2.5">Tundaan Total (T)</th>
                <th className="px-3 py-2.5">Kondisi</th>
                <th className="px-3 py-2.5">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {INTERSECTION_LOS_BANDS.map((band) => (
                <tr key={band.grade}>
                  <td className="px-3 py-2.5 font-mono font-bold text-slate-900">
                    {band.grade}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-700">
                    {band.rangeText}
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-slate-900">
                    {band.label}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">
                    {band.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
