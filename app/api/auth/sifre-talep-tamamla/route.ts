import { NextResponse } from "next/server";
import { handleDbError } from "@/lib/api-auth";
import { sha256 } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import type { Rol, SifreTalebiDurum } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      kullaniciAdi?: unknown;
      takipKodu?: unknown;
      beklenenRol?: unknown;
      yeniSifre?: unknown;
      yeniSifreTekrar?: unknown;
    } | null;

    const kullaniciAdi =
      typeof body?.kullaniciAdi === "string" ? body.kullaniciAdi.trim() : "";
    const takipKodu =
      typeof body?.takipKodu === "string"
        ? body.takipKodu.trim().toUpperCase()
        : "";
    const beklenenRol =
      typeof body?.beklenenRol === "string" ? (body.beklenenRol as Rol) : null;
    const yeniSifre =
      typeof body?.yeniSifre === "string" ? body.yeniSifre : "";
    const yeniSifreTekrar =
      typeof body?.yeniSifreTekrar === "string" ? body.yeniSifreTekrar : "";

    if (beklenenRol !== "Ogrenci" && beklenenRol !== "Akademisyen") {
      return NextResponse.json(
        { error: "Geçersiz portal rolü." },
        { status: 400 }
      );
    }

    if (!kullaniciAdi || !takipKodu || !yeniSifre || !yeniSifreTekrar) {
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

    const txResult = await withTransaction(async (client) => {
      const res = await client.query<{
        talepid: number;
        kullaniciid: number;
        durum: SifreTalebiDurum;
        rol: Rol;
        aktifmi: boolean;
      }>(
        `SELECT t.talepid, t.kullaniciid, t.durum, k.rol, k.aktifmi
         FROM sifre_sifirlama_talebi t
         INNER JOIN kullanici k ON t.kullaniciid = k.kullaniciid
         WHERE k.kullaniciadi = $1
           AND UPPER(t.takip_kodu) = $2
         FOR UPDATE OF t`,
        [kullaniciAdi, takipKodu]
      );

      if (res.rows.length === 0) {
        return { kind: "not_found" as const };
      }

      const row = res.rows[0];
      if (!row.aktifmi) {
        return { kind: "passive" as const };
      }
      if (row.rol !== beklenenRol) {
        return { kind: "role_mismatch" as const };
      }
      if (row.durum !== "Onaylandi") {
        return { kind: "invalid_status" as const, durum: row.durum };
      }

      const yeniHash = sha256(yeniSifre);
      await client.query(
        `UPDATE kullanici SET sifrehash = $1 WHERE kullaniciid = $2`,
        [yeniHash, row.kullaniciid]
      );

      await client.query(
        `UPDATE sifre_sifirlama_talebi
         SET durum = 'Tamamlandi',
             tamamlanma_tarihi = CURRENT_TIMESTAMP
         WHERE talepid = $1`,
        [row.talepid]
      );

      return { kind: "ok" as const };
    });

    if (txResult.kind === "not_found") {
      return NextResponse.json(
        { error: "Kullanıcı adı veya takip kodu hatalı." },
        { status: 404 }
      );
    }
    if (txResult.kind === "passive") {
      return NextResponse.json(
        { error: "Hesabınız pasif durumdadır." },
        { status: 403 }
      );
    }
    if (txResult.kind === "role_mismatch") {
      return NextResponse.json(
        { error: "Seçilen giriş türü bu hesapla uyuşmuyor." },
        { status: 403 }
      );
    }
    if (txResult.kind === "invalid_status") {
      const msg =
        txResult.durum === "Tamamlandi"
          ? "Bu takip kodu daha önce kullanıldı ve geçersiz hâle geldi."
          : txResult.durum === "Reddedildi"
            ? "Talebiniz reddedildiği için şifre belirlenemez."
            : "Talebiniz henüz Öğrenci İşleri onayını bekliyor.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      message: "Yeni şifreniz belirlendi. Yeni şifrenizle giriş yapabilirsiniz.",
    });
  } catch (err) {
    return handleDbError(err, "Yeni şifre kaydedilemedi.");
  }
}
