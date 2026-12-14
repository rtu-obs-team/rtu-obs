import type { ReactNode } from "react";
import { AppShell, type NavSection } from "@/components/AppShell";
import { requirePageSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const OGRENCI_SECTIONS: NavSection[] = [
  {
    title: "GENEL",
    items: [{ href: "/ogrenci", label: "Genel Bakış", icon: "dashboard" }],
  },
  {
    title: "DERS VE DÖNEM İŞLEMLERİ",
    items: [
      { href: "/ogrenci/ders-kayit", label: "Ders Kayıt", icon: "enroll" },
      { href: "/ogrenci/program", label: "Haftalık Ders Programı", icon: "calendar" },
      { href: "/ogrenci/devamsizlik", label: "Devamsızlık Durumu", icon: "absence" },
    ],
  },
  {
    title: "NOT VE BELGE İŞLEMLERİ",
    items: [
      {
        href: "/ogrenci/notlar",
        label: "Not Listesi",
        icon: "grades",
      },
      {
        href: "/ogrenci/transkript",
        label: "Transkript Bilgisi",
        icon: "transcript",
      },
    ],
  },
];

export default async function OgrenciLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requirePageSession("Ogrenci");
  return (
    <AppShell user={user} homeHref="/ogrenci" navSections={OGRENCI_SECTIONS}>
      {children}
    </AppShell>
  );
}
