import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  FileCheck2,
  Layers,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { PKJI_MODULES, SITE_CONFIG } from "@/config/site";

const PENAPISAN_STEPS = [
  {
    step: "1",
    title: "Identifikasi jenis kegiatan",
    description:
      "Pilih kelompok dan jenis rencana pembangunan: pusat kegiatan, perumahan dan permukiman, infrastruktur, atau kegiatan lainnya.",
    citation: "Lampiran I PM 17/2021, hlm. 45–50",
  },
  {
    step: "2",
    title: "Masukkan ukuran atau kriteria",
    description:
      "Luas lantai atau lahan, jumlah unit, tempat tidur, siswa, dispenser, hingga bangkitan perjalanan per jam dan per hari.",
    citation: "Lampiran I — kolom ukuran/kriteria",
  },
  {
    step: "3",
    title: "Tetapkan kategori & dokumen",
    description:
      "Tinggi → Dokumen Andalalin, Sedang → Rekomendasi Teknis, Rendah → Standar Teknis, disertai dasar band yang cocok.",
    citation: "Lampiran I — kolom kategori & dokumen",
  },
];

const HERO_STATS = [
  { value: "52", label: "Jenis kegiatan Lampiran I" },
  { value: "4", label: "Kelompok rencana" },
  { value: "3", label: "Kategori & dokumen" },
  { value: "6", label: "Modul PKJI 2023" },
];

