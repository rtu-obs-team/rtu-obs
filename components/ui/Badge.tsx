import { gradeTone, type Tone } from "@/lib/format";
import type { Durum, HarfNotu, Rol } from "@/lib/types";

const TONE_CLASSES: Record<Tone, string> = {
  emerald:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30",
  sky: "bg-[#0B1F3A]/8 text-[#0B1F3A] ring-[#0B1F3A]/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/30",
  amber:
    "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30",
  rose: "bg-[#C8102E]/10 text-[#C8102E] ring-[#C8102E]/25 dark:bg-[#C8102E]/20 dark:text-rose-300 dark:ring-rose-400/35",
  slate:
    "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600/40",
};

export function GradeBadge({ harf }: { harf: HarfNotu | null }) {
  const tone = gradeTone(harf);
  return (
    <span
      className={`inline-flex min-w-[2.25rem] items-center justify-center rounded-md px-2 py-0.5 text-xs font-bold ring-1 ring-inset tabular-nums ${TONE_CLASSES[tone]}`}
    >
      {harf ?? "—"}
    </span>
  );
}

type StatusKind =
  | "gecti"
  | "kaldi"
  | "onayli"
  | "bekliyor"
  | "aktif"
  | "pasif"
  | "zorunlu"
  | "secmeli"
  | "beklemede"
  | "sonuclandirildi"
  | "sonuclandirilmadi";

const STATUS_MAP: Record<StatusKind, { label: string; tone: Tone }> = {
  gecti: { label: "Geçti", tone: "emerald" },
  kaldi: { label: "Kaldı", tone: "rose" },
  onayli: { label: "Onaylı", tone: "emerald" },
  bekliyor: { label: "Onay Bekliyor", tone: "amber" },
  aktif: { label: "Aktif", tone: "emerald" },
  pasif: { label: "Pasif", tone: "rose" },
  zorunlu: { label: "Zorunlu", tone: "sky" },
  secmeli: { label: "Seçmeli", tone: "slate" },
  beklemede: { label: "Girilmedi", tone: "slate" },
  sonuclandirildi: { label: "Sonuçlandırıldı", tone: "emerald" },
  sonuclandirilmadi: { label: "Sonuçlandırılmadı", tone: "amber" },
};

export function StatusBadge({
  kind,
  customLabel,
}: {
  kind: StatusKind;
  customLabel?: string;
}) {
  const item = STATUS_MAP[kind];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONE_CLASSES[item.tone]}`}
    >
      {customLabel ?? item.label}
    </span>
  );
}

export function DurumBadge({
  durum,
  sonuclandirildi = true,
}: {
  durum: Durum | null;
  sonuclandirildi?: boolean;
}) {
  if (!sonuclandirildi) return <StatusBadge kind="sonuclandirilmadi" />;
  if (durum === "Geçti") return <StatusBadge kind="gecti" />;
  if (durum === "Kaldı") return <StatusBadge kind="kaldi" />;
  return <StatusBadge kind="beklemede" />;
}

export function CourseTypeBadge({ tur }: { tur: "Teorik" | "Lab" }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase ring-1 ring-inset ${
        tur === "Lab"
          ? "bg-[#C8102E]/10 text-[#C8102E] ring-[#C8102E]/25 dark:bg-[#C8102E]/25 dark:text-rose-200 dark:ring-rose-400/35"
          : "bg-[#0B1F3A]/8 text-[#0B1F3A] ring-[#0B1F3A]/20 dark:bg-sky-500/15 dark:text-sky-200 dark:ring-sky-400/30"
      }`}
    >
      {tur}
    </span>
  );
}

export function RoleBadge({ rol, dark = false }: { rol: Rol; dark?: boolean }) {
  const map: Record<Rol, { label: string; lightCls: string; darkCls: string }> = {
    Ogrenci: {
      label: "Öğrenci",
      lightCls:
        "bg-[#0B1F3A]/8 text-[#0B1F3A] ring-[#0B1F3A]/20 dark:bg-sky-500/15 dark:text-sky-200 dark:ring-sky-400/30",
      darkCls: "bg-white/15 text-white ring-white/25",
    },
    Akademisyen: {
      label: "Akademisyen",
      lightCls:
        "bg-[#13294B]/10 text-[#13294B] ring-[#13294B]/20 dark:bg-indigo-500/15 dark:text-indigo-200 dark:ring-indigo-400/30",
      darkCls: "bg-white/15 text-white ring-white/25",
    },
    Yonetici: {
      label: "Yönetici",
      lightCls:
        "bg-[#C8102E]/10 text-[#C8102E] ring-[#C8102E]/25 dark:bg-[#C8102E]/25 dark:text-rose-200 dark:ring-rose-400/35",
      darkCls: "bg-[#C8102E]/90 text-white ring-[#C8102E]",
    },
  };
  const cfg = map[rol];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
        dark ? cfg.darkCls : cfg.lightCls
      }`}
    >
      {cfg.label}
    </span>
  );
}
