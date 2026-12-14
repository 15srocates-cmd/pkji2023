import type { Metadata } from "next";
import { FeedbackCenter } from "@/components/feedback/FeedbackCenter";

export const metadata: Metadata = {
  title: "Pusat Masukan & Pengembangan",
  description:
    "Kirim masukan pengembangan, laporkan bug, ajukan koreksi rumus/tabel PKJI 2023, dan pantau changelog Andalalin Studio melalui web maupun GitHub Issues.",
};

export default function FeedbackPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
          Kolaborasi & Pengembangan Berkelanjutan
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Pusat Masukan & Sarana Pengembangan
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Andalalin Studio sedang dikembangkan secara aktif. Masukan dari praktisi
          ANDALALIN, konsultan, dosen, dan mahasiswa sangat membantu untuk
          memverifikasi akurasi tabel PKJI 2023 serta menentukan prioritas modul
          berikutnya.
        </p>
      </div>

      <FeedbackCenter />
    </div>
  );
}
