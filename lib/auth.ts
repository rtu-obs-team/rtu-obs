import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { queryOne } from "@/lib/db";
import type { Rol } from "@/lib/types";

/**
 * Oturum yönetimi — HMAC-SHA256 ile imzalı, HTTP-only cookie.
 *
 * Cookie içeriği: base64url(JSON payload) + "." + base64url(HMAC imzası)
 * İmza `SESSION_SECRET` ile üretilir; istemci içeriği değiştirirse imza
 * doğrulaması başarısız olur ve oturum geçersiz sayılır.
 */

export const SESSION_COOKIE = "rtu_obs_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 saat

export type Session = {
  uid: number; // kullanici.kullaniciid
  username: string; // kullanici.kullaniciadi
  rol: Rol; // kullanici.rol
  displayName: string; // Ekranda gösterilecek ad
  refId: number | null; // ogrenci.ogrencino veya akademisyen.sicilno
  exp: number; // Unix zaman damgası (saniye)
};

export type SessionUser = Omit<Session, "exp">;

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET ortam değişkeni tanımlı değil (en az 16 karakter olmalı). Vercel > Settings > Environment Variables bölümünden ekleyin."
    );
  }
  // Yalnızca yerel geliştirme için yedek anahtar
  return "rtu-obs-yerel-gelistirme-anahtari-degistirin";
}

/** Şifreyi Node crypto ile SHA-256 hex özetine dönüştürür (kullanici.sifrehash ile aynı format). */
export function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

/** İki hex özetini zamanlama saldırılarına karşı güvenli biçimde karşılaştırır. */
export function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a.trim().toLowerCase(), "utf8");
  const bb = Buffer.from(b.trim().toLowerCase(), "utf8");
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

function sign(data: string): string {
  return createHmac("sha256", getSecret()).update(data).digest("base64url");
}

export function encodeSession(user: SessionUser): { token: string; maxAge: number } {
  const payload: Session = { ...user, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS };
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return { token: `${data}.${sign(data)}`, maxAge: SESSION_TTL_SECONDS };
}

export function decodeSession(token: string | undefined): Session | null {
  if (!token) return null;
  const [data, signature] = token.split(".");
  if (!data || !signature) return null;
  const expected = sign(data);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as Session;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

/** Cookie'deki oturumu okur (imza + süre kontrolü). */
export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  return decodeSession(store.get(SESSION_COOKIE)?.value);
}

/** Hesap hâlâ aktif mi? (Yönetici pasif yaptıysa mevcut oturum da geçersiz olur.) */
export async function isAccountActive(uid: number): Promise<boolean> {
  const row = await queryOne<{ aktifmi: boolean }>(
    "SELECT aktifmi FROM kullanici WHERE kullaniciid = $1",
    [uid]
  );
  return row?.aktifmi === true;
}

export function homePathFor(rol: Rol): string {
  switch (rol) {
    case "Ogrenci":
      return "/ogrenci";
    case "Akademisyen":
      return "/akademisyen";
    case "Yonetici":
      return "/yonetici";
  }
}

/**
 * Sayfa (layout) koruması: oturum yoksa /login'e, farklı roldeyse kendi
 * paneline yönlendirir; hesap pasifse oturumu geçersiz sayar.
 */
export async function requirePageSession(rol: Rol): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.rol !== rol) redirect(homePathFor(session.rol));
  const active = await isAccountActive(session.uid);
  if (!active) redirect("/login?hata=pasif");
  return {
    uid: session.uid,
    username: session.username,
    rol: session.rol,
    displayName: session.displayName,
    refId: session.refId,
  };
}
