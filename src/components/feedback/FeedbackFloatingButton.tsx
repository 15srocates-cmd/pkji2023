"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  MessageSquarePlus,
  Save,
  X,
} from "lucide-react";
import { useState } from "react";
import {
  buildGitHubIssueUrl,
  detectModuleFromPath,
  FEEDBACK_CATEGORY_OPTIONS,
  FEEDBACK_ROLE_OPTIONS,
  feedbackHistoryStore,
  type FeedbackCategory,
  type FeedbackDraft,
} from "@/lib/feedback/feedback";

export function FeedbackFloatingButton() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>("koreksi_pkji");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [pkjiReference, setPkjiReference] = useState("");
  const [senderName, setSenderName] = useState("");
  const [senderRole, setSenderRole] = useState<string>(
    FEEDBACK_ROLE_OPTIONS[0]
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  if (pathname === "/masukan") {
    return null;
  }

  const moduleContext = detectModuleFromPath(pathname);
  const currentCategoryMeta =
    FEEDBACK_CATEGORY_OPTIONS.find((item) => item.value === category) ??
    FEEDBACK_CATEGORY_OPTIONS[0];

  const buildDraft = (): FeedbackDraft => ({
    category,
    moduleContext,
    pagePath: pathname || "/",
    title,
    description,
    pkjiReference,
    senderName,
    senderRole,
  });

  const saveLocally = (sentToGitHub: boolean) => {
    const draft = buildDraft();
    const existing = feedbackHistoryStore.getSnapshot();
    const record = feedbackHistoryStore.createRecord(draft, {
      category: draft.category,
      title: draft.title.trim() || "Masukan tanpa judul",
      moduleContext: draft.moduleContext,
      sentToGitHub,
    });
    feedbackHistoryStore.persist([record, ...existing]);
    return draft;
  };

  const handleSaveOnly = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    saveLocally(false);
    setSavedNotice(
      "Masukan tersimpan di browser Anda. Anda bisa melihat atau mengirimnya ke GitHub kapan saja di halaman /masukan."
    );
    setTitle("");
    setDescription("");
    setPkjiReference("");
  };

  const handleSaveAndOpenGitHub = () => {
    if (!title.trim() || !description.trim()) return;
    const draft = saveLocally(true);
    const url = buildGitHubIssueUrl(draft);
    window.open(url, "_blank", "noopener,noreferrer");
    setSavedNotice(
      "Masukan tersimpan di web & form GitHub Issue dibuka di tab baru."
    );
    setTitle("");
    setDescription("");
    setPkjiReference("");
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setSavedNotice(null);
          setOpen(true);
        }}
        className="no-print fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-xs font-semibold text-white shadow-lg transition-all hover:bg-blue-700"
      >
        <MessageSquarePlus className="h-4 w-4" />
        <span>Beri Masukan</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kirim masukan pengembangan Andalalin Studio"
          className="no-print fixed inset-0 z-50 flex items-end justify-end bg-slate-900/40 p-4 backdrop-blur-[1px] sm:items-center sm:justify-center"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                  Masukan Pengembangan
                </p>
                <h2 className="text-base font-bold text-slate-900">
                  Bantu Sempurnakan Andalalin Studio
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Konteks otomatis:{" "}
                  <span className="font-semibold text-slate-700">
                    {moduleContext}
                  </span>{" "}
                  (<code>{pathname}</code>)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup dialog masukan"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {savedNotice && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <p>{savedNotice}</p>
              </div>
            )}

            <form onSubmit={handleSaveOnly} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="quick-fb-cat"
                  className="block text-xs font-medium text-slate-700"
                >
                  Kategori
                </label>
                <select
                  id="quick-fb-cat"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as FeedbackCategory)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {FEEDBACK_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="quick-fb-title"
                  className="block text-xs font-medium text-slate-700"
                >
                  Judul Singkat *
                </label>
                <input
                  id="quick-fb-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Koreksi nilai FCLJ lebar 6 m atau Usul Simpang APILL"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              {category === "koreksi_pkji" && (
                <div>
                  <label
                    htmlFor="quick-fb-ref"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Nomor Tabel / Halaman PDF PKJI 2023 (opsional)
                  </label>
                  <input
                    id="quick-fb-ref"
                    type="text"
                    value={pkjiReference}
                    onChange={(e) => setPkjiReference(e.target.value)}
                    placeholder="Contoh: Tabel 4-3 hal. 51 (PKJI 2023)"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="quick-fb-desc"
                  className="block text-xs font-medium text-slate-700"
                >
                  Detail Masukan *
                </label>
                <textarea
                  id="quick-fb-desc"
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={currentCategoryMeta.placeholder}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="quick-fb-name"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Nama (opsional)
                  </label>
                  <input
                    id="quick-fb-name"
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Anonim"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="quick-fb-role"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Peran
                  </label>
                  <select
                    id="quick-fb-role"
                    value={senderRole}
                    onChange={(e) => setSenderRole(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    {FEEDBACK_ROLE_OPTIONS.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <Link
                  href="/masukan"
                  onClick={() => setOpen(false)}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  Buka Pusat Masukan & Changelog →
                </Link>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Simpan di Web
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAndOpenGitHub}
                    disabled={!title.trim() || !description.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Kirim ke GitHub
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
