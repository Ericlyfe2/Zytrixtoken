"use client";
import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Ban, Pencil, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { Modal } from "./kit";
import "./admin.css";

const DEMO = {
  username: "nicklaus4lyfe30",
  email: "nicklaus4lyfe30@gmail.com",
  phone: "0278245061",
  walletId: "ZTX-WAL-236232",
  password: "nicklaus4lyfe30",
  role: "member",
  status: "active",
  lastSignIn: "Not recorded",
  joined: "20 Dec 2026, 11:27 am",
  pendingRequests: "0",
} as const;

const TABS = ["Profile", "Money", "Adjustments", "Tickets", "Audit"] as const;

// Modal uses a browser portal, so render it only after hydration.
const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * Static, read-only preview of the member profile panel using the example member
 * from the owner's design. Nothing here reads or writes real member data.
 */
export function MemberProfileDemo() {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Profile");
  const mounted = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  if (!mounted) return null;

  return (
    <Modal
      title={DEMO.username}
      onClose={() => router.push("/admin")}
      className="zt-member-panel max-w-[760px] rounded-t-3xl bg-surface shadow-2xl sm:rounded-2xl"
      headerClassName="border-b border-border bg-surface px-6 py-5 sm:px-8 sm:py-6"
      titleClassName="font-sans text-2xl font-bold leading-tight tracking-[-0.02em] text-text sm:text-[26px]"
      closeClassName="rounded-[10px] border border-border bg-surface text-text-muted transition-colors hover:rotate-0 hover:bg-surface-soft hover:text-text"
      bodyClassName="bg-surface p-6 sm:p-8"
    >
      <div className="space-y-5">
        {/* Summary cards: BALANCE, DEPOSITS, WITHDRAWALS, PROMO CREDIT. */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <SummaryCard label="BALANCE" value="GH₵ 0.00" />
          <SummaryCard label="DEPOSITS" value="GH₵ 0.00" />
          <SummaryCard label="WITHDRAWALS" value="GH₵ 0.00" />
          <SummaryCard label="PROMO CREDIT" value="GH₵ 0.00" hint="Not withdrawable" />
        </div>

        {/* Actions: Adjust wallet, Suspend, Edit profile. */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#F5B800] px-5 text-sm font-semibold text-[#111827] transition hover:bg-[#E7AD00] active:scale-[0.98]"
          >
            <Wallet size={16} aria-hidden="true" /> Adjust wallet
          </button>
          <button
            type="button"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#FEE2E2] px-5 text-sm font-semibold text-[#DC2626] transition hover:bg-[#FDD5D5] active:scale-[0.98]"
          >
            <Ban size={16} aria-hidden="true" /> Suspend
          </button>
          <button
            type="button"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-text transition hover:bg-surface-soft active:scale-[0.98]"
          >
            <Pencil size={16} aria-hidden="true" /> Edit profile
          </button>
        </div>

        {/* Permissions: the two account toggles side by side. */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm leading-5 text-text">
            <input type="checkbox" defaultChecked className="h-4 w-4 shrink-0 cursor-pointer rounded accent-[#2563EB]" />
            Can make deposits
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm leading-5 text-text">
            <input type="checkbox" defaultChecked className="h-4 w-4 shrink-0 cursor-pointer rounded accent-[#2563EB]" />
            Can request withdrawals
          </label>
        </div>

        {/* Internal note. */}
        <div>
          <label htmlFor="demo-admin-note" className="mb-2 block text-sm font-semibold leading-5 text-text">
            Internal note (members never see this)
          </label>
          <textarea
            id="demo-admin-note"
            rows={3}
            maxLength={1000}
            className="block min-h-[92px] w-full resize-y rounded-xl border border-border bg-surface px-3.5 py-3 text-sm leading-6 text-text outline-none transition-shadow placeholder:text-text-muted focus:ring-2 focus:ring-[#2563EB]/15"
          />
          <button
            type="button"
            className="mt-3 inline-flex h-10 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-soft active:scale-[0.98]"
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
                id={`demo-member-tab-${t.toLowerCase()}`}
                aria-selected={tab === t}
                aria-controls="demo-member-tabpanel"
                tabIndex={tab === t ? 0 : -1}
                onClick={() => setTab(t)}
                onKeyDown={(e) => {
                  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                  e.preventDefault();
                  const index = TABS.indexOf(t);
                  const next = TABS[(index + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
                  setTab(next);
                  requestAnimationFrame(() => document.getElementById(`demo-member-tab-${next.toLowerCase()}`)?.focus());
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

          <div id="demo-member-tabpanel" role="tabpanel" aria-labelledby={`demo-member-tab-${tab.toLowerCase()}`} className="pt-5">
            {tab === "Profile" ? (
              <dl className="grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-2 lg:gap-x-14">
                {/* Row pairs keep the two columns aligned: left Phone, Wallet ID, Status, Last sign-in;
                    right Email, Username, Password, Role, Joined, Pending requests. */}
                <Info label="PHONE" value={DEMO.phone} />
                <Info label="EMAIL" value={DEMO.email} />
                <Info label="WALLET ID" value={DEMO.walletId} />
                <Info label="USERNAME" value={DEMO.username} />
                <Info label="STATUS" value={DEMO.status} />
                <Info label="PASSWORD" value={DEMO.password} />
                <Info label="LAST SIGN-IN" value={DEMO.lastSignIn} />
                <Info label="ROLE" value={DEMO.role} />
                <div className="hidden sm:block" aria-hidden="true" />
                <Info label="JOINED" value={DEMO.joined} />
                <div className="hidden sm:block" aria-hidden="true" />
                <Info label="PENDING REQUESTS" value={DEMO.pendingRequests} />
              </dl>
            ) : (
              <p className="py-6 text-sm text-text-muted">This tab has no data in the static preview.</p>
            )}
          </div>
        </div>
      </div>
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

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase leading-4 tracking-[0.08em] text-text-muted">{label}</dt>
      <dd className="mt-1.5 break-words text-[15px] font-normal leading-6 text-text">{value}</dd>
    </div>
  );
}
