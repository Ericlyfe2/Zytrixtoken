"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { inputClass, withIcon } from "@/components/app/ui";
import { cn } from "@/lib/utils";

/** 4-digit secret code input (digits only) with a show/hide eye button on the right. Place inside a `Field`. */
export function SecretCodeInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <input
        id="pin"
        type={visible ? "text" : "password"}
        inputMode="numeric"
        autoComplete="off"
        maxLength={4}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
        placeholder="••••"
        className={cn(inputClass, withIcon, "pr-12 tracking-[0.5em]")}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide secret code" : "Show secret code"}
        aria-pressed={visible}
        className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-text-muted transition hover:text-text"
      >
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </>
  );
}
