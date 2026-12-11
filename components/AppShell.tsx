"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Bell, ChevronLeft, WifiOff, X } from "lucide-react";
import { useStore, type AccountId } from "@/lib/store";
import { fmtWithSymbol } from "@/lib/currency";
import { useT } from "@/lib/app-messages";
import { OfflineGate } from "@/components/OfflineGate";

export type AccountMode = "demo" | "real";

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: number;
}

/** Balance formatting — converts USD store figures into the active currency. */
export function formatMoney(amount: number): string {
  return `${amount < 0 ? "-" : ""}${fmtWithSymbol(Math.abs(amount))}`;
}

export interface GlobalHeaderProps {
  accountMode?: AccountMode;
  onChangeAccountMode?: (mode: AccountMode) => void;
  balances?: Record<AccountMode, number>;
  hideBalances?: boolean;
  userInitials?: string;
  showBack?: boolean;
  backHref?: string;
  rightExtra?: React.ReactNode;
  notifications?: NotificationItem[];
  onMarkAllRead?: () => void;
  wsConnected?: boolean;
}

export function GlobalHeader({
  accountMode: controlledMode,
  onChangeAccountMode,
  balances = { demo: 100000, real: 18908 },
  hideBalances = false,
  userInitials = "TH",
  showBack = false,
  backHref = "/",
  rightExtra,
  notifications: controlledNotifications,
  onMarkAllRead,
  wsConnected = true,
}: GlobalHeaderProps) {
  const t = useT();
  const [internalMode, setInternalMode] = useState<AccountMode>("demo");
  const [notifOpen, setNotifOpen] = useState(false);
  const [internalNotifications] = useState<NotificationItem[]>([]);

  const accountMode = controlledMode ?? internalMode;
  const setAccountMode = onChangeAccountMode ?? setInternalMode;
  const notifications = controlledNotifications ?? internalNotifications;

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeBalance = balances[accountMode];

  const handleOpenNotifications = () => {
    setNotifOpen(true);
    onMarkAllRead?.();
  };

  return (
    <>
      <header className="px-6 pt-3 pb-2 flex items-center justify-between gap-2 shrink-0 bg-[#2E3725]">
        {showBack ? (
          <Link
            href={backHref}
            aria-label={t("header.back")}
            className="w-10 h-10 rounded-full bg-[#EDF1E6] flex items-center justify-center shrink-0"
          >
            <ChevronLeft className="w-5 h-5 text-[#232B18] rtl:rotate-180" />
          </Link>
        ) : (
          <Link
            href="/profile"
            aria-label={t("header.profile")}
            className="w-10 h-10 rounded-full bg-gradient-to-br from-[#5a6b4a] to-[#2a3a20] ring-2 ring-[#EDF1E6]/90 flex items-center justify-center text-[#EDF1E6] text-xs font-bold shrink-0"
          >
            {userInitials}
          </Link>
        )}

        {/* Demo / Real Account Switch with live-converted balance */}
        <div className="flex items-center bg-[#3A442F] border border-[#EDF1E6]/10 rounded-full p-1 gap-1">
          {(["demo", "real"] as const).map((mode) => {
            const active = accountMode === mode;
            const bal = balances[mode];
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setAccountMode(mode)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? mode === "real"
                      ? "bg-[#C9F53A] text-[#232B18]"
                      : "bg-[#EDF1E6] text-[#232B18]"
                    : "text-[#9AA48D] hover:text-[#F1F4EB]"
                }`}
              >
                <span>{mode === "demo" ? t("header.demo") : t("header.real")}</span>
                {active && (
                  <span className="font-bold tabular-nums">
                    {hideBalances ? "••••" : formatMoney(bal)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {rightExtra}
          <button
            type="button"
            onClick={handleOpenNotifications}
            aria-label={t("header.notifications")}
            className="relative w-10 h-10 rounded-full bg-[#EDF1E6] flex items-center justify-center cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px] text-[#232B18]" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C9F53A] text-[#232B18] text-[10px] font-bold flex items-center justify-center ring-2 ring-[#2E3725] tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Thin socket reconnect banner */}
      {!wsConnected && (
        <div className="mx-6 mb-2 px-3 py-1.5 rounded-xl bg-[#E55858]/20 border border-[#E55858]/40 flex items-center gap-2 text-[11px] text-[#F1F4EB] shrink-0">
          <WifiOff className="w-3.5 h-3.5 text-[#E55858] shrink-0" />
          <span className="font-medium">{t("header.reconnecting")}</span>
        </div>
      )}

      {/* Notifications Bottom Sheet */}
      <AnimatePresence>
        {notifOpen && (
          <div className="fixed inset-0 z-50 flex justify-center items-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setNotifOpen(false)}
              className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              className="relative z-10 w-full max-w-[430px] max-h-[80dvh] bg-[#2E3725] border-t border-[#EDF1E6]/15 rounded-t-[28px] flex flex-col shadow-[0_-16px_50px_rgba(0,0,0,0.55)]"
            >
              <div className="pt-3 pb-1 flex justify-center shrink-0">
                <div className="w-10 h-1 rounded-full bg-[#EDF1E6]/25" />
              </div>
              <div className="flex items-start justify-between px-6 pt-2 pb-3 border-b border-[#EDF1E6]/10 shrink-0">
                <div>
                  <h3 className="text-[17px] font-bold text-[#F1F4EB] leading-tight">
                    {t("header.notifTitle")}
                  </h3>
                  <p className="text-[12px] text-[#9AA48D] mt-0.5">
                    {t("header.activeAccount")}: {accountMode === "demo" ? t("header.demo") : t("header.real")} (
                    {formatMoney(activeBalance)})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  aria-label={t("header.close")}
                  className="w-8 h-8 rounded-full bg-[#3A442F] flex items-center justify-center text-[#F1F4EB] hover:bg-[#3C462F] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-2.5">
                {notifications.length === 0 ? (
                  <div className="py-10 text-center text-[13px] text-[#9AA48D]">
                    {t("header.notifEmpty")}
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-2xl bg-[#3A442F]/80 border border-[#EDF1E6]/10 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[#F1F4EB]">
                          {n.title}
                        </span>
                        <span className="text-[10px] text-[#9AA48D] tabular-nums shrink-0">
                          {new Date(n.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#9AA48D] mt-1 leading-snug">{n.body}</p>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

/**
 * Floating cream pill bottom navigation bar with 5 circular buttons:
 * Home (/), Wallet (/assets), Trade (/stock), Refer (/refer), Profile (/profile)
 */
export function BottomNav({ active }: { active?: number }) {
  const t = useT();
  const pathname = usePathname();

  const items = [
    {
      label: t("nav.home"),
      href: "/",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path
            d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H4a1 1 0 0 1-1-1v-9.5z"
            fill="currentColor"
          />
        </svg>
      ),
    },
    {
      label: t("nav.wallet"),
      href: "/assets",
      icon: (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="6" width="18" height="13" rx="2" />
          <path d="M3 10h18M15 14h2" />
        </svg>
      ),
    },
    {
      label: t("nav.trade"),
      href: "/stock",
      icon: (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 3l4 4-4 4M20 7H4M8 21l-4-4 4-4M4 17h16" />
        </svg>
      ),
    },
    {
      label: t("nav.refer"),
      href: "/refer",
      icon: (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M19 8v6M22 11h-6" />
        </svg>
      ),
    },
    {
      label: t("nav.profile"),
      href: "/profile",
      icon: (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      ),
    },
  ];

  const resolvedActive =
    active !== undefined
      ? active
      : Math.max(0, items.findIndex((item) => item.href === pathname));

  return (
    <nav
      aria-label="Primary navigation"
      className="absolute bottom-[28px] left-1/2 -translate-x-1/2 z-40"
    >
      <div className="flex items-center gap-2 bg-[#EDF1E6] rounded-full px-2.5 py-2.5 shadow-[0_10px_30px_-5px_rgba(0,0,0,0.4)]">
        {items.map((item, i) => {
          const isActive = i === resolvedActive;
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-label={item.label}
              title={item.label}
              className={
                isActive
                  ? "w-10 h-10 rounded-full bg-[#2E3725] text-[#EDF1E6] flex items-center justify-center transition-colors"
                  : "w-10 h-10 rounded-full flex items-center justify-center text-[#3A442F] hover:bg-[#2E3725]/10 transition-colors"
              }
            >
              {item.icon}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** First-load skeleton shown until the live store is on the client. */
export function PageSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="px-5 pt-2 space-y-4">
      <div className="h-44 rounded-[22px] bg-olive-card/60 animate-pulse" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-[72px] rounded-[18px] bg-olive-card/40 animate-pulse" style={{ opacity: 1 - i * 0.12 }} />
      ))}
      <p className="text-center text-[11px] text-text-dim pt-2">Loading live prices…</p>
    </div>
  );
}

/**
 * App chrome: the exact GlobalHeader (Demo/Real switch with ৳ balance,
 * notification bell sheet, reconnect banner) plus the exact floating cream
 * pill BottomNav. Wired to the live store so switching accounts updates
 * every page.
 */
function AppShellBase({
  active,
  children,
  showBack,
  backHref,
}: {
  active?: number;
  children?: React.ReactNode;
  showBack?: boolean;
  backHref?: string;
}) {
  const s = useStore();

  return (
    <div className="min-h-dvh w-full bg-[#2E3725] flex justify-center">
      <div className="relative w-full max-w-[430px] h-dvh bg-[#2E3725] overflow-hidden flex flex-col">
        <OfflineGate>
          <GlobalHeader
            accountMode={s.accountId}
            onChangeAccountMode={(mode) => s.setAccountId(mode as AccountId)}
            balances={s.accountTotals}
            hideBalances={s.balanceHidden}
            wsConnected={s.connected}
            userInitials={initialsOf(s.settings.profile.name)}
            showBack={showBack}
            backHref={backHref}
            notifications={s.notifications.map((n) => ({
              id: n.id,
              title: n.title,
              body: n.description ?? "",
              read: n.read,
              createdAt: n.createdAt,
            }))}
            onMarkAllRead={s.markAllRead}
          />
          <main className="flex-1 overflow-y-auto no-scrollbar pb-28">{children}</main>
          <BottomNav active={active} />

          {/* Toast */}
          <AnimatePresence>
            {s.toast && (
              <motion.div
                key={s.toast.id}
                initial={{ y: -24, opacity: 0, scale: 0.95 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: -16, opacity: 0 }}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 max-w-[85vw] rounded-2xl px-4 py-2.5 text-[12px] font-semibold shadow-[0_10px_30px_-8px_rgba(0,0,0,0.5)] ${
                  s.toast.kind === "success"
                    ? "bg-volt text-text-dark"
                    : s.toast.kind === "error"
                      ? "bg-red-loss text-white"
                      : "bg-cream text-text-dark"
                }`}
              >
                {s.toast.message}
              </motion.div>
            )}
          </AnimatePresence>
        </OfflineGate>
      </div>
    </div>
  );
}

/** "Tanvir Hasan" → "TH". */
function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "TH";
  return parts.slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
}

/** Named export — used by every page (`<AppShell active={n}>`). */
export function AppShell({
  active,
  children,
  headerSubtitle,
  showBack,
  backHref,
}: {
  active?: number;
  children?: React.ReactNode;
  headerSubtitle?: string;
  showBack?: boolean;
  backHref?: string;
}) {
  // headerSubtitle is accepted for API compatibility; the new compact
  // GlobalHeader has no subtitle slot by design.
  void headerSubtitle;
  return (
    <AppShellBase active={active} showBack={showBack} backHref={backHref}>
      {children}
    </AppShellBase>
  );
}

export default AppShell;
