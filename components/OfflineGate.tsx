"use client";

import { animate, motion } from "motion/react";
import { WifiOff } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { EASE_OUT } from "@/lib/ease";
import { useT } from "@/lib/app-messages";

/**
 * Global no-internet screen. While the browser reports `navigator.onLine === false`
 * the whole page content is replaced by this panel; it recovers automatically
 * on reconnect (and the Retry button re-checks with a real fetch).
 */
export function OfflineGate({ children }: { children: ReactNode }) {
  const [offline, setOffline] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  const retry = async () => {
    setChecking(true);
    try {
      await fetch("/", { cache: "no-store" });
      setOffline(!navigator.onLine);
    } catch {
      setOffline(true);
    } finally {
      setChecking(false);
    }
  };

  if (!offline) return <>{children}</>;
  return <OfflineScreen onRetry={retry} checking={checking} />;
}

/** The standalone no-internet page body (also used by /offline). */
export function OfflineScreen({ onRetry, checking = false }: { onRetry?: () => void; checking?: boolean }) {
  const t = useT();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-olive-bg px-8 text-center"
    >
      <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-olive-card ring-1 ring-border">
        <WifiOff size={44} className="text-red-loss" />
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full ring-2 ring-red-loss/40"
          animate={{ scale: [1, 1.25, 1], opacity: [0.7, 0, 0.7] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
        />
      </div>
      <h1 className="text-[22px] font-bold text-text-primary">{t("offline.title")}</h1>
      <p className="max-w-[300px] text-[13px] leading-relaxed text-text-muted">{t("offline.message")}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          disabled={checking}
          className="mt-2 rounded-full bg-volt px-7 py-3 text-[14px] font-bold text-text-dark transition-transform active:scale-95 disabled:opacity-60"
        >
          {t("offline.retry")}
        </button>
      ) : null}
      <p className="text-[11px] text-text-dim">{t("offline.autoNote")}</p>
    </motion.div>
  );
}
