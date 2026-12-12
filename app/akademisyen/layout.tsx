import type { ReactNode } from "react";
import { AppShell, type NavSection } from "@/components/AppShell";
import { requirePageSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const AKADEMISYEN_SECTIONS: NavSection[] = [
  {
    title: "GENEL",
    items: [
      { href: "/akademisyen", label: "Derslerim ve Program", icon: "courses" },
    ],
  },
  {
    title: "NOT VE DEVAMSIZLIK",
    items: [
      {
        href: "/akademisyen/notlar",
        label: "Not Girişi ve Sonuçlandırma",
        icon: "grades",
      },
      {
        href: "/akademisyen/devamsizlik",
        label: "Devamsızlık Girişi",
        icon: "absence",
      },
    ],
  },
  {
    title: "DANIŞMANLIK",
    items: [
      { href: "/akademisyen/onay", label: "Danışman Onayı", icon: "approval" },
    ],
  },
];

export default async function AkademisyenLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requirePageSession("Akademisyen");
  return (
    <AppShell
      user={user}
      homeHref="/akademisyen"
      navSections={AKADEMISYEN_SECTIONS}
    >
      {children}
    </AppShell>
  );
}
