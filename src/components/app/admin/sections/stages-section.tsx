"use client";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Download, Minus, RefreshCw, Search } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { adminApi, type MemberListResponse } from "@/lib/admin/api";
import type { AdminMemberRow } from "@/lib/admin/types";
import { formatDateTime, formatMoney } from "@/lib/wallet/format";
import { Badge, CountUp, Empty, ErrorBox, Loading, Pager, PageHeader, Stagger, Item, TableWrap, Th, Td, button, buttonQuiet, input } from "../kit";

const STAGES = [
  {
    key: "null",
    num: null,
    label: "Neutral",
    color: "bg-neutral-400",
    ring: "ring-neutral-400/30",
    iconBg: "bg-neutral-200 dark:bg-neutral-700",
    iconText: "text-neutral-600 dark:text-neutral-300",
    desc: 'Default for every new signup. Any withdrawal attempt shows the "Deposit requirement" popup (needs GHS 600 deposited). Auto-promotes to Stage 0 the moment a single approved deposit hits GHS 1,000.',
  },
  {
    key: "0",
    num: 0,
    label: "In review",
    color: "bg-neutral-500",
    ring: "ring-neutral-500/30",
    iconBg: "bg-neutral-300 dark:bg-neutral-600",
    iconText: "text-neutral-700 dark:text-neutral-200",
    desc: 'Automatic — reached via a qualifying approved deposit while Neutral. Shows the "Withdrawal Deposit Required" popup (15% of withdrawal: 5% tax + 10% processing). Min withdrawal GHS 550.',
  },
  {
    key: "1",
    num: 1,
    label: "Verified",
    color: "bg-blue-500",
    ring: "ring-blue-500/30",
    iconBg: "bg-blue-500",
    iconText: "text-white",
    desc: 'Manual — admin promotes from Stage 0. Still gated behind the "Deposit requirement" popup (GHS 1,000). Min withdrawal GHS 550.',
  },
  {
    key: "2",
    num: 2,
    label: "Trusted",
    color: "bg-orange-500",
    ring: "ring-orange-500/30",
    iconBg: "bg-orange-500",
    iconText: "text-white",
    desc: '"Additional deposit required" popup — must have approved deposits ≥ 10% of the withdrawal amount. Min withdrawal GHS 10,000.',
  },
  {
    key: "3",
    num: 3,
    label: "Approved",
    color: "bg-red-500",
    ring: "ring-red-500/30",
    iconBg: "bg-red-500",
    iconText: "text-white",
    desc: 'Auto-locks the account the moment it enters this stage. Two conditions, in order: (1) approved deposits ≥ 10% of the withdrawal amount ("Additional deposit required" popup); (2) once that is met, the "account blocked" popup shows until an admin unblocks. Min withdrawal GHS 40,000.',
  },
  {
    key: "4",
    num: 4,
    label: "VIP",
    color: "bg-emerald-500",
    ring: "ring-emerald-500/30",
    iconBg: "bg-emerald-500",
    iconText: "text-white",
    desc: 'No blocks — but still needs approved deposits ≥ 10% of the withdrawal amount ("Additional deposit required" popup if not yet met, rare for VIP accounts). Min withdrawal GHS 50,000.',
  },
] as const;

type StageEntry = (typeof STAGES)[number];

interface Props {
  onOpenMember?: (id: string) => void;
}

