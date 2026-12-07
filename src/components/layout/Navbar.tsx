"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Calculator, Compass, Menu, X } from "lucide-react";
import { useState } from "react";
import { SITE_CONFIG } from "@/config/site";

const NAV_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/kalkulator/jalan-perkotaan", label: "Jalan Perkotaan", icon: Calculator },
  { href: "/kalkulator/jalan-luar-kota", label: "Jalan Luar Kota", icon: Calculator },
  { href: "/kalkulator/simpang-tak-bersinyal", label: "Simpang Tak Bersinyal", icon: Calculator },
  { href: "/referensi/jalan-perkotaan", label: "Referensi", icon: BookOpen },
  { href: "/masukan", label: "Masukan" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-white shadow-sm">
            <Compass className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-slate-900">
              {SITE_CONFIG.name}
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              {SITE_CONFIG.guideline.name} • Bina Marga
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/#waitlist"
            className="ml-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
          >
            Waitlist Pro
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Toggle navigasi"
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    active
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/#waitlist"
              onClick={() => setOpen(false)}
              className="mt-1 rounded-lg bg-slate-900 px-3 py-2 text-center text-sm font-medium text-white"
            >
              Gabung Waitlist Pro
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
