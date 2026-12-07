import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Calculator } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { URBAN_LOS_BANDS } from "@/lib/pkji2023";

export const metadata: Metadata = {
  title: "Panduan & Referensi Rumus Jalan Perkotaan PKJI 2023",
  description:
    "Ringkasan alur perhitungan, simbol, rumus kapasitas, derajat kejenuhan, kecepatan arus bebas, dan kecepatan tempuh Jalan Perkotaan menurut PKJI 2023 Bina Marga.",
};

const FORMULA_CARDS = [
  {
    step: "Langkah 1",
    title: "Konversi Arus Lalu Lintas ke SMP/jam",
    formula: "q = (Q_MP × EMP_MP) + (Q_KS × EMP_KS) + (Q_SM × EMP_SM)",
    detail:
      "Volume jam puncak per jenis kendaraan (Mobil Penumpang MP, Kendaraan Sedang/Berat perkotaan KS, dan Sepeda Motor SM) dikalikan dengan nilai Ekivalensi Mobil Penumpang (EMP) sesuai tipe jalan dan total arus kendaraan.",
  },
  {
    step: "Langkah 2",
    title: "Perhitungan Kapasitas Ruas Jalan (C)",
    formula: "C = C₀ × FC_LJ × FC_PA × FC_HS × FC_UK",
    detail:
      "Kapasitas dasar C₀ dikoreksi oleh faktor lebar jalur/lajur (FC_LJ), faktor pemisah arah (FC_PA, khusus 2/2-TT), faktor hambatan samping dan bahu/kereb (FC_HS), serta faktor ukuran kota (FC_UK).",
  },
  {
    step: "Langkah 3",
    title: "Derajat Kejenuhan (D_J)",
    formula: "D_J = q / C",
    detail:
      "Menjadi indikator kinerja utama pada PKJI 2023. Nilai batas ideal operasional yang disarankan pedoman adalah D_J ≤ 0,85. Nilai di atas 0,85 menandakan kebutuhan penanganan lalu lintas atau peningkatan kapasitas.",
  },
  {
    step: "Langkah 4",
    title: "Kecepatan Arus Bebas MP (V_B)",
    formula: "V_B = (V_BD + V_BL) × FV_BHS × FV_BUK",
    detail:
      "Kecepatan arus bebas dasar (V_BD) ditambah penyesuaian lebar jalur/lajur (V_BL), kemudian dikalikan faktor hambatan samping & bahu/kereb (FV_BHS) serta faktor ukuran kota (FV_BUK).",
  },
  {
    step: "Langkah 5",
    title: "Kecepatan Tempuh (V_T) & Waktu Tempuh (w_T)",
    formula: "V_T = f(V_B, D_J)   dan   w_T = (P / V_T) × 60 menit",
    detail:
      "Kecepatan tempuh ditentukan dari kurva hubungan V_T terhadap D_J dan V_B sesuai tipe jalan. Waktu tempuh diperoleh dari panjang segmen P (km) dibagi V_T (km/jam).",
  },
];

export default function UrbanRoadReferencePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            Referensi Keteknikan • {SITE_CONFIG.guideline.documentCode}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Panduan Perhitungan Jalan Perkotaan (PKJI 2023)
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Ringkasan struktur rumus, parameter input, serta perbedaan antara
            kriteria kinerja formal PKJI 2023 dan Indeks Tingkat Pelayanan (LOS)
            pada dokumen ANDALALIN.
          </p>
        </div>

        <Link
          href="/kalkulator/jalan-perkotaan"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800"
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

      {/* Alur Rumus */}
      <section className="mt-8 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Alur Rumus Analisis Operasional
        </h2>
        <div className="grid gap-4">
          {FORMULA_CARDS.map((card) => (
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

      {/* Tabel LOS Pendamping */}
      <section className="mt-10 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">
          Catatan Tingkat Pelayanan (LOS A–F) untuk ANDALALIN
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          PKJI 2023 secara formal mengevaluasi kinerja jalan perkotaan dengan{" "}
          <strong>Derajat Kejenuhan (D_J ≤ 0,85)</strong>,{" "}
          <strong>Kecepatan Tempuh (V_T)</strong>, dan{" "}
          <strong>Waktu Tempuh (w_T)</strong>. Untuk memudahkan penyusunan
          dokumen ANDALALIN, {SITE_CONFIG.name} juga menampilkan pemetaan LOS
          A–F sebagai indikator pendamping mengacu pada{" "}
          <strong>{SITE_CONFIG.guideline.losReference}</strong>:
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                <th className="px-3 py-2.5">LOS</th>
                <th className="px-3 py-2.5">Rentang D_J (V/C)</th>
                <th className="px-3 py-2.5">Kondisi Arus</th>
                <th className="px-3 py-2.5">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {URBAN_LOS_BANDS.map((band) => (
                <tr key={band.grade}>
                  <td className="px-3 py-2.5 font-mono font-bold text-slate-900">
                    {band.grade}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-700">
                    {band.djRangeText}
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
