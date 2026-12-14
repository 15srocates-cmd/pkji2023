import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { FeedbackFloatingButton } from "@/components/feedback/FeedbackFloatingButton";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { SITE_CONFIG } from "@/config/site";
import { UMAMI } from "@/lib/analytics/umami";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description: SITE_CONFIG.description,
  keywords: [
    "penapisan andalalin",
    "PM 17 Tahun 2021",
    "kategori bangkitan lalu lintas",
    "dokumen andalalin",
    "PKJI 2023",
    "kalkulator PKJI 2023",
    "kapasitas jalan perkotaan",
    "derajat kejenuhan",
    "ANDALALIN",
    "Bina Marga",
    "Pedoman Kapasitas Jalan Indonesia",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        {UMAMI.enabled ? (
          <Script
            src={UMAMI.scriptSrc}
            data-website-id={UMAMI.websiteId}
            data-domains="andalalin.srocates.my.id"
            strategy="afterInteractive"
            defer
          />
        ) : null}
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <FeedbackFloatingButton />
      </body>
    </html>
  );
}
