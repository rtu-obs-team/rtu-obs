"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type ToastMessage = {
  type: "success" | "error" | "info";
  text: string;
};

export function Toast({
  message,
  onClose,
}: {
  message: ToastMessage | null;
  onClose?: () => void;
}) {
  if (!message) return null;

  const styles = {
    success:
      "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-200",
    error:
      "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/60 dark:text-rose-200",
    info: "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-500/30 dark:bg-sky-950/60 dark:text-sky-200",
  }[message.type];

  const Icon = {
    success: CheckCircle2,
    error: AlertCircle,
    info: Info,
  }[message.type];

  const iconColor = {
    success: "text-emerald-600 dark:text-emerald-400",
    error: "text-rose-600 dark:text-rose-400",
    info: "text-sky-600 dark:text-sky-400",
  }[message.type];

  return (
    <div
      role="status"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-xs ${styles}`}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
      <p className="flex-1 font-medium leading-snug">{message.text}</p>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
          aria-label="Bildirimi kapat"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
