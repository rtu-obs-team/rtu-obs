import type { LucideIcon } from "lucide-react";

type StatTone = "navy" | "red" | "slate" | "emerald" | "amber";

const TOP_BAR: Record<StatTone, string> = {
  navy: "border-t-[#0B1F3A] dark:border-t-sky-400",
  red: "border-t-[#C8102E]",
  slate: "border-t-slate-600 dark:border-t-slate-400",
  emerald: "border-t-emerald-600 dark:border-t-emerald-400",
  amber: "border-t-amber-600 dark:border-t-amber-400",
};

const ICON_BG: Record<StatTone, string> = {
  navy: "bg-[#0B1F3A]/8 text-[#0B1F3A] dark:bg-sky-500/15 dark:text-sky-300",
  red: "bg-[#C8102E]/10 text-[#C8102E] dark:bg-[#C8102E]/20 dark:text-rose-300",
  slate: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  emerald:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
};

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = "navy",
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  tone?: StatTone;
}) {
  return (
    <div
      className={`rounded-xl border border-slate-200 border-t-[3px] bg-white p-5 shadow-xs transition-shadow hover:shadow-sm dark:border-[#1E3250] dark:bg-[#0F1D33] ${TOP_BAR[tone]}`}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${ICON_BG[tone]}`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
            {label}
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[#0B1F3A] tabular-nums dark:text-white">
            {value}
          </p>
          {sublabel && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {sublabel}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
