import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Layers,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { WaitlistForm } from "@/components/waitlist/WaitlistForm";
import { PKJI_MODULES, SITE_CONFIG } from "@/config/site";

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
      <section className="border-b border-slate-200 bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-800">
              Mengacu {SITE_CONFIG.guideline.fullName} (
              {SITE_CONFIG.guideline.documentCode})
            </span>

            <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Hitung Kapasitas Jalan{" "}
              <span className="text-blue-700">PKJI 2023</span> Lebih Cepat,
              Rapi, dan Mudah Diaudit
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              {SITE_CONFIG.name} membantu praktisi ANDALALIN, konsultan
              transportasi, dan mahasiswa teknik sipil menghitung kinerja ruas
              jalan tanpa ribet rumus Excel—dilengkapi rincian perhitungan
              otomatis dan sketsa potongan melintang interaktif.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/kalkulator/jalan-perkotaan"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-800"
              >
                <Calculator className="h-4 w-4" />
                Jalan Perkotaan
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/kalkulator/jalan-luar-kota"
                className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-semibold text-blue-800 transition-colors hover:bg-blue-100"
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

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Gratis dicoba tanpa login
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Semua tipe jalan perkotaan (2/2-TT, 4/2-T, 6/2-T, 8/2-T, 1 arah)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Termasuk LOS A–F & status DJ ≤ 0,85
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Keunggulan */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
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
                Arsitektur Modular PKJI 2023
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
                  className={`flex flex-col justify-between rounded-2xl border p-5 ${
                    isAvailable
                      ? "border-blue-200 bg-blue-50/40"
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
                        href="/#waitlist"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
                      >
                        Dapatkan kabar saat rilis →
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Waitlist / Pro Features */}
      <section
        id="waitlist"
        className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mb-8 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/70 px-3 py-1 text-xs font-semibold text-slate-700">
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Rencana Versi Pro & Modul Berikutnya
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            Butuh Simpang APILL, Workspace Proyek, atau Ekspor PDF/Excel?
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Gabung daftar tunggu untuk mendapatkan notifikasi rilis modul
            berikutnya dan kesempatan uji coba awal fitur Pro untuk penyusunan
            ANDALALIN.
          </p>
        </div>

        <WaitlistForm />
      </section>
    </div>
  );
}
