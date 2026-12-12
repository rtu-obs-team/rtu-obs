import { NextResponse } from "next/server";
import { handleDbError } from "@/lib/api-auth";
import { queryOne } from "@/lib/db";
import type { Rol, SifreTalebiDurum } from "@/lib/types";

const STATUS_MESSAGES: Record<SifreTalebiDurum, string> = {
  Bekliyor: "Talebiniz henüz Öğrenci İşleri onayını bekliyor.",
  Onaylandi:
    "Talebiniz onaylandı. Aşağıdan yeni şifrenizi belirleyebilirsiniz.",
  Tamamlandi:
    "Bu takip kodu daha önce kullanıldı ve geçersiz hâle geldi.",
  Reddedildi:
    "Talebiniz Öğrenci İşleri tarafından reddedildi. Bilgilerinizi kontrol edip yeni talep oluşturabilirsiniz.",
};

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      kullaniciAdi?: unknown;
      takipKodu?: unknown;
      beklenenRol?: unknown;
    } | null;

    const kullaniciAdi =
      typeof body?.kullaniciAdi === "string" ? body.kullaniciAdi.trim() : "";
    const takipKodu =
      typeof body?.takipKodu === "string"
        ? body.takipKodu.trim().toUpperCase()
        : "";
    const beklenenRol =
      typeof body?.beklenenRol === "string" ? (body.beklenenRol as Rol) : null;

    if (beklenenRol !== "Ogrenci" && beklenenRol !== "Akademisyen") {
      return NextResponse.json(
        { error: "Geçersiz portal rolü." },
        { status: 400 }
      );
    }

    if (!kullaniciAdi || !takipKodu) {
      return NextResponse.json(
        { error: "Kullanıcı adı ve takip kodu zorunludur." },
        { status: 400 }
      );
    }

    const row = await queryOne<{
      durum: SifreTalebiDurum;
      rol: Rol;
      aktifmi: boolean;
    }>(
      `SELECT t.durum, k.rol, k.aktifmi
       FROM sifre_sifirlama_talebi t
       INNER JOIN kullanici k ON t.kullaniciid = k.kullaniciid
       WHERE k.kullaniciadi = $1
         AND UPPER(t.takip_kodu) = $2`,
      [kullaniciAdi, takipKodu]
    );

    if (!row) {
      return NextResponse.json(
        { error: "Kullanıcı adı veya takip kodu hatalı." },
        { status: 404 }
      );
    }

    if (!row.aktifmi) {
      return NextResponse.json(
        { error: "Hesabınız pasif durumdadır." },
        { status: 403 }
      );
    }

    if (row.rol !== beklenenRol) {
      return NextResponse.json(
        { error: "Seçilen giriş türü bu hesapla uyuşmuyor." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      ok: true,
      durum: row.durum,
      mesaj: STATUS_MESSAGES[row.durum],
    });
  } catch (err) {
    return handleDbError(err, "Talep durumu sorgulanamadı.");
  }
}
