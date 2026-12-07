"use client";

import { useState } from "react";
import { CheckCircle2, Mail } from "lucide-react";

const WAITLIST_STORAGE_KEY = "pkji-studio:waitlist:v1";

const INTEREST_OPTIONS = [
  "Simpang APILL & Non-APILL",
  "Manajemen Proyek & Multi-Skenario ANDALALIN",
  "Ekspor Laporan PDF & Excel (.xlsx)",
  "Import Data Survei 15-Menitan",
];

export function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Konsultan / Praktisi ANDALALIN");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    INTEREST_OPTIONS[0],
    INTEREST_OPTIONS[1],
  ]);
  const [submitted, setSubmitted] = useState(false);

  const toggleInterest = (item: string) => {
    setSelectedInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    try {
      const existing = JSON.parse(
        window.localStorage.getItem(WAITLIST_STORAGE_KEY) ?? "[]"
      ) as unknown[];
      existing.push({
        email: email.trim(),
        role,
        interests: selectedInterests,
        createdAt: new Date().toISOString(),
      });
      window.localStorage.setItem(
        WAITLIST_STORAGE_KEY,
        JSON.stringify(existing)
      );
    } catch {
      // Abaikan jika storage tidak tersedia
    }

    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <h3 className="text-base font-semibold">
              Terima kasih! Minat Anda sudah tercatat.
            </h3>
            <p className="mt-1 text-sm text-emerald-800">
              Email <span className="font-semibold">{email}</span> terdaftar
              pada mode lokal MVP. Saat backend notifikasi aktif, Anda akan
              mendapat akses awal untuk modul Simpang APILL, Proyek ANDALALIN,
              dan ekspor PDF/Excel.
            </p>
            <button
              type="button"
              onClick={() => {
                setEmail("");
                setSubmitted(false);
              }}
              className="mt-3 text-xs font-semibold text-emerald-700 underline hover:text-emerald-900"
            >
              Daftarkan email lain
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="waitlist-email"
            className="block text-sm font-medium text-slate-700"
          >
            Email Anda
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="waitlist-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@instansi.co.id"
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="waitlist-role"
            className="block text-sm font-medium text-slate-700"
          >
            Profesi / Peran
          </label>
          <select
            id="waitlist-role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          >
            <option>Konsultan / Praktisi ANDALALIN</option>
            <option>Mahasiswa Teknik Sipil / Transportasi</option>
            <option>Dosen / Peneliti</option>
            <option>Instansi Pemerintah (Dishub / PUPR)</option>
            <option>Lainnya</option>
          </select>
        </div>
      </div>

      <div className="mt-4">
        <p className="text-sm font-medium text-slate-700">
          Fitur berikutnya yang paling Anda butuhkan:
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {INTEREST_OPTIONS.map((item) => {
            const checked = selectedInterests.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleInterest(item)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  checked
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {checked ? "✓ " : "+ "}
                {item}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Tanpa spam. Hanya pemberitahuan rilis modul baru & akses awal Pro.
        </p>
        <button
          type="submit"
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
        >
          Daftar Waitlist
        </button>
      </div>
    </form>
  );
}
