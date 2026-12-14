import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query, queryOne, withTransaction } from "@/lib/db";
import type { OnayBekleyenKayit } from "@/lib/types";

export async function GET() {
  const auth = await requireApiSession(["Akademisyen"]);
  if (!auth.ok) return auth.response;

  const sicilNo = auth.session.refId;
  if (!sicilNo) {
    return NextResponse.json({ error: "Sicil numarası bulunamadı." }, { status: 400 });
  }

  try {
    const akd = await queryOne<{ bolumkodu: number; bolumadi: string }>(
      `SELECT a.bolumkodu, b.bolumadi
       FROM akademisyen a
       INNER JOIN bolum b ON a.bolumkodu = b.bolumkodu
       WHERE a.sicilno = $1`,
      [sicilNo]
    );

    if (!akd) {
      return NextResponse.json({ error: "Akademisyen bulunamadı." }, { status: 404 });
    }

    const bekleyenler = await query<OnayBekleyenKayit>(
      `SELECT
         dk.kayitid,
         dk.kayittarihi,
         o.ogrencino,
         o.ad,
         o.soyad,
         o.sinif,
         d.derskodu,
         d.dersadi,
         d.kredi,
         d.akts,
         d.zorunlumu
       FROM ders_kayit dk
       INNER JOIN ogrenci o ON dk.ogrencino = o.ogrencino
       INNER JOIN ders d ON dk.derskodu = d.derskodu
       WHERE dk.danismanonayi = FALSE
         AND o.bolumkodu = $1
       ORDER BY dk.kayittarihi DESC`,
      [akd.bolumkodu]
    );

    return NextResponse.json({
      bolumAdi: akd.bolumadi,
      bekleyenler,
    });
  } catch (err) {
    return handleDbError(err, "Onay bekleyen kayıtlar alınamadı.");
  }
}

export async function PATCH(req: Request) {
  const auth = await requireApiSession(["Akademisyen"]);
  if (!auth.ok) return auth.response;

  const sicilNo = auth.session.refId;
  if (!sicilNo) {
    return NextResponse.json({ error: "Sicil numarası bulunamadı." }, { status: 400 });
  }

  try {
    const body = (await req.json().catch(() => null)) as { kayitId?: unknown } | null;
    const kayitId = Number(body?.kayitId);
    if (!Number.isInteger(kayitId) || kayitId <= 0) {
      return NextResponse.json({ error: "Geçersiz kayıt ID." }, { status: 400 });
    }

    const updated = await queryOne<{ kayitid: number }>(
      `UPDATE ders_kayit dk
       SET danismanonayi = TRUE
       FROM ogrenci o, akademisyen a
       WHERE dk.kayitid = $1
         AND dk.ogrencino = o.ogrencino
         AND a.sicilno = $2
         AND o.bolumkodu = a.bolumkodu
       RETURNING dk.kayitid`,
      [kayitId, sicilNo]
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Kayıt bulunamadı veya bölümünüzdeki bir öğrenciye ait değil." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Ders kaydı danışman tarafından onaylandı.",
    });
  } catch (err) {
    return handleDbError(err, "Onay işlemi sırasında hata oluştu.");
  }
}

export async function DELETE(req: Request) {
  const auth = await requireApiSession(["Akademisyen"]);
  if (!auth.ok) return auth.response;

  const sicilNo = auth.session.refId;
  if (!sicilNo) {
    return NextResponse.json({ error: "Sicil numarası bulunamadı." }, { status: 400 });
  }

  try {
    const url = new URL(req.url);
    const queryKayitId = url.searchParams.get("kayitId");
    let rawKayitId: unknown = queryKayitId;
    if (queryKayitId === null) {
      const body = (await req.json().catch(() => null)) as { kayitId?: unknown } | null;
      rawKayitId = body?.kayitId;
    }

    const kayitId = Number(rawKayitId);
    if (!Number.isInteger(kayitId) || kayitId <= 0) {
      return NextResponse.json({ error: "Geçersiz kayıt ID." }, { status: 400 });
    }

    const deleted = await withTransaction(async (client) => {
      const target = await client.query<{
        kayitid: number;
        derskodu: string;
        ogrencino: number;
      }>(
        `SELECT dk.kayitid, dk.derskodu, o.ogrencino
         FROM ders_kayit dk
         INNER JOIN ogrenci o ON dk.ogrencino = o.ogrencino
         INNER JOIN akademisyen a ON a.sicilno = $2
         WHERE dk.kayitid = $1
           AND dk.danismanonayi = FALSE
           AND o.bolumkodu = a.bolumkodu
         FOR UPDATE OF dk`,
        [kayitId, sicilNo]
      );

      const row = target.rows[0];
      if (!row) {
        return null;
      }

      await client.query(`DELETE FROM sinav_sonuc WHERE kayitid = $1`, [kayitId]);
      await client.query(`DELETE FROM devamsizlik WHERE kayitid = $1`, [kayitId]);
      await client.query(`DELETE FROM ders_kayit WHERE kayitid = $1`, [kayitId]);

      return row;
    });

    if (!deleted) {
      return NextResponse.json(
        { error: "Bekleyen kayıt bulunamadı veya bölümünüzdeki bir öğrenciye ait değil." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: `${deleted.ogrencino} numaralı öğrencinin ${deleted.derskodu} ders kaydı reddedildi ve silindi.`,
    });
  } catch (err) {
    return handleDbError(err, "Reddetme işlemi sırasında hata oluştu.");
  }
}
