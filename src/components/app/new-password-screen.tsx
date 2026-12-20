"use client";
import { useState } from "react";
import { Eye, EyeOff, KeyRound, Lock, LogOut } from "lucide-react";
import { LogoMark } from "@/components/app/brand";
import { btnGhost, btnPrimary, Field, FormMessage, inputClass, Panel, withIcon } from "@/components/app/ui";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { validatePassword } from "@/lib/wallet/validate";

function Secret({ id, label, autoComplete, icon }: { id: string; label: string; autoComplete: string; icon: typeof Lock }) {
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label} icon={icon} htmlFor={id}>
      <input id={id} name={id} type={visible ? "text" : "password"} autoComplete={autoComplete} required className={cn(inputClass, withIcon, "pr-12")} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-text-muted transition hover:text-text"
      >
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </Field>
  );
}

/**
 * Shown instead of the member screens after an administrator reset the password:
 * the member types the temporary password once and chooses their own.
 */
export function NewPasswordScreen({ username, onDone, onSignOut }: { username: string; onDone: () => Promise<void>; onSignOut: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const current = String(form.get("current") ?? "");
    const next = String(form.get("next") ?? "");
    setError(null);
    if (!current) return setError("Enter the temporary password you were given.");
    const problem = validatePassword(next);
    if (problem) return setError(problem);
    if (next !== String(form.get("confirm") ?? "")) return setError("The two new passwords do not match.");
    if (next === current) return setError("Choose a password different from the temporary one.");
    if (next.toLowerCase().includes(username.toLowerCase())) return setError("Do not use your username in your password.");

    setPending(true);
    const result = await api.changePassword(current, next);
    setPending(false);
    if (!result.ok) return setError(result.error);
    await onDone();
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-8">
      <Panel className="w-full max-w-md">
        <div className="flex items-center gap-3">
          <LogoMark size={40} />
          <div>
            <h1 className="font-display text-2xl font-extrabold text-text">Choose a new password</h1>
            <p className="text-sm text-text-muted">Hello {username}. Your password was reset by support.</p>
          </div>
        </div>
        <p className="mt-4 text-sm leading-6 text-text-muted">
          Type the temporary password you were given, then choose your own. Use at least 8 characters, and do not reuse your username.
        </p>
        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
          <Secret id="current" label="Temporary password" autoComplete="current-password" icon={KeyRound} />
          <Secret id="next" label="New password" autoComplete="new-password" icon={Lock} />
          <Secret id="confirm" label="Confirm new password" autoComplete="new-password" icon={Lock} />
          {error ? <FormMessage tone="error">{error}</FormMessage> : null}
          <button type="submit" disabled={pending} className={btnPrimary}>
            {pending ? "Saving…" : "Save new password"}
          </button>
          <button type="button" onClick={onSignOut} className={btnGhost}>
            <LogOut size={18} aria-hidden="true" /> Sign out
          </button>
        </form>
      </Panel>
    </div>
  );
}
