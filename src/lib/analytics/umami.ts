const scriptSrc = process.env.NEXT_PUBLIC_UMAMI_SRC ?? "";
const websiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID ?? "";

export const UMAMI = {
  scriptSrc,
  websiteId,
  enabled: scriptSrc !== "" && websiteId !== "",
} as const;

export type UmamiEventData = Record<string, string | number | boolean>;

declare global {
  interface Window {
    umami?: {
      track: (event: string, data?: UmamiEventData) => void;
    };
  }
}

/**
 * Kirim event funnel ke Umami. Tidak melakukan apa pun bila tracker tidak
 * dikonfigurasi (mis. saat development tanpa env NEXT_PUBLIC_UMAMI_*).
 */
export function track(event: string, data?: UmamiEventData): void {
  if (!UMAMI.enabled || typeof window === "undefined") return;
  window.umami?.track(event, data);
}
