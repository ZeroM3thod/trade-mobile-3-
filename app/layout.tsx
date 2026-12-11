import "./globals.css";
import type { Metadata } from "next";
import { StoreProvider } from "@/lib/store";
import { SoundProvider } from "@/lib/sound";
import { LocaleGate } from "@/components/LocaleGate";

export const metadata: Metadata = {
  title: "TradeX — Fixed-Time Trading",
  description: "Fixed-time trading app: Home, Wallet, Trade, Referral and Profile",
  icons: {
    icon: "data:image/svg+xml," + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="%232E3725"/><path d="M7 21l5-6 4 3 6-9" stroke="%23C9F53A" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="22" cy="9" r="2.5" fill="%23C9F53A"/></svg>',
    ),
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body>
        <SoundProvider enabled volume={0.6}>
          <StoreProvider>
            <LocaleGate>{children}</LocaleGate>
          </StoreProvider>
        </SoundProvider>
      </body>
    </html>
  );
}
