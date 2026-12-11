"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { fmtAmount, setActiveCurrency, type CurrencyCode } from "@/lib/currency";
import type { LanguageCode } from "@/lib/locales";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type Direction = "up" | "down";
export type Duration = 5 | 10 | 20;
export type TradeStatus = "open" | "won" | "lost" | "draw" | "cancelled";
export type TxType =
  | "deposit"
  | "withdrawal"
  | "trade-stake"
  | "trade-payout"
  | "refund"
  | "referral";
export type TxStatus = "pending" | "completed" | "failed";
export type AccountId = "demo" | "real";

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  price: number;
  /** 24h change, percent. */
  change24h: number;
  /** Payout percent locked per new trade. */
  payout: number;
  favourite: boolean;
  /** Jitter amplitude per tick, so crypto moves faster than FX. */
  volatility: number;
  marketOpen: boolean;
}

export interface Trade {
  id: string;
  accountId: AccountId;
  assetId: string;
  direction: Direction;
  stake: number;
  payoutPct: number;
  entryPrice: number;
  exitPrice?: number;
  openedAt: number;
  expiresAt: number;
  status: TradeStatus;
  profit?: number;
}

export interface Transaction {
  id: string;
  accountId: AccountId;
  type: TxType;
  title: string;
  /** Positive = credit, negative = debit. */
  amount: number;
  status: TxStatus;
  createdAt: number;
  method?: string;
  reference: string;
  fee?: number;
  tradeId?: string;
}

export interface ReferralUser {
  id: string;
  maskedName: string;
  joinedAt: number;
  deposited: boolean;
  active: boolean;
  commission: number;
}

export interface Commission {
  id: string;
  from: string;
  amount: number;
  creditedAt: number;
  status: "credited" | "pending";
}

export interface AppNotification {
  id: string;
  title: string;
  description?: string;
  createdAt: number;
  read: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  /** ISO date string, e.g. "1998-03-14". */
  dob: string;
  country: string;
  address: string;
}

export type KycStatus = "unverified" | "pending" | "verified";

export interface Settings {
  tradeConfirmation: boolean;
  soundOnSettle: boolean;
  defaultAmount: number;
  defaultDuration: Duration;
  notifyTradeResults: boolean;
  notifyMoney: boolean;
  notifyReferral: boolean;
  notifyPromotions: boolean;
  priceAlerts: boolean;
  language: LanguageCode;
  currency: CurrencyCode;
  profile: UserProfile;
  theme: "light" | "dark" | "system";
  kycStatus: KycStatus;
  kycVerified: boolean;
  twofaEnabled: boolean;
}

/* ------------------------------------------------------------------ */
/* Seed data                                                           */
/* ------------------------------------------------------------------ */

const now = Date.now();
const MIN = 60_000;

const seedAssets: Asset[] = [
  { id: "BTCUSD", symbol: "BTC/USD", name: "Bitcoin", price: 91240.5, change24h: 2.14, payout: 85, favourite: true, volatility: 90, marketOpen: true },
  { id: "ETHUSD", symbol: "ETH/USD", name: "Ethereum", price: 3182.2, change24h: -1.32, payout: 82, favourite: true, volatility: 22, marketOpen: true },
  { id: "AAPL", symbol: "AAPL", name: "Apple Inc.", price: 232.84, change24h: 0.87, payout: 78, favourite: true, volatility: 3, marketOpen: true },
  { id: "TSLA", symbol: "TSLA", name: "Tesla, Inc.", price: 418.62, change24h: -2.41, payout: 80, favourite: true, volatility: 6, marketOpen: true },
  { id: "XAUUSD", symbol: "XAU/USD", name: "Gold Spot", price: 2672.1, change24h: 0.32, payout: 88, favourite: false, volatility: 1.4, marketOpen: true },
  { id: "GBPUSD", symbol: "GBP/USD", name: "British Pound", price: 1.2734, change24h: -0.11, payout: 75, favourite: false, volatility: 0.004, marketOpen: true },
  { id: "NVDA", symbol: "NVDA", name: "NVIDIA Corp.", price: 138.42, change24h: 3.05, payout: 81, favourite: false, volatility: 4, marketOpen: true },
];

