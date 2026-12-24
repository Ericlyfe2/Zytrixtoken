"use client";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Ban, CheckCircle2, Copy, Download, KeyRound, Lock, Pencil, Search, Unlock, Wallet } from "lucide-react";
import { adminApi, qs, type MemberDetailResponse, type MemberListResponse } from "@/lib/admin/api";
import type { AdminMemberRow } from "@/lib/admin/types";
import { formatDateTime, formatMoney } from "@/lib/wallet/format";
import { cn } from "@/lib/utils";
import { normalizeStage, stageLabel } from "@/lib/wallet/stage";
import {
  Badge,
  Card,
  Confirm,
  Empty,
  ErrorBox,
  Label,
  Loading,
  Modal,
  PageHeader,
  TableWrap,
  Td,
  Th,
  button,
  buttonQuiet,
  input,
  useToast,
} from "../kit";

export function MembersSection({ initialMember, initialQuery = "", onOpenWallet }: { initialMember: string | null; initialQuery?: string; onOpenWallet: (id: string) => void }) {
  const [q, setQ] = useState(initialQuery);
  const [term, setTerm] = useState(initialQuery);
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(1);
  const [joined, setJoined] = useState({ from: "", to: "" });
  const [data, setData] = useState<MemberListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(initialMember);

  // The console search bar and notification links can change these while the section is open.
  // Adjusting state during render is the documented React pattern for a changed prop.
  const [prevMember, setPrevMember] = useState(initialMember);
  if (initialMember !== prevMember) {
    setPrevMember(initialMember);
    setSelected(initialMember);
  }
  const [prevQuery, setPrevQuery] = useState(initialQuery);
  if (initialQuery !== prevQuery) {
    setPrevQuery(initialQuery);
    setQ(initialQuery);
    setTerm(initialQuery);
    setStatus("all");
    setPage(1);
  }

  const load = useCallback(async () => {
    setError(null);
    const result = await adminApi.members({ q: term, status, sort, page, ...joined });
    if (result.ok) setData(result.value);
    else setError(result.error);
  }, [term, status, sort, page, joined]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Members"
        description="Every registered account. Search by name, phone, email or wallet ID."
        actions={
          <a href={`/api/admin/members?${qs({ q: term, status, sort, ...joined, format: "csv" })}`} download className={buttonQuiet}>
            <Download size={14} aria-hidden="true" /> Export CSV
          </a>
        }
      />

      <Card>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setTerm(q.trim());
          }}
        >
          <div className="relative flex-1">
            <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, phone, email or wallet ID" aria-label="Search members" className={cn(input, "pl-9")} />
          </div>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status" className={cn(input, "sm:w-40")}>
            <option value="all">All accounts</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort members" className={cn(input, "sm:w-44")}>
            <option value="recent">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="balance">Highest balance</option>
            <option value="deposits">Most deposited</option>
            <option value="username">Name A to Z</option>
          </select>
          <button type="submit" className={button}>Search</button>
        </form>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:flex">
          <div>
            <Label htmlFor="joined-from">Joined from</Label>
            <input id="joined-from" type="date" value={joined.from} onChange={(e) => { setJoined({ ...joined, from: e.target.value }); setPage(1); }} className={input} />
          </div>
          <div>
            <Label htmlFor="joined-to">Joined to</Label>
            <input id="joined-to" type="date" value={joined.to} onChange={(e) => { setJoined({ ...joined, to: e.target.value }); setPage(1); }} className={input} />
          </div>
        </div>
      </Card>

      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}

      {!data ? (
        <Loading label="Loading members…" />
      ) : data.rows.length === 0 ? (
        <Empty>No member matches that search.</Empty>
      ) : (
        <Card>
          <TableWrap>
            <thead>
              <tr>
                <Th>Member</Th>
                <Th>Wallet ID</Th>
                <Th className="text-right">Balance</Th>
                <Th className="text-right">Deposits</Th>
                <Th>Status</Th>
                <Th>Joined</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {data.rows.map((m) => (
                <tr key={m.id}>
                  <Td>
                    <p className="font-semibold">{m.username}</p>
                    <p className="text-xs text-text-muted">{m.phone} · {m.email}</p>
                  </Td>
                  <Td><span className="font-mono text-xs">{m.walletId}</span></Td>
                  <Td className="text-right font-semibold tabular-nums">
                    {formatMoney(m.balance)}
                    {m.promoBalance > 0 ? (
                      <span className="block text-xs font-normal text-amber-700 dark:text-amber-400">{formatMoney(m.promoBalance)} promo</span>
                    ) : null}
                  </Td>
                  <Td className="text-right tabular-nums">{formatMoney(m.depositsTotal)}</Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      <Badge tone={m.status === "active" ? "good" : "bad"}>{m.status}</Badge>
                      {m.pendingCount > 0 ? <Badge tone="warn">{m.pendingCount} pending</Badge> : null}
                    </div>
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-text-muted">{formatDateTime(m.createdAt)}</Td>
                  <Td>
                    <button type="button" onClick={() => setSelected(m.id)} className="text-xs font-bold text-secondary">
                      Open
                    </button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
            <span>
              {data.total} member{data.total === 1 ? "" : "s"} · page {data.page} of {pages}
            </span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className={cn(buttonQuiet, "py-1.5")}>
                Previous
              </button>
              <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className={cn(buttonQuiet, "py-1.5")}>
                Next
              </button>
            </div>
          </div>
        </Card>
      )}

      {selected ? (
        <MemberDetail
          id={selected}
          onClose={() => setSelected(null)}
          onChanged={() => void load()}
          onOpenWallet={() => {
            const id = selected;
            setSelected(null);
            onOpenWallet(id);
          }}
        />
      ) : null}
    </div>
  );
}

const TABS = ["Profile", "Money", "Adjustments", "Tickets", "Audit"] as const;

function MemberDetail({ id, onClose, onChanged, onOpenWallet }: { id: string; onClose: () => void; onChanged: () => void; onOpenWallet: () => void }) {
  const toast = useToast();
  const [data, setData] = useState<MemberDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Profile");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [edit, setEdit] = useState<{ username: string; phone: string } | null>(null);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  // The password just reset by this administrator, marked as temporary until the panel closes.
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  async function resetPassword() {
    setBusy(true);
    const result = await adminApi.resetMemberPassword(id);
    setBusy(false);
    setResetOpen(false);
    if (!result.ok) {
      toast.push("error", result.error);
      return;
    }
    setTempPassword(result.value.temporaryPassword);
    toast.push("success", "Password reset. The member was signed out everywhere.");
    await load();
  }

  const load = useCallback(async () => {
    const result = await adminApi.member(id);
    if (result.ok) {
      setData(result.value);
      setNote(result.value.member.adminNote);
    } else setError(result.error);
  }, [id]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function patch(input: Parameters<typeof adminApi.updateMember>[0], message: string) {
    setBusy(true);
    const result = await adminApi.updateMember(input);
    setBusy(false);
    if (!result.ok) {
      toast.push("error", result.error);
      return;
    }
    toast.push("success", message);
    await load();
    onChanged();
  }

  function copyPassword() {
    const value = member?.password ?? tempPassword;
    if (!value) return;
    void navigator.clipboard?.writeText(value).then(
      () => toast.push("success", "Copied."),
      () => toast.push("error", "Copy did not work. Select the password and copy it."),
    );
  }

  const member = data?.member;

  return (
    <Modal
      title={member ? member.username : "Member"}
      onClose={onClose}
      className="zt-member-panel max-w-[760px] rounded-t-3xl bg-surface shadow-2xl sm:rounded-2xl"
      headerClassName="border-b border-border bg-surface px-6 py-5 sm:px-8 sm:py-6"
      titleClassName="font-sans text-2xl font-bold leading-tight tracking-[-0.02em] text-text sm:text-[26px]"
      closeClassName="rounded-[10px] border border-border bg-surface text-text-muted transition-colors hover:rotate-0 hover:bg-surface-soft hover:text-text"
      bodyClassName="bg-surface p-6 sm:p-8"
    >
      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}
      {!member ? (
        <Loading label="Loading the member…" />
      ) : (
        <div className="space-y-5">
          {/* Summary cards: BALANCE, DEPOSITS, WITHDRAWALS, PROMO CREDIT. */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SummaryCard label="BALANCE" value={formatMoney(member.balance)} />
            <SummaryCard label="DEPOSITS" value={formatMoney(member.depositsTotal)} />
            <SummaryCard label="WITHDRAWALS" value={formatMoney(member.withdrawalsTotal)} />
            <SummaryCard label="PROMO CREDIT" value={formatMoney(member.promoBalance)} hint="Not withdrawable" />
          </div>

          {/* Actions: Adjust wallet, Suspend (or Reactivate), Edit profile. */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onOpenWallet}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#F5B800] px-5 text-sm font-semibold text-[#111827] transition hover:bg-[#E7AD00] active:scale-[0.98]"
            >
              <Wallet size={16} aria-hidden="true" /> Adjust wallet
            </button>
            {member.status === "active" ? (
              <button
                type="button"
                onClick={() => setSuspendOpen(true)}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#FEE2E2] px-5 text-sm font-semibold text-[#DC2626] transition hover:bg-[#FDD5D5] active:scale-[0.98]"
              >
                <Ban size={16} aria-hidden="true" /> Suspend
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void patch({ id, status: "active" }, "Account reactivated.")}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-50 px-5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <CheckCircle2 size={16} aria-hidden="true" /> Reactivate
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => setEdit(edit ? null : { username: member.username, phone: member.phone })}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-text transition hover:bg-surface-soft active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Pencil size={16} aria-hidden="true" /> Edit profile
            </button>
          </div>

          {edit ? (
            <form
              className="grid gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                void patch({ id, username: edit.username, phone: edit.phone }, "Profile saved.");
                setEdit(null);
              }}
            >
              <div>
                <Label htmlFor="m-username">Username</Label>
                <input id="m-username" value={edit.username} onChange={(e) => setEdit({ ...edit, username: e.target.value })} className={input} />
              </div>
              <div>
                <Label htmlFor="m-phone">Phone</Label>
                <input id="m-phone" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} className={input} />
              </div>
              <div className="sm:col-span-2">
                <button type="submit" disabled={busy} className="inline-flex h-10 items-center justify-center rounded-xl bg-[#F5B800] px-4 text-sm font-semibold text-[#111827] transition hover:bg-[#E7AD00] disabled:cursor-not-allowed disabled:opacity-60">
                  Save profile
                </button>
              </div>
            </form>
          ) : null}

          {/* Permissions: the two account toggles side by side. */}
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm leading-5 text-text">
              <input
                type="checkbox"
                checked={member.canDeposit}
                disabled={busy}
                onChange={(e) => void patch({ id, canDeposit: e.target.checked }, e.target.checked ? "Deposits allowed." : "Deposits blocked.")}
                className="h-4 w-4 shrink-0 cursor-pointer rounded accent-[#2563EB] disabled:cursor-not-allowed"
              />
              Can make deposits
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-sm leading-5 text-text">
              <input
                type="checkbox"
                checked={member.canWithdraw}
                disabled={busy}
                onChange={(e) => void patch({ id, canWithdraw: e.target.checked }, e.target.checked ? "Withdrawals allowed." : "Withdrawals blocked.")}
                className="h-4 w-4 shrink-0 cursor-pointer rounded accent-[#2563EB] disabled:cursor-not-allowed"
              />
              Can request withdrawals
            </label>
          </div>

          {/* Stage gate controls. */}
          <div className="rounded-xl border border-border bg-surface px-4 py-3.5 sm:px-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-text-muted">Withdrawal stage</p>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={member.stage === null ? "null" : String(member.stage)}
                disabled={busy}
                onChange={(e) => {
                  const val = e.target.value === "null" ? null : Number(e.target.value);
                  void patch({ id, stage: val }, `Stage set to ${val === null ? "Neutral" : `Stage ${val}`}.`);
                }}
                aria-label="Withdrawal stage"
                className={cn(input, "w-40")}
              >
                <option value="null">Neutral</option>
                <option value="0">Stage 0</option>
                <option value="1">Stage 1</option>
                <option value="2">Stage 2</option>
                <option value="3">Stage 3</option>
                <option value="4">Stage 4 (VIP)</option>
              </select>
              {member.blocked ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void patch({ id, blocked: false }, "Account unblocked.")}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-50 px-4 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Unlock size={14} aria-hidden="true" /> Unblock
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void patch({ id, blocked: true }, "Account blocked.")}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#FEE2E2] px-4 text-sm font-semibold text-[#DC2626] transition hover:bg-[#FDD5D5] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Lock size={14} aria-hidden="true" /> Block
                </button>
              )}
            </div>
            <p className="mt-2 text-xs text-text-muted">
              Approved deposits: <span className="font-semibold text-text">{formatMoney(member.totalDeposited)}</span>.
              {member.stage !== null && member.stage >= 2 ? (
                <> Min withdrawal: <span className="font-semibold text-text">{formatMoney(member.stage === 2 ? 10_000_00 : member.stage === 3 ? 40_000_00 : member.stage === 4 ? 50_000_00 : 550_00)}</span>.</>
              ) : null}
            </p>
          </div>

          {/* Internal note. */}
          <div>
            <label htmlFor="admin-note" className="mb-2 block text-sm font-semibold leading-5 text-text">
              Internal note (members never see this)
            </label>
            <textarea
              id="admin-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              className="block min-h-[92px] w-full resize-y rounded-xl border border-border bg-surface px-3.5 py-3 text-sm leading-6 text-text outline-none transition-shadow placeholder:text-text-muted focus:ring-2 focus:ring-[#2563EB]/15 disabled:opacity-60"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => void patch({ id, adminNote: note }, "Note saved.")}
              className="mt-3 inline-flex h-10 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-soft active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Save note
            </button>
          </div>

          {/* Tabs. */}
          <div>
            <div role="tablist" aria-label="Member details" className="vt-scroll-x flex items-center gap-1 overflow-x-auto border-b border-border pb-3 sm:gap-2">
              {TABS.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  id={`member-tab-${t.toLowerCase()}`}
                  aria-selected={tab === t}
                  aria-controls="member-tabpanel"
                  tabIndex={tab === t ? 0 : -1}
                  onClick={() => setTab(t)}
                  onKeyDown={(e) => {
                    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                    e.preventDefault();
                    const index = TABS.indexOf(t);
                    const next = TABS[(index + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
                    setTab(next);
                    requestAnimationFrame(() => document.getElementById(`member-tab-${next.toLowerCase()}`)?.focus());
                  }}
                  className={cn(
                    "shrink-0 rounded-full px-4 py-1.5 text-sm transition-colors",
                    tab === t ? "bg-[#FEF3C7] font-semibold text-[#92400E]" : "font-medium text-text-muted hover:bg-surface-soft hover:text-text",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>

            <div id="member-tabpanel" role="tabpanel" aria-labelledby={`member-tab-${tab.toLowerCase()}`} className="pt-5">
              {tab === "Profile" ? (
                <dl className="grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-2 lg:gap-x-14">
                  {/* Row pairs keep the two columns aligned: left Phone, Wallet ID, Status, Last sign-in;
                      right Email, Username, Password, Role, Joined, Pending requests. */}
                  <Info label="PHONE" value={member.phone} />
                  <Info label="EMAIL" value={member.email} />
                  <Info label="WALLET ID" value={member.walletId} />
                  <Info label="USERNAME" value={member.username} />
                  <Info label="STATUS" value={member.status} />
                  <PasswordField
                    password={member.password ?? tempPassword}
                    temporary={Boolean(tempPassword)}
                    role={member.role}
                    busy={busy}
                    onReset={() => setResetOpen(true)}
                    onCopy={copyPassword}
                  />
                  <Info label="LAST SIGN-IN" value={member.lastLoginAt ? formatDateTime(member.lastLoginAt) : "Not recorded"} />
                  <Info label="ROLE" value={member.role} />
                  <div className="hidden sm:block" aria-hidden="true" />
                  <Info label="JOINED" value={formatDateTime(member.createdAt)} />
                  <div className="hidden sm:block" aria-hidden="true" />
                  <Info label="PENDING REQUESTS" value={String(member.pendingCount)} />
                  <Info label="STAGE" value={
                    <span className="flex items-center gap-2">
                      {stageLabel(normalizeStage(member.stage))}
                      {member.blocked ? <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:bg-red-900/30 dark:text-red-400">Blocked</span> : null}
                    </span>
                  } />
                  <Info label="TOTAL DEPOSITED" value={formatMoney(member.totalDeposited)} />
                </dl>
              ) : (
                <div className="max-h-80 overflow-y-auto pr-1 text-sm">
                  {tab === "Money" ? (
                    data.requests.length === 0 ? (
                      <Empty>No deposits or withdrawals yet.</Empty>
                    ) : (
                      <ul className="divide-y divide-border/60">
                        {data.requests.map((r) => (
                          <li key={r.id} className="flex items-center justify-between gap-2 py-2.5">
                            <div>
                              <p className="font-semibold capitalize">
                                {r.type} · {formatMoney(r.amount)}
                              </p>
                              <p className="text-xs text-text-muted">
                                {r.ref} · {formatDateTime(r.createdAt)}
                              </p>
                            </div>
                            <Badge tone={r.status === "approved" ? "good" : r.status === "rejected" ? "bad" : "warn"}>{r.status}</Badge>
                          </li>
                        ))}
                      </ul>
                    )
                  ) : null}

                  {tab === "Adjustments" ? (
                    data.adjustments.length === 0 ? (
                      <Empty>No manual adjustment for this member.</Empty>
                    ) : (
                      <ul className="divide-y divide-border/60">
                        {data.adjustments.map((a) => (
                          <li key={a.id} className="py-2.5">
                            <p className="font-semibold">
                              {a.kind === "credit" ? "+" : "−"}
                              {formatMoney(a.amount)} · {a.reason}
                            </p>
                            <p className="text-xs text-text-muted">
                              {a.ref} · {formatMoney(a.balanceBefore)} → {formatMoney(a.balanceAfter)} · {formatDateTime(a.createdAt)}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )
                  ) : null}

                  {tab === "Tickets" ? (
                    data.tickets.length === 0 ? (
                      <Empty>No tickets from this member.</Empty>
                    ) : (
                      <ul className="divide-y divide-border/60">
                        {data.tickets.map((t) => (
                          <li key={t.id} className="py-2.5">
                            <p className="font-semibold">{t.subject}</p>
                            <p className="text-xs text-text-muted">
                              {t.status} · {formatDateTime(t.createdAt)}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )
                  ) : null}

                  {tab === "Audit" ? (
                    data.audit.length === 0 ? (
                      <Empty>No administrator action on this account.</Empty>
                    ) : (
                      <ul className="divide-y divide-border/60">
                        {data.audit.map((a) => (
                          <li key={a.id} className="py-2.5">
                            <p className="font-mono text-xs font-semibold">{a.action}</p>
                            <p className="text-xs text-text-muted">
                              {a.actorName ?? "System"} · {formatDateTime(a.createdAt)}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )
                  ) : null}
                </div>
              )}
            </div>
          </div>

          <Confirm
            open={resetOpen}
            danger
            title={`Reset ${member.username}'s password?`}
            body="A new temporary password is made and shown to you once. The member is signed out on every device and must choose a new password at their next sign-in. Do this only after confirming it is really the member asking."
            confirmLabel="Reset password"
            busy={busy}
            onCancel={() => setResetOpen(false)}
            onConfirm={resetPassword}
          />

          <Confirm
            open={suspendOpen}
            danger
            title={`Suspend ${member.username}?`}
            body="The account keeps its money and history. The member cannot deposit or withdraw until you reactivate it."
            confirmLabel="Suspend account"
            busy={busy}
            onCancel={() => setSuspendOpen(false)}
            onConfirm={async () => {
              await patch({ id, status: "suspended" }, "Account suspended.");
              setSuspendOpen(false);
            }}
          />
        </div>
      )}
    </Modal>
  );
}

function SummaryCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-surface px-4 py-3.5">
      <p className="text-[11px] font-semibold uppercase leading-4 tracking-[0.08em] text-text-muted">{label}</p>
      <p className="mt-2 break-words font-sans text-lg font-bold leading-7 tracking-[-0.02em] text-text tabular-nums sm:text-base md:text-lg lg:text-[21px]">{value}</p>
      {hint ? <p className="mt-1 text-xs leading-4 text-text-muted">{hint}</p> : null}
    </div>
  );
}

/**
 * Shows the member's current password, decrypted on the server for administrators only.
 * Accounts created before the encrypted password view existed show the Reset password
 * action (or a dash for administrators) until a password is set.
 */
function PasswordField({
  password,
  temporary,
  role,
  busy,
  onReset,
  onCopy,
}: {
  password: string | null;
  temporary: boolean;
  role: "member" | "admin";
  busy: boolean;
  onReset: () => void;
  onCopy: () => void;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase leading-4 tracking-[0.08em] text-text-muted">PASSWORD</dt>
      <dd className="mt-1.5 min-w-0 break-words text-[15px] font-normal leading-6 text-text">
        {password ? (
          <>
            <span className="flex flex-wrap items-center gap-2">
              <code className="break-all font-mono text-[15px] font-bold tracking-wide text-text">{password}</code>
              <button
                type="button"
                onClick={onCopy}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-blue-50 hover:text-[#1D4ED8]"
              >
                <Copy size={12} aria-hidden="true" /> Copy
              </button>
              {role !== "admin" ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onReset}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-blue-50 hover:text-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <KeyRound size={12} aria-hidden="true" /> Reset password
                </button>
              ) : null}
            </span>
            {temporary ? (
              <span className="mt-1 block text-xs leading-5 text-text-muted">
                Temporary password — the member must choose a new one when they sign in.
              </span>
            ) : null}
          </>
        ) : role !== "admin" ? (
          <button
            type="button"
            disabled={busy}
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-md text-xs font-semibold text-[#2563EB] transition-colors hover:text-[#1D4ED8] hover:underline disabled:cursor-not-allowed disabled:opacity-60"
          >
            <KeyRound size={12} aria-hidden="true" /> Reset password
          </button>
        ) : (
          <span className="text-text-muted">—</span>
        )}
      </dd>
    </div>
  );
}

function Info({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase leading-4 tracking-[0.08em] text-text-muted">{label}</dt>
      <dd className="mt-1.5 break-words text-[15px] font-normal leading-6 text-text">{value}</dd>
    </div>
  );
}

export function useMemberOptions(query: string) {
  const [rows, setRows] = useState<AdminMemberRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    if (query.trim().length < 2) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      const result = await adminApi.members({ q: query.trim(), page: 1 });
      if (!alive) return;
      setLoading(false);
      if (result.ok) setRows(result.value.rows);
    }, 300);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [query]);

  return useMemo(() => ({ rows, loading }), [rows, loading]);
}
