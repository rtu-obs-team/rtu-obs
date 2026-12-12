"use client";

export type SinifFiltre = "all" | 1 | 2 | 3 | 4;

const OPTIONS: { key: SinifFiltre; label: string }[] = [
  { key: "all", label: "Tümü" },
  { key: 1, label: "1. Sınıf" },
  { key: 2, label: "2. Sınıf" },
  { key: 3, label: "3. Sınıf" },
  { key: 4, label: "4. Sınıf" },
];

export function dersSinifi(derskodu: string): number | null {
  const m = derskodu.match(/\d/);
  if (!m) return null;
  const n = Number(m[0]);
  return n >= 1 && n <= 4 ? n : null;
}

export function SinifFiltreBar({
  value,
  onChange,
}: {
  value: SinifFiltre;
  onChange: (next: SinifFiltre) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {OPTIONS.map((opt) => {
        const active = value === opt.key;
        return (
          <button
            key={String(opt.key)}
            type="button"
            onClick={() => onChange(opt.key)}
            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              active
                ? "border-[#0B1F3A] bg-[#0B1F3A] text-white shadow-2xs dark:border-[#C8102E] dark:bg-[#C8102E]"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-[#243B5E] dark:bg-[#081529] dark:text-slate-300 dark:hover:bg-[#13294B]"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