const FEATURES = [
  {
    icon: Calculator,
    title: "Transparan Langkah Demi Langkah",
    description:
      "Bukan sekadar angka akhir—setiap rumus (q, C, DJ, VB, VT, waktu tempuh) ditampilkan lengkap dengan substitusi angka dan faktor koreksinya.",
  },
  {
    icon: Layers,
    title: "Sketsa Potongan Melintang SVG Otomatis",
    description:
      "Visualisasi geometrik jalan berubah seketika saat Anda mengatur tipe jalan, lebar jalur/lajur, median, serta bahu atau kereb.",
  },
  {
    icon: Printer,
    title: "Siap Cetak untuk Lampiran ANDALALIN",
    description:
      "Tampilan ramah cetak (@media print) untuk langsung Save as PDF, plus label LOS A–F pendamping acuan Permenhub 96/2015.",
  },
  {
    icon: ShieldCheck,
    title: "Langsung Pakai Tanpa Login",
    description:
      "Riwayat perhitungan tersimpan di browser Anda dan bisa diekspor/impor dalam format JSON kapan saja.",
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-hero-mesh">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-grid-slate"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-blue-800 shadow-sm backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                Tahap 1 — Penapisan Andalalin • PM 17/2021
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                Tahap 2 — {SITE_CONFIG.guideline.name} (
                {SITE_CONFIG.guideline.documentCode})
              </span>
            </div>

            <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Tetapkan Kewajiban{" "}
              <span className="text-blue-700">Andalalin</span>, Lalu Hitung
              Kinerja Jalan PKJI 2023
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              {SITE_CONFIG.name} menyatukan dua tahap kerja praktisi ANDALALIN:
              menetapkan kewajiban Andalalin menurut PM 17/2021, lalu menghitung
              kinerja ruas dan simpang menurut PKJI 2023—transparan langkah demi
              langkah dan siap cetak.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/penapisan-andalalin"
                className="group inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-700/20 transition hover:-translate-y-0.5 hover:bg-blue-800"
              >
                <FileCheck2 className="h-4 w-4" />
                Penapisan Andalalin
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/kalkulator/jalan-perkotaan"
                className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-semibold text-blue-800 transition-colors hover:bg-blue-100"
              >
                <Calculator className="h-4 w-4" />
                Jalan Perkotaan
              </Link>
              <Link
                href="/kalkulator/jalan-luar-kota"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
              >
                <Calculator className="h-4 w-4" />
                Jalan Luar Kota
              </Link>
              <Link
                href="/kalkulator/simpang-tak-bersinyal"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
              >
                <Calculator className="h-4 w-4" />
                Simpang Tak Bersinyal
              </Link>
              <Link
                href="/referensi/jalan-perkotaan"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
              >
                <BookOpen className="h-4 w-4" />
                Panduan
              </Link>
            </div>

            <div className="mx-auto mt-10 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
              {HERO_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200/80 bg-white/70 px-4 py-3 text-left shadow-sm backdrop-blur"
                >
                  <p className="font-mono text-xl font-bold tracking-tight text-slate-900">
                    {stat.value}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-500">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-5 text-xs text-slate-500">
              Gratis dicoba tanpa login • Progres tersimpan di browser Anda
            </p>
          </div>
        </div>
      </section>

      {/* Tahap 1 — Penapisan Andalalin */}
      <section
        id="penapisan"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            Tahap 1 • Regulasi ANDALALIN
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Penapisan Andalalin — PM 17 Tahun 2021
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Tentukan lebih dulu kewajiban Andalalin: kategori bangkitan lalu
            lintas dan dokumen yang harus disusun. Tiga langkah mengikuti
            Lampiran I, lengkap dengan rujukan pasal dan halaman.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-3">
          {PENAPISAN_STEPS.map((step) => (
            <div
              key={step.step}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-800 font-mono text-xs font-bold text-white shadow-sm">
                {step.step}
              </span>
              <h3 className="mt-3 text-sm font-bold text-slate-900">
                {step.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {step.description}
              </p>
              <p className="mt-3 text-[11px] font-medium text-slate-500">
                {step.citation}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/penapisan-andalalin"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-800"
          >
            <FileCheck2 className="h-4 w-4" />
            Buka Penapisan Andalalin
            <ArrowRight className="h-4 w-4" />
          </Link>
          <p className="text-xs text-slate-500">
            Hasil penapisan menjadi dasar penyusunan dokumen ANDALALIN.
          </p>
        </div>
      </section>

      {/* Roadmap 6 Modul PKJI 2023 */}
      <section
        id="roadmap"
        className="border-y border-slate-200 bg-white py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                Tahap 2 • Pedoman PKJI 2023
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Cakupan 6 Modul Pedoman Kapasitas Jalan Indonesia
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Saat ini sudah tersedia 3 modul aktif:{" "}
                <strong>Jalan Perkotaan</strong>,{" "}
                <strong>Jalan Luar Kota</strong>, dan{" "}
                <strong>Simpang Tak Bersinyal</strong>. Modul Simpang APILL,
                Jalan Bebas Hambatan, dan Jalinan/Bundaran sedang dalam tahap
                pengembangan berikutnya.
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {PKJI_MODULES.map((mod) => {
              const isAvailable = mod.status === "available";
              return (
                <div
                  key={mod.id}
                  className={`flex flex-col justify-between rounded-2xl border p-5 transition hover:-translate-y-0.5 hover:shadow-md ${
                    isAvailable
                      ? "border-blue-200 bg-gradient-to-br from-blue-50/80 to-white"
                      : "border-slate-200 bg-slate-50/60"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
                        {mod.code}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isAvailable
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {isAvailable ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" />
                            Tersedia ({mod.phase})
                          </>
                        ) : (
                          <>
                            <Clock className="h-3 w-3" />
                            Segera ({mod.phase})
                          </>
                        )}
                      </span>
                    </div>

                    <h3 className="mt-3 text-base font-bold text-slate-900">
                      {mod.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {mod.description}
                    </p>
                  </div>

                  <div className="mt-5">
                    {isAvailable ? (
                      <Link
                        href={mod.href}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
                      >
                        Buka Kalkulator
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : (
                      <Link
                        href="/masukan"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
                      >
                        Usulkan prioritas modul ini →
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Keunggulan */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Dirancang Khusus untuk Alur Kerja Teknik Lalu Lintas
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Fokus pada akurasi, kejelasan langkah perhitungan, dan kemudahan
              dokumentasi—bukan sekadar kotak hitam angka.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-sm font-bold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

    </div>
  );
}
