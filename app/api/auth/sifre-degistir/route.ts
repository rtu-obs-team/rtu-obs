import { NextResponse } from "next/server";
import { handleDbError } from "@/lib/api-auth";
import { sha256 } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import type { Rol } from "@/lib/types";

const VALID_ROLES: Rol[] = ["Ogrenci", "Akademisyen", "Yonetici"];

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      kullaniciAdi?: unknown;
      mevcutSifre?: unknown;
      yeniSifre?: unknown;
      yeniSifreTekrar?: unknown;
      beklenenRol?: unknown;
    } | null;

    const kullaniciAdi =
      typeof body?.kullaniciAdi === "string" ? body.kullaniciAdi.trim() : "";
    const mevcutSifre =
      typeof body?.mevcutSifre === "string" ? body.mevcutSifre : "";
    const yeniSifre =
      typeof body?.yeniSifre === "string" ? body.yeniSifre : "";
    const yeniSifreTekrar =
      typeof body?.yeniSifreTekrar === "string" ? body.yeniSifreTekrar : "";
    const beklenenRol =
      typeof body?.beklenenRol === "string" &&
      VALID_ROLES.includes(body.beklenenRol as Rol)
        ? (body.beklenenRol as Rol)
        : null;

    if (!kullaniciAdi || !mevcutSifre || !yeniSifre || !yeniSifreTekrar) {
      return NextResponse.json(
        { error: "Lütfen tüm alanları eksiksiz doldurun." },
        { status: 400 }
      );
    }

    if (yeniSifre.length < 6) {
      return NextResponse.json(
        { error: "Yeni şifreniz en az 6 karakter olmalıdır." },
        { status: 400 }
      );
    }

    if (yeniSifre !== yeniSifreTekrar) {
      return NextResponse.json(
        { error: "Yeni şifre ve tekrar alanı birbiriyle eşleşmiyor." },
        { status: 400 }
      );
    }

    if (yeniSifre === mevcutSifre) {
      return NextResponse.json(
        { error: "Yeni şifreniz mevcut şifrenizle aynı olamaz." },
        { status: 400 }
      );
    }

    const user = await queryOne<{
      kullaniciid: number;
      sifrehash: string;
      rol: Rol;
      aktifmi: boolean;
    }>(
      `SELECT kullaniciid, sifrehash, rol, aktifmi
       FROM kullanici
       WHERE kullaniciadi = $1`,
      [kullaniciAdi]
    );

    if (!user || sha256(mevcutSifre) !== user.sifrehash) {
      return NextResponse.json(
        { error: "Kullanıcı adı veya mevcut şifre hatalı." },
        { status: 400 }
      );
    }

    if (!user.aktifmi) {
      return NextResponse.json(
        { error: "Hesabınız pasif durumdadır. Öğrenci İşleri ile iletişime geçin." },
        { status: 403 }
      );
    }

    if (beklenenRol && user.rol !== beklenenRol) {
      return NextResponse.json(
        { error: "Seçilen giriş türü bu hesapla uyuşmuyor." },
        { status: 403 }
      );
    }

    const yeniHash = sha256(yeniSifre);
    await query(
      `UPDATE kullanici SET sifrehash = $1 WHERE kullaniciid = $2`,
      [yeniHash, user.kullaniciid]
    );

    return NextResponse.json({
      ok: true,
      message: "Şifreniz başarıyla güncellendi. Yeni şifrenizle giriş yapabilirsiniz.",
    });
  } catch (err) {
    return handleDbError(err, "Şifre güncellenirken hata oluştu.");
  }
}
