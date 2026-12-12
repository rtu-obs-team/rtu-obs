import { NextResponse } from "next/server";
import {
  encodeSession,
  homePathFor,
  safeEqualHex,
  SESSION_COOKIE,
  sessionCookieOptions,
  sha256,
  type SessionUser,
} from "@/lib/auth";
import { siteConfig } from "@/lib/config";
import { queryOne } from "@/lib/db";
import { rolLabel } from "@/lib/format";
import type { Rol } from "@/lib/types";

type KullaniciAuthRow = {
  kullaniciid: number;
  kullaniciadi: string;
  sifrehash: string;
  rol: Rol;
  aktifmi: boolean;
};

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as
      | { kullaniciAdi?: unknown; sifre?: unknown; beklenenRol?: unknown }
      | null;

    const kullaniciAdi =
      typeof body?.kullaniciAdi === "string" ? body.kullaniciAdi.trim() : "";
    const sifre = typeof body?.sifre === "string" ? body.sifre : "";
    const beklenenRol =
      body?.beklenenRol === "Ogrenci" ||
      body?.beklenenRol === "Akademisyen" ||
      body?.beklenenRol === "Yonetici"
        ? (body.beklenenRol as Rol)
        : null;

    if (!kullaniciAdi || !sifre) {
      return NextResponse.json(
        { error: "Lütfen kullanıcı adı ve şifre girin." },
        { status: 400 }
      );
    }

    const userRow = await queryOne<KullaniciAuthRow>(
      `SELECT kullaniciid, kullaniciadi, sifrehash, rol, aktifmi
       FROM kullanici
       WHERE kullaniciadi = $1`,
      [kullaniciAdi]
    );

    if (!userRow) {
      return NextResponse.json(
        { error: "Kullanıcı adı veya şifre hatalı." },
        { status: 401 }
      );
    }

    const inputHash = sha256(sifre);
    if (!safeEqualHex(inputHash, userRow.sifrehash)) {
      return NextResponse.json(
        { error: "Kullanıcı adı veya şifre hatalı." },
        { status: 401 }
      );
    }

    if (!userRow.aktifmi) {
      return NextResponse.json(
        {
          error:
            "Bu hesap pasif durumdadır. Giriş yetkiniz kısıtlanmıştır; lütfen Öğrenci İşleri ile iletişime geçin.",
        },
        { status: 403 }
      );
    }

    if (beklenenRol && userRow.rol !== beklenenRol) {
      return NextResponse.json(
        {
          error: `Bu hesap "${rolLabel(userRow.rol)}" rolüne aittir. Lütfen ilgili giriş seçeneğinden oturum açın.`,
        },
        { status: 403 }
      );
    }

    let displayName: string = siteConfig.adminDisplayName;
    let refId: number | null = null;

    if (userRow.rol === "Ogrenci") {
      const ogr = await queryOne<{ ogrencino: number; ad: string; soyad: string }>(
        `SELECT ogrencino, ad, soyad
         FROM ogrenci
         WHERE kullaniciid = $1`,
        [userRow.kullaniciid]
      );
      if (!ogr) {
        return NextResponse.json(
          { error: "Kullanıcıya bağlı öğrenci profili bulunamadı." },
          { status: 404 }
        );
      }
      displayName = `${ogr.ad} ${ogr.soyad}`;
      refId = ogr.ogrencino;
    } else if (userRow.rol === "Akademisyen") {
      const akd = await queryOne<{
        sicilno: number;
        unvan: string;
        ad: string;
        soyad: string;
      }>(
        `SELECT sicilno, unvan, ad, soyad
         FROM akademisyen
         WHERE kullaniciid = $1`,
        [userRow.kullaniciid]
      );
      if (!akd) {
        return NextResponse.json(
          { error: "Kullanıcıya bağlı akademisyen profili bulunamadı." },
          { status: 404 }
        );
      }
      displayName = `${akd.unvan} ${akd.ad} ${akd.soyad}`;
      refId = akd.sicilno;
    }

    const sessionUser: SessionUser = {
      uid: userRow.kullaniciid,
      username: userRow.kullaniciadi,
      rol: userRow.rol,
      displayName,
      refId,
    };

    const { token, maxAge } = encodeSession(sessionUser);
    const res = NextResponse.json({
      ok: true,
      redirectTo: homePathFor(userRow.rol),
      user: sessionUser,
    });

    res.cookies.set(SESSION_COOKIE, token, {
      ...sessionCookieOptions,
      maxAge,
    });

    return res;
  } catch (err) {
    console.error("[auth/login] Hata:", err);
    return NextResponse.json(
      { error: "Giriş sırasında sunucu hatası oluştu. Veritabanı bağlantısını kontrol edin." },
      { status: 500 }
    );
  }
}
