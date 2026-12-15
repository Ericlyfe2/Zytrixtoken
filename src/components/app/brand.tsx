import Link from "next/link";
import { cn } from "@/lib/utils";

const HEX = "polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)";

/** Zytrixtoken emblem: a golden hexagon token with a black Z. */
export function LogoMark({ size = 44, className }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("grid shrink-0 place-items-center bg-gradient-to-br from-primary-accent via-primary to-primary-deep font-display font-extrabold text-on-primary", className)}
      style={{ width: size, height: size, clipPath: HEX, fontSize: size * 0.48 }}
    >
      Z
    </span>
  );
}

export function BrandLogo({ href = "/", subtitle, className }: { href?: string; subtitle?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-3", className)} aria-label="Zytrixtoken home">
      <LogoMark />
      <span className="leading-tight">
        <span className="block font-display text-lg font-bold tracking-tight text-text">
          Zytrix<span className="text-secondary">token</span>
        </span>
        {subtitle ? <span className="block text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-text-muted">{subtitle}</span> : null}
      </span>
    </Link>
  );
}

/** Large glowing emblem for the landing page. */
export function Emblem() {
  return (
    <div className="relative mx-auto grid h-64 w-64 place-items-center sm:h-72 sm:w-72" aria-hidden="true">
      <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(245,184,0,0.35),transparent_68%)] blur-xl" />
      <div className="animate-spin-slow absolute inset-6 rounded-full border-2 border-dashed border-primary/70" />
      <div className="absolute inset-12 rounded-full border border-border bg-surface/60" />
      <LogoMark size={132} className="relative drop-shadow-[0_18px_40px_rgba(245,184,0,0.55)]" />
    </div>
  );
}
