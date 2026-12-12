import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { handleDbError } from "@/lib/api-auth";
import { queryOne } from "@/lib/db";
import type { Rol } from "@/lib/types";

function generateTrackingCode(): string {
  const num = crypto.randomInt(100000, 1000000);
  return `RTU-${num}`;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      kullaniciAdi?: unknown;
      ad?: unknown;
      soyad?: unknown;
      beklenenRol?: unknown;
      aciklama?: unknown;
    } | null;

    const beklenenRol =
      typeof body?.beklenenRol === "string" ? (body.beklenenRol as Rol) : null;

    if (beklenenRol === "Yonetici") {
      return NextResponse.json(
        {
          error:
            "Yönetici hesapları güvenlik gereği çevrimiçi sıfırlanamaz. Lütfen Bilgi İşlem Daire Başkanlığı ile iletişime geçiniz.",
        },
        { status: 403 }
      );
    }

    if (beklenenRol !== "Ogrenci" && beklenenRol !== "Akademisyen") {
      return NextResponse.json(
        { error: "Geçersiz portal rolü." },
        { status: 400 }
      );
    }

    const kullaniciAdi =
      typeof body?.kullaniciAdi === "string" ? body.kullaniciAdi.trim() : "";
    const ad = typeof body?.ad === "string" ? body.ad.trim() : "";
    const soyad = typeof body?.soyad === "string" ? body.soyad.trim() : "";
    const aciklama =
      typeof body?.aciklama === "string" && body.aciklama.trim() !== ""
        ? body.aciklama.trim().slice(0, 500)
        : null;

    if (!kullaniciAdi || !ad || !soyad) {
      return NextResponse.json(
        { error: "Kullanıcı adı, ad ve soyad alanları zorunludur." },
        { status: 400 }
      );
    }

    const kayit =
      beklenenRol === "Ogrenci"
        ? await queryOne<{
            kullaniciid: number;
            aktifmi: boolean;
            ad: string;
            soyad: string;
          }>(
            `SELECT k.kullaniciid, k.aktifmi, o.ad, o.soyad
             FROM kullanici k
             INNER JOIN ogrenci o ON o.kullaniciid = k.kullaniciid
             WHERE k.kullaniciadi = $1 AND k.rol = 'Ogrenci'`,
            [kullaniciAdi]
          )
        : await queryOne<{
            kullaniciid: number;
            aktifmi: boolean;
            ad: string;
            soyad: string;
          }>(
            `SELECT k.kullaniciid, k.aktifmi, a.ad, a.soyad
             FROM kullanici k
             INNER JOIN akademisyen a ON a.kullaniciid = k.kullaniciid
             WHERE k.kullaniciadi = $1 AND k.rol = 'Akademisyen'`,
            [kullaniciAdi]
          );

    if (
      !kayit ||
      kayit.ad.trim().toLocaleLowerCase("tr-TR") !==
        ad.toLocaleLowerCase("tr-TR") ||
      kayit.soyad.trim().toLocaleLowerCase("tr-TR") !==
        soyad.toLocaleLowerCase("tr-TR")
    ) {
      return NextResponse.json(
        { error: "Girilen bilgiler sistemdeki kayıtlarla uyuşmuyor." },
        { status: 400 }
      );
    }

    if (!kayit.aktifmi) {
      return NextResponse.json(
        { error: "Hesabınız pasif durumdadır." },
        { status: 403 }
      );
    }

    const mevcutBekleyen = await queryOne<{ talepid: number }>(
      `SELECT talepid
       FROM sifre_sifirlama_talebi
       WHERE kullaniciid = $1 AND durum = 'Bekliyor'
       LIMIT 1`,
      [kayit.kullaniciid]
    );

    if (mevcutBekleyen) {
      return NextResponse.json(
        {
          error:
            "Zaten incelenmeyi bekleyen bir şifre sıfırlama talebiniz bulunuyor.",
        },
        { status: 409 }
      );
    }

    let inserted: { talepid: number; takip_kodu: string } | null = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateTrackingCode();
      const exists = await queryOne<{ talepid: number }>(
        `SELECT talepid FROM sifre_sifirlama_talebi WHERE takip_kodu = $1`,
        [code]
      );
      if (exists) continue;

      inserted = await queryOne<{ talepid: number; takip_kodu: string }>(
        `INSERT INTO sifre_sifirlama_talebi (kullaniciid, durum, aciklama, takip_kodu)
         VALUES ($1, 'Bekliyor', $2, $3)
         RETURNING talepid, takip_kodu`,
        [kayit.kullaniciid, aciklama, code]
      );
      break;
    }

    if (!inserted) {
      return NextResponse.json(
        { error: "Benzersiz takip kodu üretilemedi, lütfen tekrar deneyin." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        talepid: inserted.talepid,
        takipKodu: inserted.takip_kodu,
        message:
          "Şifre sıfırlama talebiniz oluşturuldu ve Öğrenci İşleri (Yönetici) onayına iletildi.",
      },
      { status: 201 }
    );
  } catch (err) {
    return handleDbError(err, "Şifre sıfırlama talebi oluşturulamadı.");
  }
}