const seedTrades: Trade[] = [
  {
    id: "t-open-1", accountId: "demo", assetId: "BTCUSD", direction: "up",
    stake: 25, payoutPct: 85, entryPrice: 91020.4,
    openedAt: now - 2 * MIN, expiresAt: now + 3 * MIN, status: "open",
  },
  {
    id: "t-open-2", accountId: "demo", assetId: "ETHUSD", direction: "down",
    stake: 10, payoutPct: 82, entryPrice: 3176.9,
    openedAt: now - 1 * MIN, expiresAt: now + 9 * MIN, status: "open",
  },
  {
    id: "t-h1", accountId: "demo", assetId: "BTCUSD", direction: "up", stake: 20, payoutPct: 85,
    entryPrice: 90810.1, exitPrice: 91022.7, openedAt: now - 92 * MIN, expiresAt: now - 87 * MIN,
    status: "won", profit: 17,
  },
  {
    id: "t-h2", accountId: "demo", assetId: "AAPL", direction: "down", stake: 15, payoutPct: 78,
    entryPrice: 234.11, exitPrice: 234.38, openedAt: now - 151 * MIN, expiresAt: now - 146 * MIN,
    status: "lost", profit: -15,
  },
  {
    id: "t-h3", accountId: "demo", assetId: "TSLA", direction: "up", stake: 10, payoutPct: 80,
    entryPrice: 421.05, exitPrice: 420.02, openedAt: now - 213 * MIN, expiresAt: now - 208 * MIN,
    status: "lost", profit: -10,
  },
  {
    id: "t-h4", accountId: "demo", assetId: "ETHUSD", direction: "up", stake: 25, payoutPct: 82,
    entryPrice: 3155.4, exitPrice: 3161.8, openedAt: now - 289 * MIN, expiresAt: now - 284 * MIN,
    status: "won", profit: 20.5,
  },
  {
    id: "t-h5", accountId: "demo", assetId: "XAUUSD", direction: "up", stake: 10, payoutPct: 88,
    entryPrice: 2668.9, exitPrice: 2671.6, openedAt: now - 351 * MIN, expiresAt: now - 346 * MIN,
    status: "won", profit: 8.8,
  },
  {
    id: "t-r1", accountId: "real", assetId: "BTCUSD", direction: "up", stake: 5, payoutPct: 85,
    entryPrice: 91202.3, exitPrice: 91158.1, openedAt: now - 1800 * MIN, expiresAt: now - 1795 * MIN,
    status: "lost", profit: -5,
  },
];

const seedTx: Transaction[] = [
  { id: "tx1", accountId: "real", type: "deposit", title: "Deposit · bKash", amount: 50, status: "completed", createdAt: now - 2200 * MIN, method: "bKash", reference: "DEP-88410", fee: 0 },
  { id: "tx2", accountId: "real", type: "trade-stake", title: "Trade · BTC/USD", amount: -5, status: "completed", createdAt: now - 1800 * MIN, reference: "TRD-91234", tradeId: "t-r1" },
  { id: "tx3", accountId: "real", type: "refund", title: "Refund · lost trade fee", amount: 0.5, status: "completed", createdAt: now - 1795 * MIN, reference: "REF-51230", tradeId: "t-r1" },
  { id: "tx4", accountId: "real", type: "referral", title: "Referral commission · R***@gmail.com", amount: 2.4, status: "completed", createdAt: now - 1500 * MIN, reference: "COM-33112" },
  { id: "tx5", accountId: "real", type: "referral", title: "Referral commission · S***@yahoo.com", amount: 1.8, status: "pending", createdAt: now - 300 * MIN, reference: "COM-33201" },
  { id: "tx6", accountId: "demo", type: "deposit", title: "Demo funds", amount: 10000, status: "completed", createdAt: now - 10000 * MIN, reference: "DEMO-00001" },
  { id: "tx7", accountId: "demo", type: "trade-stake", title: "Trade · BTC/USD", amount: -25, status: "completed", createdAt: now - 2 * MIN, reference: "TRD-91555", tradeId: "t-open-1" },
  { id: "tx8", accountId: "demo", type: "trade-stake", title: "Trade · ETH/USD", amount: -10, status: "completed", createdAt: now - 1 * MIN, reference: "TRD-91556", tradeId: "t-open-2" },
];

