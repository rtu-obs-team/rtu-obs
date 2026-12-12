import type { HarfNotu, Rol } from "@/lib/types";

/** Sayıyı sabit ondalık basamakla biçimler; null/undefined/NaN için "—" döner. */
export function formatNumber(val: number | null | undefined, digits = 2): string {
  if (val === null || val === undefined || Number.isNaN(val)) return "—";
  return Number(val).toFixed(digits);
}

/** "YYYY-MM-DD" veya ISO tarih metnini "GG.AA.YYYY" olarak biçimler. */
export function formatDateTR(iso: string | null | undefined): string {
  if (!iso) return "—";
  const datePart = iso.slice(0, 10);
  const parts = datePart.split("-");
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("tr-TR");
}

/** ISO tarih-saat metnini "GG.AA.YYYY SS:DD" biçiminde döndürür. */
export function formatDateTimeTR(iso: string | null | undefined): string {
  if (!iso) return "—";
  const normalized = iso.includes("T") ? iso : iso.replace(" ", "T");
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Veritabanı rol değerini Türkçe etikete dönüştürür. */
export function rolLabel(rol: Rol): string {
  switch (rol) {
    case "Ogrenci":
      return "Öğrenci";
    case "Akademisyen":
      return "Akademisyen";
    case "Yonetici":
      return "Yönetici";
  }
}

export type Tone = "emerald" | "sky" | "amber" | "rose" | "slate";

/** Harf notuna göre rozet renk tonunu döndürür. */
export function gradeTone(harf: HarfNotu | null): Tone {
  if (!harf) return "slate";
  if (harf === "AA" || harf === "BA") return "emerald";
  if (harf === "BB" || harf === "CB") return "sky";
  if (harf === "CC" || harf === "DC" || harf === "DD") return "amber";
  return "rose";
}
