"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Pause, Play, RefreshCw } from "lucide-react";
import type { AdminStats } from "@/lib/admin/types";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/wallet/format";
import { Card, buttonQuiet } from "../kit";

/** Says how fresh the numbers are, and lets the administrator refresh them or hold them still. */
export function LiveBar({ updatedAt, busy, paused, onRefresh, onTogglePause }: { updatedAt: number; busy: boolean; paused: boolean; onRefresh: () => void; onTogglePause: () => void }) {
  // The clock lives here so that only this line re-renders each second.
  const [now, setNow] = useState(updatedAt);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const age = Math.max(0, Math.round((now - updatedAt) / 1000));
  const ago = age < 5 ? "just now" : age < 60 ? `${age} seconds ago` : `${Math.floor(age / 60)} min ago`;

  return (
    <div className="vt-card flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border px-4 py-2.5">
      <p className="flex items-center gap-2.5 text-xs text-text-muted">
        <span aria-hidden="true" className={cn("relative isolate h-2.5 w-2.5 rounded-full", paused ? "bg-text-muted" : "vt-ping bg-primary")} />
        <span>
          <strong className="text-text">{paused ? "Live updates paused" : "Live"}</strong> · updated {ago}
        </span>
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={onTogglePause} className={cn(buttonQuiet, "min-h-9 px-3 py-1.5 text-xs")}>
          {paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
          {paused ? "Resume updates" : "Pause updates"}
        </button>
        {/* Not disabled while loading: that would throw keyboard focus off the button. */}
        <button type="button" onClick={busy ? undefined : onRefresh} aria-busy={busy} className={cn(buttonQuiet, "min-h-9 px-3 py-1.5 text-xs")}>
          <RefreshCw size={13} aria-hidden="true" className={busy ? "animate-spin" : undefined} />
          Refresh
        </button>
      </div>
    </div>
  );
}

const dayName = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** "92%" of decided requests approved, or a dash when none has been decided yet. */
const approvalRate = (g: AdminStats["deposits"]) => (g.approved + g.rejected ? `${Math.round((g.approved / (g.approved + g.rejected)) * 100)}%` : "—");

/** Sums what the server already sent for the chosen range. Nothing here changes a balance. */
export function MoneyFlow({ data }: { data: AdminStats }) {
  const paidIn = data.series.reduce((sum, s) => sum + s.deposits, 0);
  const paidOut = data.series.reduce((sum, s) => sum + s.withdrawals, 0);
  const net = paidIn - paidOut;
  const largest = Math.max(paidIn, paidOut, 1);
  const busiest = data.series.reduce<AdminStats["series"][number] | null>((best, s) => (s.transactions > (best?.transactions ?? 0) ? s : best), null);

  const bars = [
    { name: "Money in (approved deposits)", value: paidIn, color: "bg-emerald-500" },
    { name: "Money out (approved withdrawals)", value: paidOut, color: "bg-red-500" },
  ];
  const facts = [
    { name: net < 0 ? "Net outflow" : "Net inflow", value: formatMoney(Math.abs(net)) },
    { name: "Deposits approved, all time", value: approvalRate(data.deposits) },
    { name: "Withdrawals approved, all time", value: approvalRate(data.withdrawals) },
    { name: "Busiest day", value: busiest ? `${dayName(busiest.day)} · ${busiest.transactions}` : "—" },
  ];

  return (
    <Card title="Money flow" subtitle="For the date range chosen above">
      <div className="space-y-3">
        {bars.map((b) => (
          <div key={b.name}>
            <div className="mb-1 flex justify-between gap-3 text-xs">
              <span className="text-text-muted">{b.name}</span>
              <span className="font-bold tabular-nums text-text">{formatMoney(b.value)}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-surface-soft">
              <motion.div className={cn("h-full rounded-full", b.color)} initial={{ width: 0 }} animate={{ width: `${(b.value / largest) * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
            </div>
          </div>
        ))}
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {facts.map((f) => (
          <div key={f.name} className="rounded-xl bg-surface-soft p-3">
            <dt className="text-[0.68rem] font-semibold uppercase tracking-wide text-text-muted">{f.name}</dt>
            <dd className="mt-1 break-words font-display text-base font-extrabold tabular-nums text-text">{f.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
