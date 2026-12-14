import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";

export function Footer() {
  return (
    <footer className="no-print border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <p className="text-base font-bold text-slate-900">
              {SITE_CONFIG.name}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Alat bantu dua tahap untuk praktisi ANDALALIN: penapisan kewajiban
              Andalalin menurut{" "}
              <span className="font-medium text-slate-800">
                Permenhub PM 17 Tahun 2021
              </span>
              , lalu perhitungan kinerja ruas dan simpang berbasis{" "}
              <span className="font-medium text-slate-800">
                {SITE_CONFIG.guideline.fullName}
              </span>{" "}
              ({SITE_CONFIG.guideline.documentCode}).
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900">Modul Aktif</p>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
              <li>
                <Link
                  href="/kalkulator/jalan-perkotaan"
                  className="hover:text-blue-700"
                >
                  Kalkulator Jalan Perkotaan
                </Link>
              </li>
              <li>
                <Link
                  href="/kalkulator/jalan-luar-kota"
                  className="hover:text-blue-700"
                >
                  Kalkulator Jalan Luar Kota
                </Link>
              </li>
              <li>
                <Link
                  href="/kalkulator/simpang-tak-bersinyal"
                  className="hover:text-blue-700"
                >
                  Kalkulator Simpang Tak Bersinyal
                </Link>
              </li>
              <li>
                <Link href="/masukan" className="hover:text-blue-700">
                  Pusat Masukan & Changelog
                </Link>
              </li>
              <li>
                <a
                  href={SITE_CONFIG.repository.issuesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-blue-700"
                >
                  GitHub Issues (Lapor Bug / Fitur)
                </a>
              </li>
              <li>
                <Link href="/#roadmap" className="hover:text-blue-700">
                  Roadmap 6 Modul PKJI 2023
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900">
              Catatan Keteknikan
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Acuan utama: {SITE_CONFIG.guideline.publisher}. Label Tingkat
              Pelayanan (LOS A–F) ditampilkan sebagai informasi pendamping
              dokumen ANDALALIN mengacu {SITE_CONFIG.guideline.losReference}.
              Selalu lakukan pemeriksaan ulang oleh tenaga ahli sebelum
              pengesahan dokumen resmi.
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-200 pt-6 text-xs text-slate-500">
          © 2026 {SITE_CONFIG.name}. Dibangun untuk praktisi transportasi,
          konsultan ANDALALIN, dan mahasiswa teknik sipil Indonesia.
        </div>
      </div>
    </footer>
  );
}
