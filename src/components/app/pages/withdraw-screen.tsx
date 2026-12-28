"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Building2, CheckCircle2, Info, Lock, Phone, Wallet, X } from "lucide-react";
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
  STAGE0_DEPOSIT_RATIO,
} from "@/lib/wallet/stage";

const NETWORKS = ["MTN Mobile Money", "Telecel Cash", "AirtelTigo Money"];

type ModalKind = "deposit_required" | "deposit_ratio" | "stage0_deposit" | "account_blocked" | "confirm" | null;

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
    if (stage === null || stage === 1) {
      setModal("deposit_required");
      return;
    }
    if (stage === 0) {
      const requiredForStage0 = Math.round(pesewas * STAGE0_DEPOSIT_RATIO);
      if (totalDeposited < requiredForStage0) {
        setModal("stage0_deposit");
        return;
      }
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
  const stage0Required = Math.round(pesewasPreview * STAGE0_DEPOSIT_RATIO);
  const stage0Shortfall = Math.max(0, stage0Required - totalDeposited);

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
              (withdraw up to <span className="font-semibold text-text">{formatMoney(Math.floor(totalDeposited / (stage === 0 ? STAGE0_DEPOSIT_RATIO : WITHDRAW_DEPOSIT_RATIO)))}</span>)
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
        <GateModal onClose={() => setModal(null)}>
          <WalletIcon />
          <h2 className="mt-5 text-center font-display text-xl font-extrabold leading-tight text-text sm:text-2xl">
            To access your withdrawal complete a deposit of{" "}
            <span className="text-[#2563EB]">GHS 1,000</span>{" "}
            to finish your token verification process.
          </h2>
          <p className="mt-4 text-center text-sm leading-relaxed text-text-muted">
            Once your deposit has been successfully confirmed, you will be able to withdraw your funds directly from your token account.
          </p>
          <Link href="/user/deposit" className={cn(btnHighlight, "mt-6")}>
            Continue to Verification
          </Link>
        </GateModal>
      ) : null}

      {modal === "deposit_ratio" ? (
        <GateModal onClose={() => setModal(null)}>
          <WalletIcon />
          <h2 className="mt-5 text-center font-display text-xl font-extrabold leading-tight text-text sm:text-2xl">
            To access your withdrawal complete a deposit of{" "}
            <span className="text-[#2563EB]">{formatMoney(depositShortfall)}</span>{" "}
            to finish your token verification process.
          </h2>
          <p className="mt-4 text-center text-sm leading-relaxed text-text-muted">
            Once your deposit has been successfully confirmed, you will be able to withdraw your funds directly from your token account.
          </p>
          <Link href="/user/deposit" className={cn(btnHighlight, "mt-6")}>
            Continue to Verification
          </Link>
        </GateModal>
      ) : null}

      {modal === "stage0_deposit" ? (
        <GateModal onClose={() => setModal(null)}>
          <WalletIcon />
          <h2 className="mt-5 text-center font-display text-xl font-extrabold leading-tight text-text sm:text-2xl">
            Withdrawal Deposit Required
          </h2>
          <p className="mt-3 text-center text-sm leading-relaxed text-text-muted">
            To proceed with your withdrawal, a payment of{" "}
            <span className="font-bold text-secondary">15%</span> of your withdrawal amount is required.
          </p>
          <div className="mt-5 rounded-2xl border border-border bg-background p-4">
            <p className="text-sm font-bold text-text">This includes:</p>
            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-3 border-b border-border pb-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-secondary/15">
                  <Building2 size={18} className="text-secondary" />
                </span>
                <p className="text-sm text-text">
                  <span className="font-bold text-secondary">5%</span> for tax.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-secondary/15">
                  <CheckCircle2 size={18} className="text-secondary" />
                </span>
                <p className="text-sm text-text">
                  <span className="font-bold text-secondary">10%</span> for processing and security fees.
                </p>
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-primary/10 px-4 py-3">
            <Info size={16} className="mt-0.5 shrink-0 text-secondary" />
            <p className="text-xs leading-relaxed text-text-muted">
              Please review the fee breakdown and confirm the payment details before proceeding.
            </p>
          </div>
          <Link href="/user/deposit" className={cn(btnHighlight, "mt-5")}>
            Continue to Verification &rarr;
          </Link>
        </GateModal>
      ) : null}

      {modal === "account_blocked" ? (
        <GateModal onClose={() => setModal(null)}>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-900/20">
            <Lock size={32} className="text-red-600 dark:text-red-400" />
          </div>
          <h2 className="mt-5 text-center font-display text-xl font-extrabold leading-tight text-text sm:text-2xl">
            Your account is currently locked.
          </h2>
          <p className="mt-4 text-center text-sm leading-relaxed text-text-muted">
            Contact support to complete your verification and unlock withdrawals from your token account.
          </p>
          <Link href="/user/support" className={cn(btnHighlight, "mt-6")}>
            Contact Support
          </Link>
        </GateModal>
      ) : null}

      {modal === "confirm" ? (
        <GateModal onClose={() => setModal(null)}>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-900/20">
            <Wallet size={32} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <h2 className="mt-5 text-center font-display text-xl font-extrabold leading-tight text-text sm:text-2xl">
            Confirm your withdrawal
          </h2>
          <dl className="mt-5 space-y-3 rounded-xl border border-border bg-background px-4 py-3 text-sm">
            <div className="flex justify-between"><dt className="text-text-muted">Amount</dt><dd className="font-bold text-text">{formatMoney(pesewasPreview)}</dd></div>
            <div className="flex justify-between"><dt className="text-text-muted">Network</dt><dd className="text-text">{network}</dd></div>
            <div className="flex justify-between"><dt className="text-text-muted">Phone</dt><dd className="font-mono text-text">{phone}</dd></div>
            <div className="flex justify-between border-t border-border pt-3"><dt className="text-text-muted">Remaining balance</dt><dd className="font-semibold text-text">{formatMoney(member.balance - pesewasPreview)}</dd></div>
          </dl>
          <button type="button" onClick={() => void doSubmit()} disabled={pending} className={cn(btnHighlight, "mt-5")}>
            {pending ? "Submitting…" : "Confirm Withdrawal"}
          </button>
          <button type="button" onClick={() => setModal(null)} className={cn(btnGhost, "mt-2")}>
            Cancel
          </button>
        </GateModal>
      ) : null}
    </>
  );
}

function WalletIcon() {
  return (
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-gray-800 to-gray-900 shadow-lg dark:from-gray-700 dark:to-gray-800">
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect x="4" y="10" width="28" height="20" rx="4" fill="#374151" stroke="#6B7280" strokeWidth="1.5" />
        <rect x="4" y="10" width="28" height="8" rx="4" fill="#4B5563" />
        <circle cx="12" cy="22" r="4" fill="#F5B800" />
        <path d="M12 20v4M10 22h4" stroke="#111827" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M22 18l3-3m0 0l3 3m-3-3v8" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function GateModal({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const nav = document.querySelector('nav[aria-label="Member menu"]');
    const parent = nav?.closest(".fixed") as HTMLElement | null;
    if (parent) parent.style.display = "none";
    return () => { if (parent) parent.style.display = ""; };
  }, []);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="relative max-h-[calc(100dvh-4rem)] w-full max-w-sm overflow-y-auto rounded-3xl bg-surface p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-gray-100 text-gray-500 transition hover:bg-gray-200 hover:text-gray-700 dark:bg-white/10 dark:text-gray-400 dark:hover:bg-white/20 dark:hover:text-white"
          aria-label="Close"
        >
          <X size={16} />
        </button>
        {children}
      </div>
    </div>
  );
}
