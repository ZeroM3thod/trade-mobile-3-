"use client";

import { useState } from "react";
import { Card, SubPage } from "@/components/SubPage";
import { useT } from "@/lib/app-messages";
import { Tabs, TabsList, TabsTrigger } from "@/components/motion/tabs";

type Doc = "privacy" | "terms" | "risk";

const UPDATED = "2026-11-30";

const DOCS: Record<Doc, { title: string; sections: { heading: string; body: string }[] }> = {
  privacy: {
    title: "Privacy Policy",
    sections: [
      {
        heading: "1. What we collect",
        body: "We collect the account details you enter (name, email, phone, date of birth, country), identity documents you upload for verification, and technical data such as device type and app version. Trading and transaction records are stored to operate your account and satisfy regulatory obligations.",
      },
      {
        heading: "2. How we use it",
        body: "Your data is used to run the platform: processing deposits and withdrawals, verifying your identity, settling trades, preventing fraud, and contacting you about your account. We never sell personal data to third parties.",
      },
      {
        heading: "3. Sharing and storage",
        body: "Payment partners (mobile financial services, banks, crypto processors) receive only the data needed to complete your transaction. Identity documents are encrypted at rest and visible only to the compliance team. Data is retained for the period required by applicable financial regulations.",
      },
      {
        heading: "4. Your choices",
        body: "You can update your personal information at any time from Profile → Personal Information. You may request deletion of your account and data by contacting support; records required by law are retained after deletion.",
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    sections: [
      {
        heading: "1. The service",
        body: "TradeX offers fixed-time trading on synthetic and market assets. You predict whether an asset price will be higher or lower than the entry price at expiry; a correct prediction pays the displayed payout percentage, an incorrect one loses the stake, and an equal close refunds the stake (a draw).",
      },
      {
        heading: "2. Accounts",
        body: "You must provide accurate registration details and keep your credentials secure. One person may hold one real-money account. The Demo account is practice funds with live prices and carries no monetary value.",
      },
      {
        heading: "3. Deposits, withdrawals and bonuses",
        body: "Deposits must come from payment methods registered in your name. Withdrawals are released to the same method where possible and require completed identity verification. Bonus funds carry a 3× turnover requirement before withdrawal.",
      },
      {
        heading: "4. Fair use",
        body: "Price manipulation, latency abuse, multi-accounting, and automated exploitation of settlement behaviour are prohibited. Accounts engaged in such activity may be suspended and winnings voided.",
      },
    ],
  },
  risk: {
    title: "Risk Disclosure",
    sections: [
      {
        heading: "1. Capital risk",
        body: "Fixed-time trading is high risk. You can lose your entire stake on every trade. Never trade with money you cannot afford to lose, and treat the platform as paid entertainment, not as income.",
      },
      {
        heading: "2. Market and execution risk",
        body: "Prices are sourced from aggregated feeds; in fast markets the price you see when placing a trade may differ from the settlement price by a small margin. Network delays can delay order placement and settlement.",
      },
      {
        heading: "3. No advice",
        body: "Nothing in the app is investment advice. Historical payouts and statistics do not predict future results. Past performance of any asset or strategy is not a reliable indicator of future outcomes.",
      },
      {
        heading: "4. Jurisdiction",
        body: "You must ensure that trading fixed-time products is legal in your country of residence before depositing. Accounts opened from restricted jurisdictions may be closed with funds returned minus processing fees.",
      },
    ],
  },
};

export default function LegalPage() {
  const t = useT();
  const [doc, setDoc] = useState<Doc>("privacy");

  return (
    <SubPage title={t("legal.title")} subtitle={t("legal.subtitle")}>
      <Tabs value={doc} onValueChange={(v) => setDoc(v as Doc)}>
        <TabsList className="w-full grid grid-cols-3 gap-1.5 p-1.5">
          <TabsTrigger value="privacy" className="h-10 text-[11px]">{t("legal.privacy")}</TabsTrigger>
          <TabsTrigger value="terms" className="h-10 text-[11px]">{t("legal.terms")}</TabsTrigger>
          <TabsTrigger value="risk" className="h-10 text-[11px]">{t("legal.risk")}</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <p className="text-[15px] font-bold text-text-primary">{DOCS[doc].title}</p>
        <p className="text-[10px] text-text-dim mt-0.5">
          {t("legal.updated")}: <span className="tabular-nums num-ltr">{UPDATED}</span>
        </p>
      </Card>

      {DOCS[doc].sections.map((section) => (
        <Card key={section.heading}>
          <p className="text-[12px] font-bold text-cream">{section.heading}</p>
          <p className="text-[11px] text-text-muted leading-relaxed mt-1.5">{section.body}</p>
        </Card>
      ))}

      <p className="text-center text-[10px] text-text-dim px-2">{t("legal.bodyEn")}</p>
    </SubPage>
  );
}
