import { redirect } from "next/navigation";
import { getSession, homePathFor, isAccountActive } from "@/lib/auth";
import { LoginClient } from "./LoginClient";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ hata?: string }>;
}) {
  const session = await getSession();
  if (session) {
    try {
      const active = await isAccountActive(session.uid);
      if (active) {
        redirect(homePathFor(session.rol));
      }
    } catch {
      // Veritabanı erişilemiyorsa login ekranında kal
    }
  }

  const params = await searchParams;
  const initialError =
    params.hata === "pasif"
      ? "Hesabınız yönetici tarafından pasif hale getirilmiştir. Lütfen Öğrenci İşleri ile iletişime geçin."
      : null;

  return <LoginClient initialError={initialError} />;
}
