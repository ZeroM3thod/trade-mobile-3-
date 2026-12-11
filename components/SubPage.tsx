"use client";

import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";

/** Shared shell for every Profile sub page: back header, title block, content. */
export function SubPage({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <AppShell active={4} showBack backHref="/profile">
      <div className="px-5 pt-4">
        <h1 className="text-[22px] font-bold text-text-primary leading-tight">{title}</h1>
        <p className="text-[12px] text-text-muted mt-1">{subtitle}</p>
      </div>
      <div className="px-5 pt-4 pb-12 space-y-4">{children}</div>
    </AppShell>
  );
}

/** Olive card container used across sub pages. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl bg-olive-card/70 border border-border/60 p-4 ${className}`}>
      {children}
    </div>
  );
}

/** Labelled text/date/email input row. */
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="text-[11px] font-semibold text-text-muted">{label}</span>
      {children}
      {hint ? <span className="block text-[10px] text-text-dim mt-1">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  "mt-1.5 w-full rounded-xl bg-olive-bg/70 border border-border px-3.5 py-2.5 text-[13px] text-text-primary placeholder:text-text-dim outline-none focus:border-volt/60 transition-colors";