const seedRefUsers: ReferralUser[] = [
  { id: "ru1", maskedName: "R***@gmail.com", joinedAt: now - 4320 * MIN, deposited: true, active: true, commission: 4.2 },
  { id: "ru2", maskedName: "S***@yahoo.com", joinedAt: now - 2880 * MIN, deposited: true, active: false, commission: 1.8 },
  { id: "ru3", maskedName: "M***@outlook.com", joinedAt: now - 1440 * MIN, deposited: false, active: false, commission: 0 },
  { id: "ru4", maskedName: "A***@gmail.com", joinedAt: now - 720 * MIN, deposited: true, active: true, commission: 2.6 },
  { id: "ru5", maskedName: "T***@proton.me", joinedAt: now - 300 * MIN, deposited: false, active: false, commission: 0 },
];

const seedCommissions: Commission[] = [
  { id: "c1", from: "R***@gmail.com", amount: 1.4, creditedAt: now - 1440 * MIN, status: "credited" },
  { id: "c2", from: "A***@gmail.com", amount: 1.0, creditedAt: now - 1440 * MIN, status: "credited" },
  { id: "c3", from: "S***@yahoo.com", amount: 1.8, creditedAt: now - 300 * MIN, status: "pending" },
];

const seedNotifications: AppNotification[] = [
  { id: "n1", title: "Trade won · BTC/USD", description: "+$17.00 credited to Demo", createdAt: now - 87 * MIN, read: false },
  { id: "n2", title: "Commission pending", description: "$1.80 from S***@yahoo.com credits daily at 00:00 UTC", createdAt: now - 295 * MIN, read: false },
  { id: "n3", title: "Welcome to TradeX", description: "Your Demo account is funded with $10,000", createdAt: now - 1400 * MIN, read: true },
];

/* ------------------------------------------------------------------ */
/* Store                                                               */
/* ------------------------------------------------------------------ */

interface Store {
  /* client only — false during SSR so time-dependent markup hydrates safely */
  ready: boolean;
  /* connection */
  connected: boolean;
  /* assets + prices */
  assets: Asset[];
  priceOf: (assetId: string) => number;
  /* accounts */
  accountId: AccountId;
  setAccountId: (id: AccountId) => void;
  balanceHidden: boolean;
  setBalanceHidden: (v: boolean) => void;
  available: number;
  inTrades: number;
  pendingWithdrawal: number;
  accountTotals: { demo: number; real: number };
  resetDemoBalance: () => void;
  /* trades */
  trades: Trade[];
  transactions: Transaction[];
  openTrades: Trade[];
  settledTrades: Trade[];
  placeTrade: (input: { assetId: string; direction: Direction; stake: number; duration: Duration }) => { ok: boolean; reason?: string };
  cancelOpenTrade: (id: string) => void;
  /* wallet ops */
  deposit: (method: string, amount: number, fee: number) => void;
  requestWithdrawal: (method: string, amount: number, fee: number) => { ok: boolean; reason?: string };
  /* referral */
  referral: {
    code: string;
    link: string;
    users: ReferralUser[];
    commissions: Commission[];
    lifetimeEarned: number;
    monthEarned: number;
    pendingEarned: number;
    tier: { current: number; next?: number; needForNext: number; activeCount: number };
  };
  /* notifications */
  notifications: AppNotification[];
  unreadCount: number;
  markAllRead: () => void;
  pushNotification: (n: { title: string; description?: string }) => void;
  /* settings */
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  /* helpers */
  toast: { id: number; message: string; kind: "success" | "error" | "info" } | null;
  showToast: (message: string, kind?: "success" | "error" | "info") => void;
}

