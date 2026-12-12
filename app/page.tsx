import { redirect } from "next/navigation";
import { getSession, homePathFor, isAccountActive } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSession();
  if (session) {
    try {
      const active = await isAccountActive(session.uid);
      if (active) {
        redirect(homePathFor(session.rol));
      }
      redirect("/login?hata=pasif");
    } catch {
      redirect("/login");
    }
  }
  redirect("/login");
}
