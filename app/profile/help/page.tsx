"use client";

import { useState } from "react";
import { ChevronDown, Mail, MessageCircle, Phone, Send, MessageSquareText } from "lucide-react";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/motion/collapsible";
import { Card, Field, SubPage, inputClass } from "@/components/SubPage";
import { useT } from "@/lib/app-messages";
import { useStore } from "@/lib/store";

const CONTACTS = [
  { id: "chat", icon: MessageCircle, hintKey: "help.chatHint" },
  { id: "email", icon: Mail, hintKey: "help.emailHint" },
  { id: "call", icon: Phone, hintKey: "help.callHint" },
  { id: "whatsapp", icon: Send, hintKey: "help.whatsappHint" },
] as const;

export default function HelpSupportPage() {
  const t = useT();
  const s = useStore();
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const faqs = [1, 2, 3, 4, 5, 6].map((i) => ({
    q: t(`help.faqQ${i}` as "help.faqQ1"),
    a: t(`help.faqA${i}` as "help.faqA1"),
  }));
  const filtered = faqs.filter(
    (f) => !query.trim() || f.q.toLowerCase().includes(query.toLowerCase()) || f.a.toLowerCase().includes(query.toLowerCase()),
  );

  const contactValue: Record<string, string> = {
    chat: "TradeX Support",
    email: "support@tradex.app",
    call: "+880 9612 345 678",
    whatsapp: "+880 1712 044 210",
  };

  const sendTicket = () => {
    if (!subject.trim() || !message.trim()) {
      s.showToast(t("common.required"), "error");
      return;
    }
    setSubject("");
    setMessage("");
    s.showToast(t("help.ticketSent"), "success");
  };

  return (
    <SubPage title={t("help.title")} subtitle={t("help.subtitle")}>
      {/* Search */}
      <div className="relative">
        <input
          className={`${inputClass} mt-0`}
          placeholder={t("help.searchPh")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {/* FAQ */}
      <div>
        <p className="text-[13px] font-bold text-text-primary px-1">{t("help.faqTitle")}</p>
        <div className="mt-2.5 space-y-2">
          {filtered.map((faq, i) => (
            <Collapsible key={faq.q} className="rounded-2xl bg-olive-card/70 border border-border/60 overflow-hidden">
              <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-start">
                <span className="text-[12px] font-semibold text-text-primary">{faq.q}</span>
                <ChevronDown size={16} className="text-text-muted shrink-0" />
              </CollapsibleTrigger>
              <CollapsibleContent className="px-4 pb-3.5">
                <p className="text-[11px] text-text-muted leading-relaxed border-t border-border/40 pt-2.5">{faq.a}</p>
              </CollapsibleContent>
            </Collapsible>
          ))}
          {filtered.length === 0 ? (
            <Card>
              <p className="text-center text-[12px] text-text-muted py-3">{t("header.notifEmpty")}</p>
            </Card>
          ) : null}
        </div>
      </div>

      {/* Contact channels */}
      <div>
        <p className="text-[13px] font-bold text-text-primary px-1">{t("help.contactTitle")}</p>
        <div className="mt-2.5 grid grid-cols-2 gap-3">
          {CONTACTS.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => s.showToast(contactValue[c.id], "info")}
                className="rounded-2xl bg-olive-card/70 border border-border/60 p-3.5 text-start transition-transform active:scale-[0.98]"
              >
                <span className="w-9 h-9 rounded-full bg-volt/15 flex items-center justify-center">
                  <Icon size={16} className="text-volt" />
                </span>
                <span className="block mt-2 text-[12px] font-bold text-text-primary">{t(`help.${c.id === "chat" ? "chat" : c.id === "email" ? "emailUs" : c.id === "call" ? "callUs" : "whatsapp"}` as "help.chat")}</span>
                <span className="block text-[9px] text-text-dim mt-0.5">{t(c.hintKey as "help.chatHint")}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Ticket */}
      <Card className="space-y-3.5">
        <div className="flex items-center gap-2">
          <MessageSquareText size={16} className="text-text-muted" />
          <p className="text-[13px] font-bold text-text-primary">{t("help.ticketTitle")}</p>
        </div>
        <Field label={t("help.ticketSubject")}>
          <input className={inputClass} value={subject} placeholder={t("help.ticketSubjectPh")} onChange={(e) => setSubject(e.target.value)} />
        </Field>
        <Field label={t("help.ticketMsg")}>
          <textarea rows={3} className={`${inputClass} resize-none`} value={message} placeholder={t("help.ticketMsgPh")} onChange={(e) => setMessage(e.target.value)} />
        </Field>
        <button
          type="button"
          onClick={sendTicket}
          className="w-full rounded-full bg-volt py-3 text-[13px] font-bold text-text-dark transition-transform active:scale-[0.98]"
        >
          {t("help.sendTicket")}
        </button>
      </Card>
    </SubPage>
  );
}
