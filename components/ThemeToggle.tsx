"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const THEME_KEY = "rtu-obs-theme";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("rtu-theme-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("rtu-theme-change", callback);
  };
}

function getSnapshot(): boolean {
  return document.documentElement.classList.contains("dark");
}

function getServerSnapshot(): boolean {
  return false;
}

export function ThemeToggle({
  variant = "topbar",
}: {
  variant?: "topbar" | "floating";
}) {
  const isDark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function toggleTheme() {
    const nextDark = !isDark;
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem(THEME_KEY, nextDark ? "dark" : "light");
    } catch {
      // ignore storage failure
    }
    window.dispatchEvent(new Event("rtu-theme-change"));
  }

  const label = isDark ? "Gündüz Moduna Geç" : "Gece Moduna Geç";

  if (variant === "floating") {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        title={label}
        aria-label={label}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] shadow-sm transition hover:border-[#0B1F3A] dark:border-[#1E3250] dark:bg-[#0F1D33] dark:text-slate-100 dark:hover:border-slate-500"
      >
        {isDark ? (
          <>
            <Sun className="h-4 w-4 text-amber-400" />
            <span>Gündüz Modu</span>
          </>
        ) : (
          <>
            <Moon className="h-4 w-4 text-[#0B1F3A]" />
            <span>Gece Modu</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15 hover:text-white"
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-300" />
      ) : (
        <Moon className="h-4 w-4 text-slate-200" />
      )}
    </button>
  );
}
