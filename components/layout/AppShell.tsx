"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  FileSpreadsheet,
  Handshake,
  LayoutDashboard,
  Menu,
  ShoppingBag,
  TrendingUp,
  X,
} from "lucide-react";
import { MunshiJiBrand } from "@/components/brand/MunshiJiBrand";

const NAV_ITEMS = [
  { href: "/kundali", label: "Credit Kundali", icon: LayoutDashboard },
  { href: "/credit-start", label: "CreditStart", icon: BookOpen },
  { href: "/cibil-improvement", label: "CIBIL Improvement", icon: TrendingUp },
  {
    href: "/purchase-assistance",
    label: "Purchase Assistance",
    icon: ShoppingBag,
  },
  { href: "/private-lending", label: "Private Lending", icon: Handshake },
];

export function AppShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EE] text-[#1F2937]">
      <header className="sticky top-0 z-30 border-b border-[#E4DCCB] bg-[#FFFFFF]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <MunshiJiBrand size="sm" showWordmark showTagline href="/" />

          <nav
            aria-label="Primary modules"
            className="hidden lg:flex items-center gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[#0F2C59] text-white"
                      : "text-[#1F2937] hover:bg-[#F3EDE0]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/kundali"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#1E7A46] bg-[#EAF5EE] px-3 py-1.5 text-xs font-semibold text-[#1E7A46] hover:bg-[#dcf0e3] transition-colors"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Demo Prototype</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex lg:hidden items-center justify-center rounded-lg border border-[#E4DCCB] p-2 text-[#0F2C59] hover:bg-[#F3EDE0]"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[#E4DCCB] bg-white px-4 py-3 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      isActive
                        ? "bg-[#0F2C59] text-white"
                        : "text-[#1F2937] hover:bg-[#F3EDE0]"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 border-b border-[#E4DCCB] pb-4">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F2C59] sm:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-[#525D6D] sm:text-base">
              {subtitle}
            </p>
          )}
        </div>
        {children}
      </main>

      <footer className="border-t border-[#E4DCCB] bg-white py-5 text-xs text-[#525D6D]">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            <strong className="text-[#0F2C59]">Munshi Ji</strong> — Hackathon
            Prototype. Educational guidance and private record-keeping only. Not
            an RBI-licensed NBFC-P2P, lender, or credit bureau.
          </p>
          <p className="text-[#111111]">
            मुहिम आपकी{" "}
            <span className="font-semibold text-[#1E7A46]">credit life</span>{" "}
            आसान बनाने के लिए।
          </p>
        </div>
      </footer>
    </div>
  );
}
