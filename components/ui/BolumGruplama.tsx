"use client";

import { useState, type ReactNode } from "react";
import { Building2, ChevronDown, ChevronRight, Layers } from "lucide-react";

export type BolumTabKey = "grouped" | string;

const BOLUM_PRIORITY: Record<string, number> = {
  "Adli Bilişim Mühendisliği": 1,
  Matematik: 2,
  "Yazılım Mühendisliği": 3,
  "Ortak Dersler / Yönetim": 99,
};

function sortBolumNames(a: string, b: string): number {
  const pa = BOLUM_PRIORITY[a] ?? 50;
  const pb = BOLUM_PRIORITY[b] ?? 50;
  if (pa !== pb) return pa - pb;
  return a.localeCompare(b, "tr");
}

export type BolumGroup<T> = {
  bolumadi: string;
  fakulteadi: string;
  items: T[];
};

export function groupByBolum<
  T extends { bolumadi: string; fakulteadi?: string | null },
>(items: T[]): BolumGroup<T>[] {
  const map = new Map<string, BolumGroup<T>>();
  for (const item of items) {
    const key = item.bolumadi || "Ortak Dersler / Yönetim";
    const existing = map.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      map.set(key, {
        bolumadi: key,
        fakulteadi: item.fakulteadi || "Genel",
        items: [item],
      });
    }
  }
  return [...map.values()].sort((a, b) => sortBolumNames(a.bolumadi, b.bolumadi));
}

export function buildBolumTabs<T extends { bolumadi: string }>(
  allItems: T[],
  filteredBeforeDept: T[]
): { bolumadi: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of allItems) {
    const key = item.bolumadi || "Ortak Dersler / Yönetim";
    if (!counts.has(key)) counts.set(key, 0);
  }
  for (const item of filteredBeforeDept) {
    const key = item.bolumadi || "Ortak Dersler / Yönetim";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => sortBolumNames(a[0], b[0]))
    .map(([bolumadi, count]) => ({ bolumadi, count }));
}

export function BolumTabsBar({
  tabs,
  totalCount,
  value,
  onChange,
}: {
  tabs: { bolumadi: string; count: number }[];
  totalCount: number;
  value: BolumTabKey;
  onChange: (next: BolumTabKey) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => onChange("grouped")}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
          value === "grouped"
            ? "border-[#0B1F3A] bg-[#0B1F3A] text-white shadow-2xs dark:border-[#C8102E] dark:bg-[#C8102E]"
            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#243B5E] dark:bg-[#081529] dark:text-slate-300 dark:hover:bg-[#13294B]"
        }`}
      >
        <Layers className="h-3.5 w-3.5" />
        <span>Tüm Bölümler (Gruplu)</span>
        <span
          className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
            value === "grouped"
              ? "bg-white/20 text-white"
              : "bg-slate-100 text-slate-600 dark:bg-[#0F1D33] dark:text-slate-300"
          }`}
        >
          {totalCount}
        </span>
      </button>

      {tabs.map((t) => {
        const active = value === t.bolumadi;
        return (
          <button
            key={t.bolumadi}
            type="button"
            onClick={() => onChange(t.bolumadi)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              active
                ? "border-[#0B1F3A] bg-[#0B1F3A] text-white shadow-2xs dark:border-[#C8102E] dark:bg-[#C8102E]"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#243B5E] dark:bg-[#081529] dark:text-slate-300 dark:hover:bg-[#13294B]"
            }`}
          >
            <span>{t.bolumadi}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                active
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-600 dark:bg-[#0F1D33] dark:text-slate-300"
              }`}
            >
              {t.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function BolumAccordionCard({
  bolumadi,
  fakulteadi,
  count,
  unitLabel,
  defaultOpen = true,
  children,
}: {
  bolumadi: string;
  fakulteadi: string;
  count: number;
  unitLabel: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 border-t-[3px] border-t-[#C8102E] bg-white shadow-xs dark:border-[#1E3250] dark:border-t-[#C8102E] dark:bg-[#0F1D33]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5 text-left transition hover:bg-slate-100/80 dark:border-[#1E3250] dark:bg-[#13294B]/60 dark:hover:bg-[#13294B]"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A]/10 text-[#0B1F3A] dark:bg-sky-400/15 dark:text-sky-300">
            <Building2 className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#0B1F3A] dark:text-white">
              {bolumadi}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {fakulteadi}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <span className="rounded-full border border-[#0B1F3A]/15 bg-[#0B1F3A]/8 px-2.5 py-0.5 text-xs font-bold text-[#0B1F3A] tabular-nums dark:border-sky-400/25 dark:bg-sky-400/15 dark:text-sky-200">
            {count} {unitLabel}
          </span>
          {open ? (
            <ChevronDown className="h-4 w-4 text-slate-500 dark:text-slate-300" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-500 dark:text-slate-300" />
          )}
        </div>
      </button>

      {open && <div>{children}</div>}
    </div>
  );
}