export function StagesSection({ onOpenMember }: Props) {
  const [data, setData] = useState<{ counts: Record<string, number>; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [drill, setDrill] = useState<StageEntry | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await adminApi.stageStats();
    if (result.ok) {
      setData(result.value);
    } else {
      setError(result.error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorBox message={error} onRetry={load} />;

  if (drill) {
    return (
      <StageDrillDown
        stage={drill}
        count={data?.counts[drill.key] ?? 0}
        onBack={() => setDrill(null)}
        onOpenMember={onOpenMember}
      />
    );
  }

  const total = data?.total ?? 0;
  const counts = data?.counts ?? {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Player stages"
        description="Every new account starts Neutral. A qualifying deposit auto-promotes to Stage 0 — every move after that is manual, one stage at a time."
        actions={
          <div className="flex gap-2">
            <button type="button" onClick={load} className={cn(buttonQuiet, "gap-1.5")} disabled={loading}>
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
            <a href="/api/admin/stages?format=csv" className={cn(buttonQuiet, "gap-1.5")} download>
              <Download size={14} aria-hidden="true" /> Export CSV
            </a>
          </div>
        }
      />

      {/* Distribution bar */}
      <div className="space-y-2">
        <div className="flex h-3 overflow-hidden rounded-full bg-surface-soft">
          {STAGES.map((s) => {
            const count = counts[s.key] ?? 0;
            const pct = total > 0 ? (count / total) * 100 : 0;
            if (pct === 0) return null;
            return (
              <motion.div
                key={s.key}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className={cn(s.color, "h-full first:rounded-l-full last:rounded-r-full")}
                title={`${s.label}: ${count} (${pct.toFixed(1)}%)`}
              />
            );
          })}
        </div>
        <div className="flex items-center justify-end gap-1 text-xs text-text-muted">
          {STAGES.map((s, i) => (
            <span key={s.key} className="flex items-center gap-1">
              <span className={cn("inline-block h-2.5 w-2.5 rounded-full", s.color)} />
              <span className="font-mono font-semibold">{counts[s.key] ?? 0}</span>
              {i < STAGES.length - 1 ? <span className="mx-0.5 text-text-muted/50">&gt;</span> : null}
            </span>
          ))}
        </div>
      </div>

      {/* Stage cards */}
      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STAGES.map((s) => {
          const count = counts[s.key] ?? 0;
          const pct = total > 0 ? ((count / total) * 100).toFixed(0) : "0";
          return (
            <Item key={s.key}>
              <button
                type="button"
                onClick={() => setDrill(s)}
                className="group relative flex w-full flex-col rounded-2xl border border-border bg-surface p-5 text-left transition hover:border-primary/40 hover:shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className={cn("grid h-10 w-10 place-items-center rounded-full text-sm font-bold", s.iconBg, s.iconText)}>
                      {s.num === null ? <Minus size={16} /> : s.num}
                    </span>
                    <div>
                      <p className="text-[0.65rem] font-bold uppercase tracking-wider text-text-muted">
                        {s.num === null ? "Neutral" : `Stage ${s.num}`}
                      </p>
                      <p className="text-sm font-bold text-text">{s.label}</p>
                    </div>
                  </div>
                  <span className="text-text-muted transition group-hover:translate-x-0.5">&rarr;</span>
                </div>

                <p className="mt-4 font-display text-3xl font-extrabold text-text">
                  <CountUp value={String(count)} />
                </p>
                <p className="mt-0.5 text-xs text-text-muted">{pct}% of base</p>

                {/* Mini bar */}
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-soft">
                  <motion.div
                    className={cn(s.color, "h-full rounded-full")}
                    initial={{ width: 0 }}
                    animate={{ width: total > 0 ? `${(count / total) * 100}%` : "0%" }}
                    transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>

                <p className="mt-4 text-xs leading-relaxed text-text-muted">{s.desc}</p>
              </button>
            </Item>
          );
        })}
      </Stagger>
    </div>
  );
}

/* ── Stage drill-down: members in a single stage ── */

function StageDrillDown({
  stage,
  count,
  onBack,
  onOpenMember,
}: {
  stage: StageEntry;
  count: number;
  onBack: () => void;
  onOpenMember?: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<MemberListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await adminApi.members({ q: search, stage: stage.key, page, sort: "recent" });
    if (result.ok) setData(result.value);
    else setError(result.error);
    setLoading(false);
  }, [search, stage.key, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const doSearch = () => {
    setPage(1);
    setSearch(query);
  };

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button type="button" onClick={onBack} className={cn(buttonQuiet, "gap-1.5")}>
          <ArrowLeft size={14} /> Back
        </button>
        <div className="flex items-center gap-3">
          <span className={cn("grid h-10 w-10 place-items-center rounded-full text-sm font-bold", stage.iconBg, stage.iconText)}>
            {stage.num === null ? <Minus size={16} /> : stage.num}
          </span>
          <div>
            <p className="text-sm font-bold text-text">
              {stage.label} {stage.num !== null && <span className="text-text-muted">· Stage {stage.num}</span>}
              {stage.num === null && <span className="text-text-muted">· No stage</span>}
            </p>
            <p className="text-xs text-text-muted">{count} account{count !== 1 ? "s" : ""} in this stage</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          doSearch();
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search username, phone, email or wallet ID…"
            className={cn(input, "pl-9")}
          />
        </div>
        <button type="submit" className={cn(button, "gap-1.5")}>
          <Search size={14} /> Search
        </button>
      </form>

      {/* Table */}
      {loading && !data ? (
        <Loading />
      ) : error && !data ? (
        <ErrorBox message={error} onRetry={load} />
      ) : !data?.rows.length ? (
        <Empty>No members in this stage{search ? ` matching "${search}"` : ""}.</Empty>
      ) : (
        <>
          <TableWrap>
            <thead>
              <tr>
                <Th>Player</Th>
                <Th>Status</Th>
                <Th className="text-right">Balance</Th>
                <Th className="text-right">Deposits</Th>
                <Th className="text-right">Withdrawals</Th>
                <Th>Joined</Th>
                <Th>Last active</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {data.rows.map((m) => (
                <MemberRow key={m.id} member={m} onOpen={onOpenMember} />
              ))}
            </tbody>
          </TableWrap>
          <Pager page={data.page} pages={pages} total={data.total} noun="member" onPage={setPage} />
        </>
      )}
    </div>
  );
}

function MemberRow({ member: m, onOpen }: { member: AdminMemberRow; onOpen?: (id: string) => void }) {
  return (
    <tr className="border-t border-border transition hover:bg-surface-soft/50">
      <Td>
        <div className="min-w-[140px]">
          <p className="font-semibold text-text">{m.username}</p>
          <p className="text-xs text-text-muted">{m.phone}</p>
          <p className="font-mono text-[0.65rem] text-text-muted">{m.walletId}</p>
        </div>
      </Td>
      <Td>
        <Badge tone={m.status === "active" ? "good" : "bad"}>{m.status}</Badge>
      </Td>
      <Td className="text-right font-mono">{formatMoney(m.balance)}</Td>
      <Td className="text-right font-mono">{formatMoney(m.depositsTotal)}</Td>
      <Td className="text-right font-mono">{formatMoney(m.withdrawalsTotal)}</Td>
      <Td className="whitespace-nowrap text-xs">{formatDateTime(m.createdAt)}</Td>
      <Td className="whitespace-nowrap text-xs">{m.lastLoginAt ? formatDateTime(m.lastLoginAt) : "—"}</Td>
      <Td>
        <button type="button" onClick={() => onOpen?.(m.id)} className={cn(buttonQuiet, "gap-1 text-xs")}>
          Manage <span aria-hidden="true">&rarr;</span>
        </button>
      </Td>
    </tr>
  );
}
