import { describe, expect, it } from "vitest";
import {
  buildFeedbackMarkdown,
  buildGitHubIssueUrl,
  detectModuleFromPath,
  type FeedbackDraft,
} from "./feedback";

const SAMPLE_DRAFT: FeedbackDraft = {
  category: "koreksi_pkji",
  moduleContext: "Jalan Luar Kota",
  pagePath: "/kalkulator/jalan-luar-kota",
  title: "Nilai C0 2/2-TT alinyemen bukit",
  description: "Pada tabel resmi PKJI 2023 halaman 42 nilai C0 perlu dicek ulang.",
  pkjiReference: "Tabel 4-1 hal. 42",
  senderName: "Budi",
  senderRole: "Konsultan / Praktisi ANDALALIN",
};

describe("feedback helper", () => {
  it("mendeteksi modul asal dari pathname", () => {
    expect(detectModuleFromPath("/kalkulator/jalan-perkotaan")).toBe(
      "Jalan Perkotaan"
    );
    expect(detectModuleFromPath("/kalkulator/jalan-luar-kota")).toBe(
      "Jalan Luar Kota"
    );
    expect(detectModuleFromPath("/kalkulator/simpang-tak-bersinyal")).toBe(
      "Simpang Tak Bersinyal"
    );
  });

  it("menyusun Markdown & URL GitHub Issues dengan title, label, dan body terformat", () => {
    const md = buildFeedbackMarkdown(SAMPLE_DRAFT);
    expect(md).toContain("Tabel 4-1 hal. 42");
    expect(md).toContain("Jalan Luar Kota");

    const url = buildGitHubIssueUrl(SAMPLE_DRAFT);
    const parsed = new URL(url);
    expect(`${parsed.origin}${parsed.pathname}`).toBe(
      "https://github.com/15srocates-cmd/pkji2023/issues/new"
    );
    expect(parsed.searchParams.get("labels")).toBe("pkji-verification");
    expect(parsed.searchParams.get("title")).toBe(
      "[Koreksi PKJI] Nilai C0 2/2-TT alinyemen bukit"
    );
    expect(parsed.searchParams.get("body")).toContain("Tabel 4-1 hal. 42");
  });
});
