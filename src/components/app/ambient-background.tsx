"use client";
import { useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";
import { Meteors } from "@/components/ui/meteors";
import { Particles } from "@/components/ui/particles";
import { useTheme } from "@/components/layout/theme-provider";
import { cn } from "@/lib/utils";
import "./ambient.css";

export type BackgroundMotion = "on" | "off" | "reduced";

/** One saved choice for the whole app. The name dates from when only the admin console had the background. */
const KEY = "zt-admin-motion";
const QUERY = "(prefers-reduced-motion: reduce)";
/** Holds the choice for this visit when the browser blocks storage. */
let choice: "on" | "off" | null = null;

function subscribe(notify: () => void) {
  const media = window.matchMedia(QUERY);
  const fromOtherTab = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    choice = null;
    notify();
  };
  media.addEventListener("change", notify);
  window.addEventListener("storage", fromOtherTab);
  window.addEventListener(KEY, notify);
  return () => {
    media.removeEventListener("change", notify);
    window.removeEventListener("storage", fromOtherTab);
    window.removeEventListener(KEY, notify);
  };
}

function read(): BackgroundMotion {
  if (window.matchMedia(QUERY).matches) return "reduced";
  if (choice) return choice;
  try {
    return localStorage.getItem(KEY) === "off" ? "off" : "on";
  } catch {
    return "on";
  }
}

/** Whether the moving background runs. A "reduce motion" setting on the device always wins. */
export function useBackgroundMotion() {
  const state = useSyncExternalStore(subscribe, read, (): BackgroundMotion => "off");
  function toggle() {
    choice = state === "on" ? "off" : "on";
    try {
      localStorage.setItem(KEY, choice);
    } catch {}
    window.dispatchEvent(new Event(KEY));
  }
  return { state, toggle };
}

export function MotionToggle({ motion, onToggle, className }: { motion: BackgroundMotion; onToggle: () => void; className?: string }) {
  const label = motion === "on" ? "Pause background animations" : "Play background animations";
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={motion === "reduced"}
      aria-label={label}
      title={motion === "reduced" ? "Off because your device asks for reduced motion" : label}
      className={cn("grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface text-text-muted hover:text-text disabled:opacity-50", className)}
    >
      {motion === "on" ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
    </button>
  );
}

/** Everything that moves behind the member screens and the admin console. Decorative only. */
export function AmbientBackground({ motion }: { motion: BackgroundMotion }) {
  const { theme } = useTheme();
  return (
    <div aria-hidden="true" className="zt-bg" data-motion={motion}>
      <div className="vt-aurora" />
      <div className="zt-sweep" />
      <div className="zt-grid" />
      <Particles className="zt-canvas" color={theme === "dark" ? "#ffc61a" : "#b07d00"} still={motion !== "on"} />
      {motion === "reduced" ? null : <Meteors />}
    </div>
  );
}
