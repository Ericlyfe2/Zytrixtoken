import Link from "next/link";
import { ArrowRight, ArrowUpRight, FileCheck2, History, LifeBuoy, Lock, ReceiptText, ShieldCheck, UploadCloud, Wallet } from "lucide-react";
import { BrandLogo, LogoMark } from "@/components/app/brand";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import type { SiteContent } from "@/lib/admin/types";

const links = [
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

const chips = [
  { icon: ShieldCheck, label: "Secret code on every money request" },
  { icon: History, label: "Clear request history" },
  { icon: LifeBuoy, label: "Support in one place" },
];

const steps = [
  { icon: Wallet, title: "Choose a package", text: "Pick a deposit amount. The wallet credit you will receive is shown before you pay." },
  { icon: UploadCloud, title: "Submit your proof", text: "Enter the token number from your payment and attach a screenshot." },
  { icon: FileCheck2, title: "Wait for verification", text: "An administrator checks the payment. Credit is added only after approval." },
  { icon: ReceiptText, title: "Track everything", text: "Every deposit and withdrawal stays in your activity list with its status." },
];

const goldButton =
  "inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-4 text-base font-bold text-on-primary transition hover:-translate-y-0.5 hover:bg-primary-accent";

export function LandingPage({ content }: { content: SiteContent }) {
  return (
    <div className="min-h-screen bg-background">
      {content.announcement ? (
        <p role="status" className="bg-primary px-4 py-2 text-center text-xs font-semibold text-on-primary">
          {content.announcement}
        </p>
      ) : null}

      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[4.5rem] w-full max-w-6xl items-center justify-between gap-3 px-4">
          <BrandLogo />
          <nav aria-label="Main" className="hidden items-center gap-8 text-sm font-medium text-text-muted md:flex">
            {links.map(({ href, label }) => (
              <Link key={href} href={href} className="transition hover:text-secondary">{label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/auth/register" className="shrink-0 whitespace-nowrap rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-on-primary transition hover:bg-primary-accent">
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden border-b border-border bg-background">
          <div aria-hidden="true" className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_75%_30%,black,transparent_70%)]" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 h-[34rem] w-[34rem] rounded-full bg-primary/15 blur-[120px]" />

          <div className="relative mx-auto grid w-full max-w-6xl gap-14 px-4 pb-20 pt-14 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:pb-28 lg:pt-24">
            <div className="zt-enter">
              <p className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 ring-1 ring-inset ring-primary/50 text-[0.68rem] font-bold uppercase tracking-[0.2em] text-secondary">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
                {content.heroSubheading || "Premium wallet workspace"}
              </p>
              <h1 className="mt-7 font-display text-[2.9rem] font-extrabold leading-[1.02] tracking-tight text-text sm:text-7xl">
                {content.heroHeadline || (
                  <>
                    Your money activity. <span className="block text-secondary">Beautifully organized.</span>
                  </>
                )}
              </h1>
              <p className="mt-7 max-w-lg text-lg leading-8 text-text-muted">
                {content.heroDescription ||
                  "Zytrixtoken brings wallet requests, transaction updates and direct support into one clear, responsive experience designed for every screen."}
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link href="/auth/register" className={goldButton}>
                  Create an account <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link href="/auth/login" className="inline-flex items-center justify-center gap-2 rounded-full px-7 py-4 text-base font-semibold text-text ring-1 ring-inset ring-text/20 transition hover:ring-primary">
                  <Lock size={17} aria-hidden="true" /> Member sign in
                </Link>
              </div>
            </div>

            {/* Decorative wallet cards. They show the brand only: no balances or other figures. */}
            <div aria-hidden="true" className="relative mx-auto h-64 w-full max-w-[21rem] sm:h-72 sm:max-w-sm">
              <div className="absolute inset-x-6 top-2 h-52 rotate-[8deg] rounded-3xl bg-[#151515] ring-1 ring-white/10 sm:h-56" />
              <div className="animate-float absolute inset-x-0 top-8">
                <div className="flex h-52 -rotate-[5deg] flex-col justify-between rounded-3xl bg-gradient-to-br from-primary-accent via-primary to-[#b98200] p-6 text-on-primary shadow-[0_40px_80px_-20px_rgba(245,184,0,0.45)] sm:h-56">
                  <div className="flex items-start justify-between">
                    <span className="font-display text-lg font-extrabold tracking-tight">Zytrixtoken</span>
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#111111]">
                      <LogoMark size={32} />
                    </span>
                  </div>
                  <span className="h-9 w-12 rounded-lg bg-white/30 ring-2 ring-inset ring-on-primary/50" />
                  <div className="flex items-end justify-between gap-3">
                    <span className="text-[0.65rem] font-bold uppercase tracking-[0.22em]">Member wallet</span>
                    <ShieldCheck size={26} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="What to expect" className="bg-primary text-on-primary">
          <ul className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-6 text-sm font-bold sm:grid-cols-3">
            {chips.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-3 sm:justify-center">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#111111] text-[#f5b800]">
                  <Icon size={17} aria-hidden="true" />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-20 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-secondary">How it works</p>
            <h2 className="mt-4 font-display text-4xl font-extrabold leading-tight tracking-tight text-text">From payment to wallet credit in four steps</h2>
          </div>
          <ol className="border-t border-border">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="group flex gap-5 border-b border-border py-8 sm:gap-8">
                <span className="w-14 shrink-0 font-display text-4xl font-extrabold text-secondary sm:w-20 sm:text-5xl">{String(i + 1).padStart(2, "0")}</span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-xl font-bold text-text">{title}</h3>
                  <p className="mt-2 max-w-md text-sm leading-6 text-text-muted">{text}</p>
                </div>
                <Icon size={22} aria-hidden="true" className="hidden shrink-0 text-text-muted transition group-hover:text-secondary sm:block" />
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 pb-20">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-text">Inside your wallet</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-6">
            <article className="rounded-3xl bg-primary-fixed p-8 md:col-span-4">
              <UploadCloud size={28} aria-hidden="true" className="text-secondary" />
              <h3 className="mt-10 font-display text-2xl font-bold text-text">Deposits you can follow</h3>
              <p className="mt-2 max-w-md text-sm leading-6 text-text-muted">Each request stays marked pending until an administrator has checked your payment, then shows as approved or rejected.</p>
            </article>
            <article className="zt-ink rounded-3xl border border-border bg-background p-8 md:col-span-2">
              <ArrowUpRight size={28} aria-hidden="true" className="text-secondary" />
              <h3 className="mt-10 font-display text-2xl font-bold text-text">Withdrawals</h3>
              <p className="mt-2 text-sm leading-6 text-text-muted">The amount is held while an administrator reviews it. If it is rejected, it returns to your wallet.</p>
            </article>
            <article className="rounded-3xl border border-border bg-surface p-8 md:col-span-3">
              <Wallet size={28} aria-hidden="true" className="text-secondary" />
              <h3 className="mt-6 font-display text-xl font-bold text-text">Two balances, kept apart</h3>
              <p className="mt-2 text-sm leading-6 text-text-muted">Promo credit is shown separately from your available balance and cannot be withdrawn.</p>
            </article>
            <article className="rounded-3xl border border-border bg-surface p-8 md:col-span-3">
              <LifeBuoy size={28} aria-hidden="true" className="text-secondary" />
              <h3 className="mt-6 font-display text-xl font-bold text-text">Help when you need it</h3>
              <p className="mt-2 text-sm leading-6 text-text-muted">Send a message to support from inside your account and keep the reply with your history.</p>
            </article>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 pb-20">
          <div className="flex flex-col items-start gap-8 rounded-[2rem] bg-gradient-to-br from-primary-accent via-primary to-primary-secondary p-8 text-on-primary sm:p-12 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="max-w-md font-display text-4xl font-extrabold leading-tight tracking-tight">Ready to open your wallet?</h2>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link href="/auth/register" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#111111] px-7 py-4 text-base font-bold text-white transition hover:-translate-y-0.5">
                Create an account <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link href="/auth/login" className="inline-flex items-center justify-center rounded-full px-7 py-4 text-base font-bold ring-2 ring-inset ring-[#111111] transition hover:bg-[#111111]/10">
                Member sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface-muted">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-12 text-sm text-text-muted">
          <BrandLogo />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 font-medium">
            {links.map(({ href, label }) => (
              <Link key={href} href={href} className="hover:text-secondary">{label}</Link>
            ))}
            <Link href="/auth/login" className="hover:text-secondary">Member sign in</Link>
            {content.supportEmail ? (
              <a href={`mailto:${content.supportEmail}`} className="hover:text-secondary">{content.supportEmail}</a>
            ) : null}
          </nav>
          <p className="max-w-2xl text-xs leading-5">
            {content.footerText || "Demo build: accounts, requests and balances are stored on our servers, but the site does not collect or move real money yet."}
          </p>
          <p className="border-t border-border pt-6 text-xs">© {new Date().getFullYear()} Zytrixtoken</p>
        </div>
      </footer>
    </div>
  );
}
