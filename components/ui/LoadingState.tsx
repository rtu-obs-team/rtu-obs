import { Loader2 } from "lucide-react";

export function LoadingState({ label = "Veriler yükleniyor..." }: { label?: string }) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-slate-500 dark:border-[#1E3250] dark:bg-[#0F1D33] dark:text-slate-300">
      <Loader2 className="h-7 w-7 animate-spin text-[#0B1F3A] dark:text-sky-400" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
