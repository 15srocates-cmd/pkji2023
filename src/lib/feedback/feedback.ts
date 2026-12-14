import { SITE_CONFIG } from "@/config/site";
import { createLocalHistoryStore } from "@/lib/storage/createHistoryStore";

export type FeedbackCategory =
  | "koreksi_pkji"
  | "usulan_fitur"
  | "bug"
  | "saran";

export interface FeedbackDraft {
  category: FeedbackCategory;
  moduleContext: string;
  pagePath: string;
  title: string;
  description: string;
  pkjiReference: string;
  senderName: string;
  senderRole: string;
}

export interface FeedbackSummary {
  category: FeedbackCategory;
  title: string;
  moduleContext: string;
  sentToGitHub: boolean;
}

export const FEEDBACK_CATEGORY_OPTIONS: readonly {
  value: FeedbackCategory;
  label: string;
  githubLabel: string;
  titlePrefix: string;
  placeholder: string;
}[] = [
  {
    value: "koreksi_pkji",
    label: "Koreksi Rumus / Tabel PKJI 2023",
    githubLabel: "pkji-verification",
    titlePrefix: "[Koreksi PKJI]",
    placeholder:
      "Jelaskan angka tabel, koefisien, atau rumus yang berbeda dari PDF resmi PKJI 2023 beserta contoh perhitungannya...",
  },
  {
    value: "usulan_fitur",
    label: "Usulan Fitur / Modul Baru",
    githubLabel: "enhancement",
    titlePrefix: "[Usulan Fitur]",
    placeholder:
      "Jelaskan fitur atau modul baru yang Anda butuhkan (mis. Simpang APILL, ekspor Excel, proyek multi-skenario)...",
  },
  {
    value: "bug",
    label: "Laporan Bug / Kendala Tampilan",
    githubLabel: "bug",
    titlePrefix: "[Bug]",
    placeholder:
      "Jelaskan langkah untuk memunculkan kendala, input yang dipakai, dan hasil yang diharapkan...",
  },
  {
    value: "saran",
    label: "Saran Pengembangan Umum",
    githubLabel: "feedback",
    titlePrefix: "[Saran]",
    placeholder:
      "Sampaikan saran umum untuk meningkatkan kenyamanan dan kualitas Andalalin Studio...",
  },
];

export const FEEDBACK_MODULE_OPTIONS: readonly string[] = [
  "Jalan Perkotaan",
  "Jalan Luar Kota",
  "Simpang Tak Bersinyal",
  "Simpang APILL (Rencana)",
  "Jalan Bebas Hambatan / Jalinan (Rencana)",
  "Tampilan Umum / Cetak PDF / Lainnya",
];

export const FEEDBACK_ROLE_OPTIONS: readonly string[] = [
  "Konsultan / Praktisi ANDALALIN",
  "Mahasiswa Teknik Sipil / Transportasi",
  "Dosen / Peneliti",
  "Instansi Pemerintah (Dishub / PUPR)",
  "Umum / Lainnya",
];

export function detectModuleFromPath(pathname: string): string {
  if (pathname.includes("jalan-perkotaan")) return "Jalan Perkotaan";
  if (pathname.includes("jalan-luar-kota")) return "Jalan Luar Kota";
  if (pathname.includes("simpang-tak-bersinyal")) return "Simpang Tak Bersinyal";
  return "Tampilan Umum / Cetak PDF / Lainnya";
}

export function buildFeedbackMarkdown(draft: FeedbackDraft): string {
  const categoryMeta =
    FEEDBACK_CATEGORY_OPTIONS.find((item) => item.value === draft.category) ??
    FEEDBACK_CATEGORY_OPTIONS[0];

  const lines = [
    `## ${categoryMeta.label}`,
    "",
    `- **Modul Terkait:** ${draft.moduleContext}`,
    `- **Halaman Asal:** \`${draft.pagePath || "/"}\``,
    `- **Pengirim:** ${draft.senderName.trim() || "Anonim"} (${draft.senderRole})`,
  ];

  if (draft.pkjiReference.trim()) {
    lines.push(`- **Acuan Tabel / Halaman PKJI 2023:** ${draft.pkjiReference.trim()}`);
  }

  lines.push(
    "",
    "### Detail Masukan",
    draft.description.trim() || "-",
    "",
    "---",
    "_Dikirim melalui fitur Pusat Masukan Andalalin Studio._"
  );

  return lines.join("\n");
}

export function buildGitHubIssueUrl(draft: FeedbackDraft): string {
  const categoryMeta =
    FEEDBACK_CATEGORY_OPTIONS.find((item) => item.value === draft.category) ??
    FEEDBACK_CATEGORY_OPTIONS[0];

  const cleanTitle = draft.title.trim() || "Masukan pengembangan Andalalin Studio";
  const fullTitle = cleanTitle.startsWith("[")
    ? cleanTitle
    : `${categoryMeta.titlePrefix} ${cleanTitle}`;

  const params = new URLSearchParams({
    title: fullTitle,
    body: buildFeedbackMarkdown(draft),
    labels: categoryMeta.githubLabel,
  });

  return `${SITE_CONFIG.repository.newIssueUrl}?${params.toString()}`;
}

export const feedbackHistoryStore = createLocalHistoryStore<
  FeedbackDraft,
  FeedbackSummary
>({
  storageKey: "pkji-studio:feedback:v1",
  schema: "pkji-studio.feedback-notes.v1",
});
