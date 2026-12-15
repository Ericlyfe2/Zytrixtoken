"use client";
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

type Theme = "light" | "dark";
/** Pass the click event so the new theme can spread out from the pressed button. */
type Toggle = (event?: { currentTarget: Element }) => void;
type Ctx = { theme: Theme; toggle: Toggle; mounted: boolean };
const ThemeContext = createContext<Ctx>({ theme: "light", toggle: () => {}, mounted: false });

const KEY = "zt-theme";

// Zytrixtoken is white first: light is the default until a visitor picks the dark (black and gold) theme.
function getTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light"; // Storage is blocked.
  }
}

function subscribe() { return () => {}; }

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const [theme, setTheme] = useState<Theme>(getTheme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  // A change made in another tab applies here too.
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === KEY) setTheme(getTheme());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const toggle: Toggle = (event) => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    const box = event?.currentTarget.getBoundingClientRect();
    const apply = () => {
      root.classList.toggle("dark", next === "dark");
      flushSync(() => setTheme(next));
      try {
        localStorage.setItem(KEY, next);
      } catch {
        /* Storage is blocked: the choice lasts for this visit. */
      }
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply();
      return;
    }
    if (!document.startViewTransition) {
      // Older browsers: fade the colours instead.
      root.classList.add("theme-fade");
      apply();
      window.setTimeout(() => root.classList.remove("theme-fade"), 450);
      return;
    }
    if (box) {
      root.style.setProperty("--theme-x", `${box.left + box.width / 2}px`);
      root.style.setProperty("--theme-y", `${box.top + box.height / 2}px`);
    }
    root.classList.add("theme-switching");
    document.startViewTransition(apply).finished.finally(() => root.classList.remove("theme-switching"));
  };

  return <ThemeContext.Provider value={{ theme, toggle, mounted }}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
