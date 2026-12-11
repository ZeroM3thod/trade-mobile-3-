"use client";

import { OfflineScreen } from "@/components/OfflineGate";

/** Standalone no-internet page (/offline). Auto-recovers via the global gate. */
export default function OfflinePage() {
  return <OfflineScreen />;
}
