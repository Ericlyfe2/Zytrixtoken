"use client";
import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Lock, Phone, ShieldAlert, Wallet } from "lucide-react";
import { btnGhost, btnHighlight, Eyebrow, Field, FormMessage, HeroCard, inputClass, Panel, withIcon } from "@/components/app/ui";
import { useUser } from "@/components/app/user-shell";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api/client";
import { formatMoney } from "@/lib/wallet/format";
import type { WalletRequest } from "@/lib/wallet/types";
import { parseCedis } from "@/lib/wallet/validate";
import {
  normalizeStage,
  stageMinWithdraw,
  stageLabel,
  MAX_WITHDRAW,
  WITHDRAW_DEPOSIT_RATIO,
} from "@/lib/wallet/stage";

const NETWORKS = ["MTN Mobile Money", "Telecel Cash", "AirtelTigo Money"];

type ModalKind = "deposit_required" | "deposit_ratio" | "account_blocked" | "confirm" | null;

export function WithdrawScreen() {
  const { member, refresh } = useUser();
  const [amount, setAmount] = useState("");
  const [network, setNetwork] = useState(NETWORKS[0]);
  const [phone, setPhone] = useState(member.phone);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<WalletRequest | null>(null);
  const [modal, setModal] = useState<ModalKind>(null);

  const stage = normalizeStage(member.stage);
  const blocked = member.blocked;
  const totalDeposited = member.totalDeposited;
  const minWithdraw = stageMinWithdraw(stage, member.phone);

  function trySubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const pesewas = parseCedis(amount);
    if (!pesewas) {
      setError("Enter an amount in cedis, like 150 or 150.50.");
      return;
    }

    // Client-side gates (server is authoritative; these give better UX)
    if (blocked && stage !== 3) {
      setModal("account_blocked");
      return;
    }
    if (stage === null || stage === 0 || stage === 1) {
      setModal("deposit_required");
      return;
    }
    const requiredDeposit = Math.round(pesewas * WITHDRAW_DEPOSIT_RATIO);
    if (totalDeposited < requiredDeposit) {
      setModal("deposit_ratio");
      return;
    }
    if (blocked) {
      setModal("account_blocked");
      return;
    }
    if (pesewas < minWithdraw) {
      setError(`The minimum withdrawal at ${stageLabel(stage)} is ${formatMoney(minWithdraw)}.`);
      return;
    }
    if (pesewas > MAX_WITHDRAW) {
      setError(`The maximum withdrawal per request is ${formatMoney(MAX_WITHDRAW)}.`);
      return;
    }
    if (pesewas > member.balance) {
      setError("That is more than your available balance.");
      return;
    }

    setModal("confirm");
  }

  async function doSubmit() {
    setModal(null);
    setError(null);
    const pesewas = parseCedis(amount);
    if (!pesewas) return;

    setPending(true);
    const result = await api.submitWithdrawal({ amount: pesewas, phone, network });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDone(result.value);
    setAmount("");
    await refresh();
  }

  if (done) {
    return (
      <>
        <HeroCard eyebrow="Withdraw workspace" title="Request received.">
          The amount is held while an administrator reviews it. If it is rejected, it returns to your wallet.
        </HeroCard>
        <Panel>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-400" size={24} aria-hidden="true" />
            <div>
              <p className="font-bold text-text">Withdrawal of {formatMoney(done.amount)} requested</p>
              <p className="mt-1 text-sm text-text-muted">
                Reference <span className="font-mono font-semibold text-text">{done.ref}</span>. Payout to {done.phone}. Status: pending.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Link href="/user/activity" className={btnHighlight}>
              View activity
            </Link>
            <button type="button" onClick={() => setDone(null)} className={btnGhost}>
              Make another request
            </button>
          </div>
        </Panel>
      </>
    );
  }

  const pesewasPreview = parseCedis(amount) ?? 0;
  const requiredDepositPreview = Math.round(pesewasPreview * WITHDRAW_DEPOSIT_RATIO);
  const depositShortfall = Math.max(0, requiredDepositPreview - totalDeposited);

  return (
    <>
      <HeroCard eyebrow="Withdraw workspace" title="Request a withdrawal.">
        Ask to withdraw from your available balance. An administrator reviews every request.
      </HeroCard>

      <Panel>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background p-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-text-muted">Available balance</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-text">{formatMoney(member.balance)}</p>
          </div>
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/15 text-secondary">
            <Wallet size={20} aria-hidden="true" />
          </span>
        </div>

        {/* Stage and deposit info */}
        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2 text-xs text-text-muted">
            <span className="font-semibold text-text">{stageLabel(stage)}</span>
            {blocked ? (
              <span className="flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:bg-red-900/30 dark:text-red-400">
                <Lock size={10} /> Locked
              </span>
            ) : null}
            <span className="ml-auto">Min: {formatMoney(minWithdraw)}</span>
          </div>
          <div className="rounded-xl border border-border bg-background px-4 py-2 text-xs text-text-muted">
            Approved deposits: <span className="font-semibold text-text">{formatMoney(totalDeposited)}</span>
            <span className="ml-2">
              (withdraw up to <span className="font-semibold text-text">{formatMoney(Math.floor(totalDeposited / WITHDRAW_DEPOSIT_RATIO))}</span>)
            </span>
          </div>
        </div>

        {member.promoBalance > 0 ? (
          <p className="mt-2 rounded-xl border border-border bg-background px-4 py-2 text-xs text-text-muted">
            You also have <span className="font-semibold text-text">{formatMoney(member.promoBalance)}</span> promo
            credit. It is held separately and cannot be withdrawn.
          </p>
        ) : null}

        <Eyebrow className="mt-6">New request</Eyebrow>
        <form onSubmit={trySubmit} noValidate className="mt-4 space-y-5">
          <Field label="Amount (GH₵)" htmlFor="amount" hint={member.balance === 0 ? "Your balance is GH₵ 0.00, so there is nothing to withdraw yet." : undefined}>
            <div className="flex gap-2">
              <input id="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" className={inputClass} />
              <button
                type="button"
                onClick={() => setAmount((member.balance / 100).toFixed(2))}
                disabled={member.balance === 0}
                className="shrink-0 rounded-xl border border-border px-4 text-sm font-bold text-secondary transition hover:border-primary/50 disabled:opacity-50"
              >
                Use all
              </button>
            </div>
          </Field>

          <Field label="Payout network" htmlFor="network">
            <select id="network" value={network} onChange={(e) => setNetwork(e.target.value)} className={inputClass}>
              {NETWORKS.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </Field>

          <Field label="Payout phone number" icon={Phone} htmlFor="phone">
            <input id="phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={cn(inputClass, withIcon)} />
          </Field>

          {error ? <FormMessage tone="error">{error}</FormMessage> : null}

          <button type="submit" disabled={pending} className={btnHighlight}>
            {pending ? "Submitting…" : "Request withdrawal"}
          </button>
        </form>
      </Panel>

      {/* --- Modals --- */}

      {modal === "deposit_required" ? (
        <GateModal onClose={() => setModal(null)} icon={<ShieldAlert size={28} className="text-amber-600" />} title="Deposit requirement">
          <p className="text-sm text-text-muted">
            You need to deposit at least <strong className="text-text">GH₵ 1,000</strong> and have your account verified
            by an administrator before you can withdraw.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Link href="/user/deposit" className={btnHighlight}>Go to deposit</Link>
            <button type="button" onClick={() => setModal(null)} className={btnGhost}>Close</button>
          </div>
        </GateModal>
      ) : null}

      {modal === "deposit_ratio" ? (
        <GateModal onClose={() => setModal(null)} icon={<AlertTriangle size={28} className="text-amber-600" />} title="Additional deposit required">
          <p className="text-sm text-text-muted">
            To withdraw <strong className="text-text">{formatMoney(pesewasPreview)}</strong>, you need{" "}
            <strong className="text-text">{formatMoney(requiredDepositPreview)}</strong> in approved deposits (10% of the withdrawal).
          </p>
          <p className="mt-2 text-sm text-text-muted">
            You have <strong className="text-text">{formatMoney(totalDeposited)}</strong> in approved deposits.
            {depositShortfall > 0 ? (
              <> Deposit <strong className="text-text">{formatMoney(depositShortfall)}</strong> more.</>
            ) : null}
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Link href="/user/deposit" className={btnHighlight}>Go to deposit</Link>
            <button type="button" onClick={() => setModal(null)} className={btnGhost}>Close</button>
          </div>
        </GateModal>
      ) : null}

      {modal === "account_blocked" ? (
        <GateModal onClose={() => setModal(null)} icon={<Lock size={28} className="text-red-600" />} title="Account locked">
          <p className="text-sm text-text-muted">
            Your account is currently locked. Contact support to complete your verification and unlock withdrawals.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Link href="/user/support" className={btnHighlight}>Contact support</Link>
            <button type="button" onClick={() => setModal(null)} className={btnGhost}>Close</button>
          </div>
        </GateModal>
      ) : null}

      {modal === "confirm" ? (
        <GateModal onClose={() => setModal(null)} icon={<Wallet size={28} className="text-emerald-600" />} title="Confirm withdrawal">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-text-muted">Amount</dt><dd className="font-bold text-text">{formatMoney(pesewasPreview)}</dd></div>
            <div className="flex justify-between"><dt className="text-text-muted">Network</dt><dd className="text-text">{network}</dd></div>
            <div className="flex justify-between"><dt className="text-text-muted">Phone</dt><dd className="font-mono text-text">{phone}</dd></div>
            <div className="flex justify-between"><dt className="text-text-muted">Remaining balance</dt><dd className="text-text">{formatMoney(member.balance - pesewasPreview)}</dd></div>
          </dl>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => void doSubmit()} disabled={pending} className={btnHighlight}>
              {pending ? "Submitting…" : "Confirm withdrawal"}
            </button>
            <button type="button" onClick={() => setModal(null)} className={btnGhost}>Cancel</button>
          </div>
        </GateModal>
      ) : null}
    </>
  );
}

function GateModal({ onClose, icon, title, children }: { onClose: () => void; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          {icon}
          <h2 className="font-display text-lg font-bold text-text">{title}</h2>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
