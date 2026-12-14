"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  MessageSquarePlus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { CHANGELOG_ENTRIES, SITE_CONFIG } from "@/config/site";
import {
  buildFeedbackMarkdown,
  buildGitHubIssueUrl,
  FEEDBACK_CATEGORY_OPTIONS,
  FEEDBACK_MODULE_OPTIONS,
  FEEDBACK_ROLE_OPTIONS,
  feedbackHistoryStore,
  type FeedbackCategory,
  type FeedbackDraft,
} from "@/lib/feedback/feedback";

const INITIAL_DRAFT: FeedbackDraft = {
  category: "koreksi_pkji",
  moduleContext: FEEDBACK_MODULE_OPTIONS[0],
  pagePath: "/masukan",
  title: "",
  description: "",
  pkjiReference: "",
  senderName: "",
  senderRole: FEEDBACK_ROLE_OPTIONS[0],
};

function getCategoryLabel(category: FeedbackCategory): string {
  return (
    FEEDBACK_CATEGORY_OPTIONS.find((item) => item.value === category)?.label ??
    category
  );
}

export function FeedbackCenter() {
  const [draft, setDraft] = useState<FeedbackDraft>(INITIAL_DRAFT);
  const items = useSyncExternalStore(
    feedbackHistoryStore.subscribe,
    feedbackHistoryStore.getSnapshot,
    feedbackHistoryStore.getServerSnapshot
  );
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const categoryMeta =
    FEEDBACK_CATEGORY_OPTIONS.find((item) => item.value === draft.category) ??
    FEEDBACK_CATEGORY_OPTIONS[0];

  const canSubmit = Boolean(draft.title.trim() && draft.description.trim());

  const persistDraft = (sentToGitHub: boolean): FeedbackDraft => {
    const cleanDraft: FeedbackDraft = {
      ...draft,
      title: draft.title.trim(),
      description: draft.description.trim(),
      pkjiReference: draft.pkjiReference.trim(),
      senderName: draft.senderName.trim(),
    };
    const record = feedbackHistoryStore.createRecord(cleanDraft, {
      category: cleanDraft.category,
      title: cleanDraft.title,
      moduleContext: cleanDraft.moduleContext,
      sentToGitHub,
    });
    feedbackHistoryStore.persist([record, ...items]);
    return cleanDraft;
  };

  const handleSaveWebOnly = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    persistDraft(false);
    setDraft((prev) => ({
      ...INITIAL_DRAFT,
      category: prev.category,
      moduleContext: prev.moduleContext,
      senderName: prev.senderName,
      senderRole: prev.senderRole,
    }));
    setFeedbackBanner(
      "Masukan berhasil dicatat di browser Anda. Anda dapat menyalinnya sebagai Markdown, mengekspor JSON, atau mengirimkannya ke GitHub Issues kapan saja."
    );
  };

  const handleSaveAndGitHub = () => {
    if (!canSubmit) return;
    const saved = persistDraft(true);
    window.open(buildGitHubIssueUrl(saved), "_blank", "noopener,noreferrer");
    setDraft((prev) => ({
      ...INITIAL_DRAFT,
      category: prev.category,
      moduleContext: prev.moduleContext,
      senderName: prev.senderName,
      senderRole: prev.senderRole,
    }));
    setFeedbackBanner(
      "Masukan tersimpan di web dan halaman GitHub Issue terformat otomatis telah dibuka di tab baru."
    );
  };

  const handleCopyMarkdown = async (id: string, itemDraft: FeedbackDraft) => {
    try {
      await navigator.clipboard.writeText(buildFeedbackMarkdown(itemDraft));
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Abaikan jika clipboard diblokir browser
    }
  };

  const handleExportJson = () => {
    const json = feedbackHistoryStore.buildExportJson(items);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pkji-studio-masukan-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = feedbackHistoryStore.parseImportJson(await file.text());
      const merged = new Map(
        [...imported, ...items].map((entry) => [entry.id, entry])
      );
      feedbackHistoryStore.persist(
        Array.from(merged.values()).sort(
          (a, b) =>
            new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
        )
      );
      setImportError(null);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : "Gagal mengimpor file JSON."
      );
    }
    e.target.value = "";
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Kolom Kiri: Form Masukan + Daftar Catatan di Web */}
      <div className="space-y-6 lg:col-span-7">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="h-5 w-5 text-blue-700" />
              <h2 className="text-base font-bold text-slate-900">
                Formulir Masukan & Koreksi PKJI 2023
              </h2>
            </div>
            <a
              href={SITE_CONFIG.repository.issuesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
            >
              Lihat Semua Issue di GitHub
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Laporkan perbedaan angka tabel/rumus terhadap PDF resmi{" "}
            <strong>{SITE_CONFIG.guideline.documentCode}</strong>, usulkan fitur
            baru, atau laporkan kendala tampilan. Masukan dapat disimpan di web
            dan langsung dikirim ke GitHub Issues dengan format otomatis.
          </p>

          {feedbackBanner && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <p>{feedbackBanner}</p>
            </div>
          )}

          <form onSubmit={handleSaveWebOnly} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="fb-category"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Kategori Masukan
                </label>
                <select
                  id="fb-category"
                  value={draft.category}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      category: e.target.value as FeedbackCategory,
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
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
                  htmlFor="fb-module"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Modul Terkait
                </label>
                <select
                  id="fb-module"
                  value={draft.moduleContext}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, moduleContext: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {FEEDBACK_MODULE_OPTIONS.map((mod) => (
                    <option key={mod} value={mod}>
                      {mod}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="fb-title"
                className="block text-xs font-semibold text-slate-700"
              >
                Judul Singkat *
              </label>
              <input
                id="fb-title"
                type="text"
                required
                value={draft.title}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="Contoh: Verifikasi nilai EMP KS Jalan Perkotaan 2/2-TT"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            {draft.category === "koreksi_pkji" && (
              <div>
                <label
                  htmlFor="fb-pkji-ref"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Referensi Tabel / Halaman PDF PKJI 2023 (opsional)
                </label>
                <input
                  id="fb-pkji-ref"
                  type="text"
                  value={draft.pkjiReference}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, pkjiReference: e.target.value }))
                  }
                  placeholder="Contoh: Tabel 4-2, Halaman 38, PKJI 2023 (09/P/BM/2023)"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="fb-desc"
                className="block text-xs font-semibold text-slate-700"
              >
                Detail Masukan / Temuan *
              </label>
              <textarea
                id="fb-desc"
                required
                rows={4}
                value={draft.description}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, description: e.target.value }))
                }
                placeholder={categoryMeta.placeholder}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="fb-name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Nama / Inisial (opsional)
                </label>
                <input
                  id="fb-name"
                  type="text"
                  value={draft.senderName}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, senderName: e.target.value }))
                  }
                  placeholder="Anonim"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="fb-role"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Peran / Profesi
                </label>
                <select
                  id="fb-role"
                  value={draft.senderRole}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, senderRole: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {FEEDBACK_ROLE_OPTIONS.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="submit"
                disabled={!canSubmit}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                Simpan di Web Saja
              </button>
              <button
                type="button"
                onClick={handleSaveAndGitHub}
                disabled={!canSubmit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ExternalLink className="h-4 w-4" />
                Simpan di Web & Kirim ke GitHub
              </button>
            </div>
          </form>
        </section>

        {/* Catatan Masukan Lokal di Web */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Catatan Masukan Tersimpan di Web ({items.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Tersimpan di browser Anda untuk dicatat, disalin, diekspor ke
                JSON, atau dikirim menyusul ke GitHub Issues.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                disabled={items.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </div>

          {importError && (
            <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {importError}
            </div>
          )}

          {items.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-7 text-center text-xs text-slate-500">
              Belum ada catatan masukan tersimpan di browser ini.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                          {getCategoryLabel(item.summary.category)}
                        </span>
                        <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {item.summary.moduleContext}
                        </span>
                        {item.summary.sentToGitHub && (
                          <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                            Dibuka di GitHub
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-slate-900">
                        {item.input.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        feedbackHistoryStore.persist(
                          items.filter((x) => x.id !== item.id)
                        )
                      }
                      aria-label="Hapus catatan masukan"
                      className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {item.input.pkjiReference && (
                    <p className="mt-1 text-xs font-medium text-amber-800">
                      Acuan PKJI: {item.input.pkjiReference}
                    </p>
                  )}

                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                    {item.input.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-[11px] text-slate-500">
                    <span>
                      {item.input.senderName || "Anonim"} •{" "}
                      {new Date(item.savedAt).toLocaleString("id-ID")}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyMarkdown(item.id, item.input)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Salin Markdown
                          </>
                        )}
                      </button>

                      <a
                        href={buildGitHubIssueUrl(item.input)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 font-semibold text-white hover:bg-blue-700"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Kirim ke GitHub
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Kolom Kanan: Sarana Pengembangan, GitHub Repo & Changelog */}
      <aside className="space-y-6 lg:col-span-5">
        <section className="rounded-2xl border border-blue-200 bg-blue-50/50 p-6">
          <div className="flex items-center gap-2">
            <GitBranch className="h-5 w-5 text-blue-700" />
            <h2 className="text-base font-bold text-slate-900">
              Sarana Pengembangan Terbuka
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Seluruh laporan bug, koreksi tabel PKJI 2023, dan usulan fitur
            dikelola secara transparan melalui repository GitHub{" "}
            <strong>Andalalin Studio</strong>.
          </p>

          <div className="mt-4 flex flex-col gap-2.5">
            <a
              href={SITE_CONFIG.repository.issuesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-between rounded-xl border border-blue-200 bg-white px-4 py-3 text-xs font-semibold text-slate-800 hover:border-blue-400 hover:text-blue-700"
            >
              <span>Daftar Issue & Usulan Fitur (GitHub Issues)</span>
              <ExternalLink className="h-4 w-4 text-blue-700" />
            </a>
            <a
              href={SITE_CONFIG.repository.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-800 hover:border-slate-400"
            >
              <span>Repository Kode Sumber (15srocates-cmd/pkji2023)</span>
              <ExternalLink className="h-4 w-4 text-slate-500" />
            </a>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Log Pengembangan (Changelog)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Catatan pembaruan bertahap selama masa pengembangan MVP.
          </p>

          <div className="mt-4 space-y-4">
            {CHANGELOG_ENTRIES.map((release) => (
              <div
                key={release.version}
                className="relative border-l-2 border-blue-200 pl-4"
              >
                <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-blue-700" />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                    {release.version}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    {release.date}
                  </span>
                </div>
                <h3 className="mt-1 text-sm font-bold text-slate-900">
                  {release.title}
                </h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-600">
                  {release.items.map((bullet, idx) => (
                    <li key={idx}>{bullet}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </aside>
    </div>
  );
}
