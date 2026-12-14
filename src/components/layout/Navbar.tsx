"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Calculator,
  ChevronDown,
  Compass,
  FileCheck2,
  Menu,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SITE_CONFIG } from "@/config/site";

const PENAPISAN_LINK = {
  href: "/penapisan-andalalin",
  label: "Penapisan Andalalin",
};

interface NavGroup {
  id: string;
  label: string;
  icon: typeof Calculator;
  items: readonly { href: string; label: string }[];
}

const NAV_GROUPS: readonly NavGroup[] = [
  {
    id: "pkji",
    label: "PKJI 2023",
    icon: Calculator,
    items: [
      { href: "/kalkulator/jalan-perkotaan", label: "Jalan Perkotaan" },
      { href: "/kalkulator/jalan-luar-kota", label: "Jalan Luar Kota" },
      { href: "/kalkulator/simpang-tak-bersinyal", label: "Simpang Tak Bersinyal" },
    ],
  },
  {
    id: "referensi",
    label: "Referensi",
    icon: BookOpen,
    items: [
      { href: "/referensi/jalan-perkotaan", label: "Jalan Perkotaan" },
      { href: "/referensi/jalan-luar-kota", label: "Jalan Luar Kota" },
      { href: "/referensi/simpang-tak-bersinyal", label: "Simpang Tak Bersinyal" },
    ],
  },
];

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [menuState, setMenuState] = useState<{
    id: string;
    path: string;
  } | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const openGroup = menuState?.path === pathname ? menuState.id : null;

  useEffect(() => {
    if (!openGroup) return;

    function handlePointerDown(event: PointerEvent) {
      if (!navRef.current?.contains(event.target as Node)) setMenuState(null);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuState(null);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openGroup]);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-white shadow-sm">
            <Compass className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-slate-900">
              {SITE_CONFIG.name}
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              Penapisan • Kinerja Jalan
            </span>
          </div>
        </Link>

        <nav ref={navRef} className="hidden items-center gap-1 lg:flex">
          <Link
            href="/"
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isActive(pathname, "/") && pathname === "/"
                ? "bg-blue-50 text-blue-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            Beranda
          </Link>

          <Link
            href={PENAPISAN_LINK.href}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isActive(pathname, PENAPISAN_LINK.href)
                ? "bg-blue-50 text-blue-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <FileCheck2 className="h-4 w-4" />
            {PENAPISAN_LINK.label}
          </Link>

          {NAV_GROUPS.map((group) => {
            const groupActive = group.items.some((item) =>
              isActive(pathname, item.href)
            );
            const isOpen = openGroup === group.id;
            const Icon = group.icon;

            return (
              <div key={group.id} className="relative">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  onClick={() =>
                    setMenuState(isOpen ? null : { id: group.id, path: pathname })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    groupActive
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {group.label}
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {isOpen && (
                  <div className="absolute left-0 top-full z-50 mt-1 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                    {group.items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMenuState(null)}
                        className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
                          isActive(pathname, item.href)
                            ? "bg-blue-50 font-semibold text-blue-700"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          <Link
            href="/masukan"
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isActive(pathname, "/masukan")
                ? "bg-blue-50 text-blue-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            Masukan
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Toggle navigasi"
          aria-expanded={open}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className={`rounded-lg px-3 py-2 text-sm font-medium ${
                pathname === "/"
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              Beranda
            </Link>

            <p className="mt-2 px-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Tahap 1 — Regulasi ANDALALIN
            </p>
            <Link
              href={PENAPISAN_LINK.href}
              onClick={() => setOpen(false)}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                isActive(pathname, PENAPISAN_LINK.href)
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <FileCheck2 className="h-4 w-4" />
              {PENAPISAN_LINK.label}
            </Link>

            {NAV_GROUPS.map((group) => (
              <div key={group.id}>
                <p className="mt-2 px-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  {group.id === "pkji"
                    ? "Tahap 2 — Pedoman PKJI 2023"
                    : group.label}
                </p>
                {group.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive(pathname, item.href)
                        ? "bg-blue-50 text-blue-700"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ))}

            <Link
              href="/masukan"
              onClick={() => setOpen(false)}
              className={`mt-2 rounded-lg px-3 py-2 text-sm font-medium ${
                isActive(pathname, "/masukan")
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              Masukan
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
