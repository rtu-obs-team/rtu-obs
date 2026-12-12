import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query, withTransaction } from "@/lib/db";
import type { SifreSifirlamaTalebi } from "@/lib/types";

export async function GET() {
  const auth = await requireApiSession(
    ["Yonetici"],
    "Bu işlem için yalnızca Yönetici yetkilidir."
  );
  if (!auth.ok) return auth.response;

  try {
    const rows = await query<SifreSifirlamaTalebi>(
      `SELECT
         t.talepid,
         t.kullaniciid,
         k.kullaniciadi,
         COALESCE(
           NULLIF(TRIM(o.ad || ' ' || o.soyad), ''),
           NULLIF(TRIM(a.unvan || ' ' || a.ad || ' ' || a.soyad), ''),
           k.kullaniciadi
         ) AS adsoyad,
         k.rol,
         CASE
           WHEN k.kullaniciadi = 'ortak.hoca' THEN 'Ortak Dersler / Yönetim'
           ELSE COALESCE(b.bolumadi, 'Ortak Dersler / Yönetim')
         END AS bolumadi,
         t.takip_kodu,
         t.durum,
         t.aciklama,
         t.talep_tarihi,
         t.islem_tarihi,
         t.tamamlanma_tarihi
       FROM sifre_sifirlama_talebi t
       INNER JOIN kullanici k ON t.kullaniciid = k.kullaniciid
       LEFT JOIN ogrenci o ON k.kullaniciid = o.kullaniciid
       LEFT JOIN akademisyen a ON k.kullaniciid = a.kullaniciid
       LEFT JOIN bolum b ON b.bolumkodu = COALESCE(o.bolumkodu, a.bolumkodu)
       ORDER BY
         CASE t.durum
           WHEN 'Bekliyor' THEN 0
           WHEN 'Onaylandi' THEN 1
           ELSE 2
         END,
         t.talep_tarihi DESC`
    );

    const bekleyenSayisi = rows.filter((r) => r.durum === "Bekliyor").length;
    return NextResponse.json({ rows, bekleyenSayisi });
  } catch (err) {
    return handleDbError(err, "Şifre sıfırlama talepleri alınamadı.");
  }
}

export async function POST(req: Request) {
  const auth = await requireApiSession(
    ["Yonetici"],
    "Bu işlem için yalnızca Yönetici yetkilidir."
  );
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) as {
      talepId?: unknown;
      islem?: unknown;
    } | null;

    const talepId = Number(body?.talepId);
    const islem =
      body?.islem === "onayla" || body?.islem === "reddet" ? body.islem : null;

    if (!Number.isInteger(talepId) || talepId <= 0 || !islem) {
      return NextResponse.json(
        { error: "Geçerli bir talep ID ve işlem türü belirtin." },
        { status: 400 }
      );
    }

    const txResult = await withTransaction(async (client) => {
      const talepRes = await client.query<{
        talepid: number;
        durum: string;
        kullaniciadi: string;
      }>(
        `SELECT t.talepid, t.durum, k.kullaniciadi
         FROM sifre_sifirlama_talebi t
         INNER JOIN kullanici k ON t.kullaniciid = k.kullaniciid
         WHERE t.talepid = $1
         FOR UPDATE OF t`,
        [talepId]
      );

      if (talepRes.rows.length === 0) {
        return { kind: "not_found" as const };
      }

      const talep = talepRes.rows[0];
      if (talep.durum !== "Bekliyor") {
        return { kind: "already_processed" as const };
      }

      const yeniDurum = islem === "onayla" ? "Onaylandi" : "Reddedildi";
      await client.query(
        `UPDATE sifre_sifirlama_talebi
         SET durum = $1,
             islem_tarihi = CURRENT_TIMESTAMP,
             islem_yapan_id = $2
         WHERE talepid = $3`,
        [yeniDurum, auth.session.uid, talepId]
      );

      return {
        kind: islem === "onayla" ? ("approved" as const) : ("rejected" as const),
        kullaniciadi: talep.kullaniciadi,
      };
    });

    if (txResult.kind === "not_found") {
      return NextResponse.json(
        { error: "Şifre sıfırlama talebi bulunamadı." },
        { status: 404 }
      );
    }

    if (txResult.kind === "already_processed") {
      return NextResponse.json(
        { error: "Bu talep daha önce işleme alınmış." },
        { status: 409 }
      );
    }

    if (txResult.kind === "rejected") {
      return NextResponse.json({
        ok: true,
        message: `${txResult.kullaniciadi} kullanıcısının şifre sıfırlama talebi reddedildi.`,
      });
    }

    return NextResponse.json({
      ok: true,
      message:
        "Talep onaylandı. Kullanıcı kendi takip koduyla yeni şifresini belirleyebilir.",
    });
  } catch (err) {
    return handleDbError(err, "Şifre sıfırlama talebi işlenemedi.");
  }
}
