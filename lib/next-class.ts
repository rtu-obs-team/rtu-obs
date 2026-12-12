import { GUNLER } from "@/lib/config";
import type { ProgramSatiri } from "@/lib/types";

export type NextClassInfo = {
  row: ProgramSatiri;
  state: "ongoing" | "today" | "upcoming";
  statusLabel: string;
};

const WEEKDAY_MAP: Record<string, number> = {
  pazartesi: 0,
  salı: 1,
  çarşamba: 2,
  perşembe: 3,
  cuma: 4,
  cumartesi: 5,
  pazar: 6,
};

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function getIstanbulNow(now: Date): { dayIndex: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const weekdayStr =
    parts.find((p) => p.type === "weekday")?.value.toLocaleLowerCase("tr-TR") ??
    "pazartesi";
  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minStr = parts.find((p) => p.type === "minute")?.value ?? "00";

  const dayIndex = WEEKDAY_MAP[weekdayStr] ?? 0;
  const hour = Number(hourStr) === 24 ? 0 : Number(hourStr);
  const minutes = hour * 60 + Number(minStr);

  return { dayIndex, minutes };
}

function formatDiff(diffMin: number): string {
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  if (h > 0 && m > 0) return `${h} saat ${m} dk`;
  if (h > 0) return `${h} saat`;
  return `${m} dk`;
}

function normalizeDay(gun: string): string {
  return gun.trim().toLocaleLowerCase("tr-TR");
}

/**
 * Europe/Istanbul saat dilimine göre anlık gün ve saate bakarak
 * öğrencinin devam eden veya yaklaşan ilk dersini hesaplar.
 */
export function findNextClass(
  rows: ProgramSatiri[],
  now: Date = new Date()
): NextClassInfo | null {
  if (rows.length === 0) return null;

  const { dayIndex: nowDay, minutes: nowMin } = getIstanbulNow(now);

  // 1) Bugün şu an devam eden veya bugün daha sonra başlayacak dersler
  const todayName = nowDay < GUNLER.length ? GUNLER[nowDay] : null;
  if (todayName) {
    const todayNorm = normalizeDay(todayName);
    const todayRows = rows
      .filter((r) => normalizeDay(r.gun) === todayNorm)
      .sort((a, b) => toMinutes(a.baslangic) - toMinutes(b.baslangic));

    const ongoing = todayRows.find((r) => {
      const s = toMinutes(r.baslangic);
      const e = toMinutes(r.bitis);
      return s <= nowMin && nowMin < e;
    });
    if (ongoing) {
      const rem = toMinutes(ongoing.bitis) - nowMin;
      return {
        row: ongoing,
        state: "ongoing",
        statusLabel: `Şu an devam ediyor · ${rem} dk kaldı`,
      };
    }

    const laterToday = todayRows.find((r) => toMinutes(r.baslangic) > nowMin);
    if (laterToday) {
      const diff = toMinutes(laterToday.baslangic) - nowMin;
      return {
        row: laterToday,
        state: "today",
        statusLabel: `Bugün ${formatDiff(diff)} sonra`,
      };
    }
  }

  // 2) Önümüzdeki 7 gün içindeki ilk ders (Pazartesi..Cuma sarmalı)
  for (let offset = 1; offset <= 7; offset++) {
    const targetDay = (nowDay + offset) % 7;
    if (targetDay >= GUNLER.length) continue;
    const gunNorm = normalizeDay(GUNLER[targetDay]);
    const dayRows = rows
      .filter((r) => normalizeDay(r.gun) === gunNorm)
      .sort((a, b) => toMinutes(a.baslangic) - toMinutes(b.baslangic));

    if (dayRows.length > 0) {
      const next = dayRows[0];
      return {
        row: next,
        state: "upcoming",
        statusLabel:
          offset === 1
            ? `Yarın ${next.baslangic}`
            : `Gelecek ilk ders: ${next.gun} ${next.baslangic}`,
      };
    }
  }

  return null;
}