const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

let tradeSeq = 100;
let txSeq = 100;
let notifSeq = 100;
let toastSeq = 0;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [connected, setConnected] = useState(true);
  const [assets, setAssets] = useState<Asset[]>(seedAssets);
  const [accountId, setAccountId] = useState<AccountId>("demo");
  const [balanceHidden, setBalanceHidden] = useState(false);
  const [trades, setTrades] = useState<Trade[]>(seedTrades);
  const [txs, setTxs] = useState<Transaction[]>(seedTx);
  const [notifications, setNotifications] = useState<AppNotification[]>(seedNotifications);
  const [settings, setSettings] = useState<Settings>({
    tradeConfirmation: true,
    soundOnSettle: false,
    defaultAmount: 10,
    defaultDuration: 5,
    notifyTradeResults: true,
    notifyMoney: true,
    notifyReferral: true,
    notifyPromotions: false,
    priceAlerts: true,
    language: "en",
    currency: "USD",
    profile: {
      name: "Tanvir Hasan",
      email: "tanvir.hasan@gmail.com",
      phone: "+880 1712 044210",
      dob: "1998-03-14",
      country: "Bangladesh",
      address: "Dhanmondi, Dhaka",
    },
    theme: "dark",
    kycStatus: "unverified",
    kycVerified: false,
    twofaEnabled: false,
  });
  const [toast, setToast] = useState<Store["toast"]>(null);
  const [tick, setTick] = useState(0); // drives countdown re-renders

  const showToast = useCallback((message: string, kind: "success" | "error" | "info" = "info") => {
    toastSeq += 1;
    setToast({ id: toastSeq, message, kind });
    window.setTimeout(() => {
      setToast((cur) => (cur && cur.id === toastSeq ? null : cur));
    }, 2600);
  }, []);

  /* ---- simulated WebSocket: price ticks every 1.2s ---- */
  useEffect(() => {
    const iv = window.setInterval(() => {
      setAssets((prev) =>
        prev.map((a) => {
          if (!a.marketOpen) return a;
          const drift = (Math.random() - 0.48) * a.volatility;
          const nextPrice = Math.max(a.price * (1 + drift / 10000), a.price * 0.5);
          return {
            ...a,
            price: nextPrice,
            change24h: a.change24h + drift / 250,
          };
        }),
      );
      setTick((t) => t + 1);
    }, 1200);
    return () => window.clearInterval(iv);
  }, []);

  /* ---- simulated feed outage every ~50s (3s) ---- */
  useEffect(() => {
    const iv = window.setInterval(() => {
      setConnected(false);
      window.setTimeout(() => setConnected(true), 3000);
    }, 50000);
    return () => window.clearInterval(iv);
  }, []);

  /* ---- settle expired trades (reads from a ref so settlement is a pure
         state write; side effects run outside the updater) ---- */
  const tradesRef = useRef(trades);
  tradesRef.current = trades;
  const settleTrades = useCallback(() => {
    const t = Date.now();
    const expired = tradesRef.current.filter((tr) => tr.status === "open" && tr.expiresAt <= t);
    if (!expired.length) return;
    const payouts = expired.map((tr) => {
      const asset = seedAssets.find((a) => a.id === tr.assetId)!;
      const close = asset.price;
      let status: TradeStatus;
      let profit = 0;
      if (close === tr.entryPrice) {
        status = "draw";
      } else if ((tr.direction === "up" && close > tr.entryPrice) || (tr.direction === "down" && close < tr.entryPrice)) {
        status = "won";
        profit = tr.stake * (tr.payoutPct / 100);
      } else {
        status = "lost";
        profit = -tr.stake;
      }
      return { ...tr, status, exitPrice: close, profit };
    });
    const payoutIds = new Set(payouts.map((p) => p.id));
    setTrades((prev) =>
      prev.map((tr) => (payoutIds.has(tr.id) ? (payouts.find((p) => p.id === tr.id) ?? tr) : tr)),
    );
    const newTxs: Transaction[] = payouts
      .filter((p) => p.status === "won" || p.status === "draw")
      .map((p) => ({
        id: `tx-auto-${txSeq++}`,
        accountId: p.accountId,
        type: (p.status === "won" ? "trade-payout" : "refund") as TxType,
        title: `${p.status === "won" ? "Payout" : "Draw refund"} · ${seedAssets.find((a) => a.id === p.assetId)?.symbol}`,
        amount: p.status === "won" ? +(p.stake + p.profit!).toFixed(2) : +p.stake.toFixed(2),
        status: "completed" as TxStatus,
        createdAt: Date.now(),
        reference: `TRD-${p.id.slice(-5).toUpperCase()}`,
        tradeId: p.id,
      }));
    if (newTxs.length) setTxs((prev) => [...newTxs, ...prev]);
    payouts.forEach((p) => {
      if (p.accountId === "demo" && settings.notifyTradeResults) {
        showToast(
          p.status === "won"
            ? `Trade won · ${seedAssets.find((a) => a.id === p.assetId)?.symbol} +$${p.profit!.toFixed(2)}`
            : p.status === "draw"
              ? "Draw · stake refunded"
              : `Trade lost · ${seedAssets.find((a) => a.id === p.assetId)?.symbol} −$${p.stake.toFixed(2)}`,
          p.status === "won" ? "success" : p.status === "draw" ? "info" : "error",
        );
        setNotifications((prev) => [
          {
            id: `n-${notifSeq++}`,
            title: `Trade ${p.status} · ${seedAssets.find((a) => a.id === p.assetId)?.symbol}`,
            description: p.status === "won" ? `+$${p.profit!.toFixed(2)} credited to Demo` : p.status === "draw" ? "Stake refunded" : `−$${p.stake.toFixed(2)} from Demo`,
            createdAt: Date.now(),
            read: false,
          },
          ...prev,
        ]);
      }
    });
  }, [showToast, settings.notifyTradeResults]);

  useEffect(() => {
    const iv = window.setInterval(settleTrades, 1000);
    return () => window.clearInterval(iv);
  }, [settleTrades]);

  /* ---- balances ---- */
  const { available, inTrades, pendingWithdrawal, accountTotals } = useMemo(() => {
    const lockedFor = (id: AccountId) =>
      trades.filter((t) => t.accountId === id && t.status === "open").reduce((s, t) => s + t.stake, 0);
    const demoLocked = lockedFor("demo");
    const demoAvail = 18873; // 18908 total - 35 in trades
    const realLocked = lockedFor("real");
    const realTxs = txs.filter((t) => t.accountId === "real");
    let realAvail = realTxs.reduce((s, t) => {
      if (t.status === "pending" && t.type === "withdrawal") return s;
      if (t.type === "trade-stake") return s + t.amount; // negative
      if (t.type === "trade-payout" || t.type === "refund" || t.type === "referral" || t.type === "deposit") {
        return t.status === "completed" ? s + t.amount : s;
      }
      if (t.type === "withdrawal") return s + t.amount; // negative
      return s;
    }, 0);
    realAvail -= realLocked;
    const avail = accountId === "demo" ? demoAvail : realAvail;
    const locked = accountId === "demo" ? demoLocked : realLocked;
    const pend = txs
      .filter((t) => t.accountId === accountId && t.type === "withdrawal" && t.status === "pending")
      .reduce((s, t) => s + Math.abs(t.amount), 0);
    return {
      available: +Math.max(avail, 0).toFixed(2),
      inTrades: +locked.toFixed(2),
      pendingWithdrawal: +pend.toFixed(2),
      accountTotals: {
        demo: +(demoAvail + demoLocked).toFixed(2),
        real: +(Math.max(realAvail, 0) + realLocked).toFixed(2),
      },
    };
  }, [accountId, trades, txs, tick]);

  const resetDemoBalance = useCallback(() => {
    setTrades((prev) => prev.filter((t) => t.accountId !== "demo" || t.status === "open"));
    showToast("Demo balance reset to $10,000.00", "success");
  }, [showToast]);

  /* ---- trades ---- */
  const placeTrade: Store["placeTrade"] = useCallback(
    ({ assetId, direction, stake, duration }) => {
      const asset = assets.find((a) => a.id === assetId);
      if (!asset) return { ok: false, reason: "Unknown asset" };
      if (!connected) return { ok: false, reason: "Reconnecting — prices delayed. Try again." };
      if (!asset.marketOpen) return { ok: false, reason: "Market is closed" };
      if (stake < 1) return { ok: false, reason: "Minimum is $1" };
      if (stake > 1000) return { ok: false, reason: "Maximum is $1,000 per trade" };
      if (stake > available) return { ok: false, reason: "Insufficient balance" };
      const openCount = trades.filter((t) => t.accountId === accountId && t.status === "open").length;
      if (openCount >= 10) return { ok: false, reason: "Maximum 10 open trades" };
      const id = `t-new-${tradeSeq++}`;
      const trade: Trade = {
        id,
        accountId,
        assetId,
        direction,
        stake,
        payoutPct: asset.payout,
        entryPrice: asset.price,
        openedAt: Date.now(),
        expiresAt: Date.now() + duration * MIN,
        status: "open",
      };
      setTrades((prev) => [trade, ...prev]);
      setTxs((prev) => [
        {
          id: `tx-stake-${txSeq++}`,
          accountId,
          type: "trade-stake",
          title: `Trade · ${asset.symbol}`,
          amount: -stake,
          status: "completed",
          createdAt: Date.now(),
          reference: `TRD-${id.slice(-5).toUpperCase()}`,
          tradeId: id,
        },
        ...prev,
      ]);
      if (settings.notifyTradeResults) {
        setNotifications((prev) => [
          {
            id: `n-${notifSeq++}`,
            title: `Trade opened · ${asset.symbol}`,
            description: `${direction === "up" ? "Up" : "Down"} $${stake} · expires in ${duration} min`,
            createdAt: Date.now(),
            read: false,
          },
          ...prev,
        ]);
      }
      return { ok: true };
    },
    [assets, available, accountId, trades, connected, settings.notifyTradeResults],
  );

  const cancelOpenTrade = useCallback(
    (id: string) => {
      setTrades((prev) =>
        prev.map((t) => (t.id === id && t.status === "open" ? { ...t, status: "cancelled" as TradeStatus } : t)),
      );
      const tr = trades.find((t) => t.id === id);
      if (tr) {
        setTxs((prev) => [
          {
            id: `tx-ref-${txSeq++}`,
            accountId: tr.accountId,
            type: "refund",
            title: "Refund · feed outage",
            amount: tr.stake,
            status: "completed",
            createdAt: Date.now(),
            reference: `REF-${id.slice(-5).toUpperCase()}`,
            tradeId: id,
          },
          ...prev,
        ]);
      }
    },
    [trades],
  );

  /* ---- wallet ops ---- */
  const deposit = useCallback(
    (method: string, amount: number, fee: number) => {
      const tx: Transaction = {
        id: `tx-dep-${txSeq++}`,
        accountId,
        type: "deposit",
        title: `Deposit · ${method}`,
        amount,
        status: accountId === "demo" ? "failed" : "pending",
        createdAt: Date.now(),
        method,
        reference: `DEP-${10000 + txSeq}`,
        fee,
      };
      setTxs((prev) => [tx, ...prev]);
      if (accountId === "demo") {
        showToast("Demo account — deposits disabled. Switch to Real.", "error");
      } else {
        showToast("Deposit submitted — pending confirmation", "success");
        setNotifications((prev) => [
          { id: `n-${notifSeq++}`, title: "Deposit pending", description: `$${amount} via ${method}`, createdAt: Date.now(), read: false },
          ...prev,
        ]);
      }
    },
    [accountId, showToast],
  );

  const requestWithdrawal: Store["requestWithdrawal"] = useCallback(
    (method, amount, fee) => {
      if (!settings.kycVerified) return { ok: false, reason: "KYC verification required" };
      if (!settings.twofaEnabled) return { ok: false, reason: "Enable 2FA to withdraw" };
      if (amount > available) return { ok: false, reason: "Insufficient balance" };
      if (amount < 10) return { ok: false, reason: "Minimum withdrawal is $10" };
      const tx: Transaction = {
        id: `tx-wd-${txSeq++}`,
        accountId,
        type: "withdrawal",
        title: `Withdrawal · ${method}`,
        amount: -amount,
        status: "pending",
        createdAt: Date.now(),
        method,
        reference: `WDR-${10000 + txSeq}`,
        fee,
      };
      setTxs((prev) => [tx, ...prev]);
      showToast("Withdrawal submitted — funds locked until review", "success");
      return { ok: true };
    },
    [settings.kycVerified, settings.twofaEnabled, available, accountId, showToast],
  );

  /* ---- referral ---- */
  const referral = useMemo(() => {
    const lifetime = referralLifetime();
    const month = seedCommissions
      .filter((c) => c.status === "credited" && Date.now() - c.creditedAt < 30 * 24 * 60 * MIN)
      .reduce((s, c) => s + c.amount, 0);
    const pending = seedCommissions.filter((c) => c.status === "pending").reduce((s, c) => s + c.amount, 0);
    const activeCount = seedRefUsers.filter((u) => u.active).length;
    const current = 5;
    return {
      code: "TRADEX-JAY42",
      link: "https://tradex.app/r/TRADEX-JAY42",
      users: seedRefUsers,
      commissions: seedCommissions,
      lifetimeEarned: lifetime,
      monthEarned: +month.toFixed(2),
      pendingEarned: +pending.toFixed(2),
      tier: { current, next: 10, needForNext: 10, activeCount },
    };
  }, []);

  /* ---- notifications ---- */
  const unreadCount = notifications.filter((n) => !n.read).length;
  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);
  const pushNotification = useCallback((n: { title: string; description?: string }) => {
    setNotifications((prev) => [{ id: `n-${notifSeq++}`, ...n, createdAt: Date.now(), read: false }, ...prev]);
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    // Module-level currency used by the pure fmt* helpers; set outside the
    // updater so the conversion applies to this render already.
    if (patch.currency) setActiveCurrency(patch.currency);
  }, []);

  const priceOf = useCallback(
    (assetId: string) => assets.find((a) => a.id === assetId)?.price ?? 0,
    [assets],
  );

  /* ---- client gate: time-dependent markup (countdowns, prices, dates) is
         only rendered once the store is on the client ---- */
  useEffect(() => {
    setReady(true);
  }, []);

  const value: Store = {
    ready,
    connected,
    assets,
    priceOf,
    accountId,
    setAccountId,
    balanceHidden,
    setBalanceHidden,
    available,
    inTrades,
    pendingWithdrawal,
    accountTotals,
    resetDemoBalance,
    trades,
    transactions: txs,
    openTrades: trades.filter((t) => t.accountId === accountId && t.status === "open"),
    settledTrades: trades.filter((t) => t.accountId === accountId && t.status !== "open"),
    placeTrade,
    cancelOpenTrade,
    deposit,
    requestWithdrawal,
    referral,
    notifications,
    unreadCount,
    markAllRead,
    pushNotification,
    settings,
    updateSettings,
    toast,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

function referralLifetime() {
  return +(4.2 + 1.8 + 2.6 + 1.4 + 1.0).toFixed(2);
}

/* ------------------------------------------------------------------ */
/* Formatting helpers                                                  */
/* ------------------------------------------------------------------ */

/** Money formatting with live currency conversion (USD base → active). */
export function fmtMoney(v: number, decimals?: number) {
  return fmtAmount(v, decimals);
}

export function fmtPrice(v: number) {
  if (v >= 1000) return v.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  if (v >= 10) return v.toFixed(2);
  return v.toFixed(4);
}

export function fmtCountdown(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function fmtTime(ts: number) {
  return new Date(ts).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
}

export function fmtDate(ts: number) {
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
}
