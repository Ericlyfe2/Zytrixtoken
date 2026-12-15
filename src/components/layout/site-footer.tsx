import Link from "next/link";
import { BrandLogo } from "@/components/app/brand";
import { readSiteContent } from "@/lib/server/content";
import { siteConfig } from "@/lib/site";

export async function SiteFooter() {
  const content = await readSiteContent();
  const supportEmail = content.supportEmail || siteConfig.email;
  return (
    <footer className="border-t border-border bg-surface-muted">
      <div className="container-shell grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <BrandLogo />
          <p className="mt-4 max-w-sm text-sm leading-6 text-text-muted">A mobile-first token wallet with clear request history and built-in support.</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-text">Wallet</h3>
          <ul className="mt-4 space-y-3 text-sm text-text-muted">
            <li><Link href="/user/home" className="hover:text-secondary">My wallet</Link></li>
            <li><Link href="/user/deposit" className="hover:text-secondary">Deposit</Link></li>
            <li><Link href="/user/withdraw" className="hover:text-secondary">Withdraw</Link></li>
            <li><Link href="/user/activity" className="hover:text-secondary">Activity</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-text">Account</h3>
          <ul className="mt-4 space-y-3 text-sm text-text-muted">
            <li><Link href="/auth/login" className="hover:text-secondary">Sign in</Link></li>
            <li><Link href="/auth/register" className="hover:text-secondary">Create account</Link></li>
            <li><Link href="/faq" className="hover:text-secondary">FAQ</Link></li>
            <li><Link href="/contact" className="hover:text-secondary">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-text">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-text-muted">
            <li><a href={`mailto:${supportEmail}`} className="hover:text-secondary">{supportEmail}</a></li>
            <li>Demo project</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="container-shell flex flex-col gap-2 py-5 text-sm text-text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Zytrixtoken. All rights reserved.</p>
          <p>{content.footerText || "Demo build: no real money is collected or moved on this site yet."}</p>
        </div>
      </div>
    </footer>
  );
}
