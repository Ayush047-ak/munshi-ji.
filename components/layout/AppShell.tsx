"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  BookOpen,
  Handshake,
  LayoutDashboard,
  Menu,
  ShoppingBag,
  TrendingUp,
  UserCircle2,
  X,
} from "lucide-react";
import { MunshiJiBrand, MunshiJiTagline } from "@/components/brand/MunshiJiBrand";
import type { AppNotification, UserPersona } from "@/types/munshi";

const NAV_ITEMS = [
  { href: "/kundali", label: "Credit Kundali", icon: LayoutDashboard },
  { href: "/credit-start", label: "CreditStart", icon: BookOpen },
  { href: "/cibil-improvement", label: "CIBIL Improvement", icon: TrendingUp },
  {
    href: "/purchase-assistance",
    label: "Purchase Assistance",
    icon: ShoppingBag,
  },
  { href: "/private-lending", label: "Agreement Tracker", icon: Handshake },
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
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeUser, setActiveUser] = useState<UserPersona | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadHeaderState = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setActiveUser(data.activePersona ?? null);
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadNotifications ?? 0);
    } catch {
      // Ignore silent header poll error
    }
  }, []);

  useEffect(() => {
    void loadHeaderState();
    const onSessionUpdate = () => {
      void loadHeaderState();
    };
    window.addEventListener("munshi-session-updated", onSessionUpdate);
    return () => {
      window.removeEventListener("munshi-session-updated", onSessionUpdate);
    };
  }, [loadHeaderState, pathname]);

  const markAllRead = async () => {
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    if (res.ok) {
      const data = await res.json();
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
    }
  };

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

          <div className="relative flex items-center gap-2">
            {/* Notifications Bell */}
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifications"
              className="relative inline-flex items-center justify-center rounded-lg border border-[#E4DCCB] bg-white p-2 text-[#0F2C59] hover:bg-[#F3EDE0]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1E7A46] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 z-40 w-80 max-w-[90vw] rounded-xl border border-[#E4DCCB] bg-white p-3 shadow-lg">
                <div className="flex items-center justify-between border-b border-[#E4DCCB] pb-2">
                  <span className="text-xs font-bold text-[#0F2C59]">
                    Notifications ({unreadCount} unread)
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-[11px] font-semibold text-[#1E7A46] hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[#525D6D]">
                      No notifications right now.
                    </p>
                  ) : (
                    notifications.slice(0, 8).map((n) => (
                      <Link
                        key={n.id}
                        href={n.linkHref}
                        onClick={() => setNotifOpen(false)}
                        className={`block rounded-lg border p-2.5 text-xs transition-colors ${
                          n.read
                            ? "border-[#E4DCCB] bg-[#FAF6EE]/60 text-[#525D6D]"
                            : "border-[#B8D4C2] bg-[#EAF5EE]/60 text-[#1F2937]"
                        }`}
                      >
                        <p className="font-semibold text-[#0F2C59]">
                          {n.title}
                        </p>
                        <p className="mt-0.5">{n.body}</p>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Account Link */}
            <Link
              href="/account"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] px-3 py-1.5 text-xs font-semibold text-[#0F2C59] hover:bg-[#F3EDE0]"
            >
              <UserCircle2 className="h-4 w-4 text-[#1E7A46]" />
              <span>{activeUser ? activeUser.fullName : "Account"}</span>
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
              <Link
                href="/account"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-[#0F2C59] hover:bg-[#F3EDE0]"
              >
                <UserCircle2 className="h-4 w-4 text-[#1E7A46]" />
                <span>
                  Account ({activeUser ? activeUser.fullName : "Sign In"})
                </span>
              </Link>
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
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/about" className="font-medium text-[#0F2C59] hover:underline">
              About Munshi Ji
            </Link>
            <Link href="/terms" className="font-medium text-[#0F2C59] hover:underline">
              Terms &amp; Conditions
            </Link>
            <Link href="/privacy" className="font-medium text-[#0F2C59] hover:underline">
              Privacy Policy
            </Link>
            <Link href="/evaluator" className="text-[#525D6D] hover:text-[#0F2C59] hover:underline">
              Evaluator Guide
            </Link>
          </div>
          <MunshiJiTagline size="sm" />
        </div>
      </footer>
    </div>
  );
}
