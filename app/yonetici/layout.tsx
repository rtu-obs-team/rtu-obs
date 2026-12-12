import type { ReactNode } from "react";
import { AppShell, type NavSection } from "@/components/AppShell";
import { requirePageSession } from "@/lib/auth";
import { queryOne } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function YoneticiLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requirePageSession("Yonetici");

  let bekleyenTalep = 0;
  try {
    const row = await queryOne<{ adet: number }>(
      `SELECT COUNT(*)::INT AS adet
       FROM sifre_sifirlama_talebi
       WHERE durum = 'Bekliyor'`
    );
    bekleyenTalep = row?.adet ?? 0;
  } catch {
    bekleyenTalep = 0;
  }

  const sections: NavSection[] = [
    {
      title: "GENEL VE RAPORLAMA",
      items: [
        { href: "/yonetici", label: "Genel Bakış ve Rapor", icon: "reports" },
      ],
    },
    {
      title: "AKADEMİK İŞLEMLER",
      items: [
        {
          href: "/yonetici/akademik",
          label: "Akademik Yönetim (CRUD)",
          icon: "academic",
        },
      ],
    },
    {
      title: "SİSTEM VE ERİŞİM",
      items: [
        {
          href: "/yonetici/kullanicilar",
          label: "Kullanıcı & Erişim",
          icon: "users",
          badge: bekleyenTalep,
        },
      ],
    },
  ];

  return (
    <AppShell user={user} homeHref="/yonetici" navSections={sections}>
      {children}
    </AppShell>
  );
}
