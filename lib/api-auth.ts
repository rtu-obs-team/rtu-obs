import { NextResponse } from "next/server";
import { getSession, isAccountActive, sessionCookieOptions, SESSION_COOKIE, type Session } from "@/lib/auth";
import type { Rol } from "@/lib/types";

export type ApiSessionResult =
  | { ok: true; session: Session }
  | { ok: false; response: NextResponse };

/**
 * API Route Handler'ları için merkezi oturum ve rol doğrulaması.
 * - Oturum yoksa 401 döner.
 * - Veritabanında aktifMi = FALSE ise cookie'yi temizleyip 403 döner.
 * - allowedRoles belirtilmişse ve kullanıcının rolü eşleşmiyorsa 403 döner.
 */
export async function requireApiSession(
  allowedRoles?: Rol[],
  forbiddenMessage = "Bu işlem için yetkiniz bulunmamaktadır."
): Promise<ApiSessionResult> {
  const session = await getSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Oturum bulunamadı. Lütfen giriş yapın." },
        { status: 401 }
      ),
    };
  }

  let active = false;
  try {
    active = await isAccountActive(session.uid);
  } catch (err) {
    console.error("[api-auth] Hesap durumu kontrol edilemedi:", err);
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Veritabanı bağlantısı kurulamadı." },
        { status: 500 }
      ),
    };
  }

  if (!active) {
    const res = NextResponse.json(
      { error: "Hesabınız pasif durumdadır." },
      { status: 403 }
    );
    res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
    return { ok: false, response: res };
  }

  if (allowedRoles && !allowedRoles.includes(session.rol)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: forbiddenMessage },
        { status: 403 }
      ),
    };
  }

  return { ok: true, session };
}

type PgErrorLike = {
  code?: string;
  constraint?: string;
  detail?: string;
  message?: string;
};

/**
 * PostgreSQL hata kodlarını (unique, foreign key, check) anlaşılır Türkçe
 * HTTP yanıtlarına dönüştürür.
 */
export function handleDbError(err: unknown, fallbackMessage: string): NextResponse {
  const pgErr = err as PgErrorLike | null;
  const code = pgErr?.code;

  if (code === "23505") {
    return NextResponse.json(
      { error: "Bu kayıt zaten mevcut (benzersizlik kısıtı ihlali)." },
      { status: 409 }
    );
  }
  if (code === "23503") {
    return NextResponse.json(
      { error: "İlişkili üst veya alt kayıt bulunamadı (yabancı anahtar kısıtı)." },
      { status: 400 }
    );
  }
  if (code === "23514") {
    return NextResponse.json(
      { error: "Girilen değer veritabanı kural aralığına uygun değil (CHECK kısıtı)." },
      { status: 400 }
    );
  }
  if (code === "22P02") {
    return NextResponse.json(
      { error: "Geçersiz veri formatı gönderildi." },
      { status: 400 }
    );
  }

  console.error("[db-error]", err);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
