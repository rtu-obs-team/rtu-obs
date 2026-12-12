import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query, queryOne } from "@/lib/db";
import type { DersKaydi, EklenebilirDers } from "@/lib/types";

export async function GET() {
  const auth = await requireApiSession(["Ogrenci"]);
  if (!auth.ok) return auth.response;

  const ogrenciNo = auth.session.refId;
  if (!ogrenciNo) {
    return NextResponse.json({ error: "Öğrenci numarası bulunamadı." }, { status: 400 });
  }

  try {
    const kayitli = await query<DersKaydi>(
      `SELECT
         dk.kayitid,
         d.derskodu,
         d.dersadi,
         d.kredi,
         d.akts,
         d.zorunlumu,
         dk.danismanonayi,
         dk.kayittarihi,
         (s.vizenotu IS NOT NULL OR s.finalnotu IS NOT NULL OR s.butnotu IS NOT NULL) AS notgirildi
       FROM ders_kayit dk
       INNER JOIN ders d ON dk.derskodu = d.derskodu
       LEFT JOIN sinav_sonuc s ON dk.kayitid = s.kayitid
       WHERE dk.ogrencino = $1
       ORDER BY d.derskodu`,
      [ogrenciNo]
    );

    const eklenebilir = await query<EklenebilirDers>(
      `SELECT
         d.derskodu,
         d.dersadi,
         d.kredi,
         d.akts,
         d.zorunlumu,
         b.bolumadi
       FROM ders d
       INNER JOIN bolum b ON d.bolumkodu = b.bolumkodu
       INNER JOIN ogrenci o ON o.ogrencino = $1
       WHERE d.bolumkodu = o.bolumkodu
         AND NOT EXISTS (
           SELECT 1 FROM ders_kayit dk
           WHERE dk.ogrencino = $1 AND dk.derskodu = d.derskodu
         )
       ORDER BY d.derskodu`,
      [ogrenciNo]
    );

    return NextResponse.json({ kayitli, eklenebilir });
  } catch (err) {
    return handleDbError(err, "Ders kayıt bilgileri alınamadı.");
  }
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["Ogrenci"]);
  if (!auth.ok) return auth.response;

  const ogrenciNo = auth.session.refId;
  if (!ogrenciNo) {
    return NextResponse.json({ error: "Öğrenci numarası bulunamadı." }, { status: 400 });
  }

  try {
    const body = (await req.json().catch(() => null)) as { dersKodu?: unknown } | null;
    const dersKodu = typeof body?.dersKodu === "string" ? body.dersKodu.trim() : "";

    if (!dersKodu) {
      return NextResponse.json({ error: "Ders kodu gereklidir." }, { status: 400 });
    }

    const izinKontrol = await queryOne<{ derskodu: string }>(
      `SELECT d.derskodu
       FROM ders d
       INNER JOIN ogrenci o ON o.ogrencino = $1
       WHERE d.derskodu = $2 AND d.bolumkodu = o.bolumkodu`,
      [ogrenciNo, dersKodu]
    );

    if (!izinKontrol) {
      return NextResponse.json(
        { error: "Yalnızca kendi bölümünüze ait derslere kayıt olabilirsiniz." },
        { status: 403 }
      );
    }

    const row = await queryOne<{ kayitid: number }>(
      `INSERT INTO ders_kayit (ogrencino, derskodu, danismanonayi)
       VALUES ($1, $2, FALSE)
       RETURNING kayitid`,
      [ogrenciNo, dersKodu]
    );

    return NextResponse.json(
      {
        ok: true,
        kayitid: row?.kayitid,
        message: `${dersKodu} dersi eklendi ve danışman onayına gönderildi.`,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleDbError(err, "Ders eklenirken hata oluştu.");
  }
}

export async function DELETE(req: Request) {
  const auth = await requireApiSession(["Ogrenci"]);
  if (!auth.ok) return auth.response;

  const ogrenciNo = auth.session.refId;
  if (!ogrenciNo) {
    return NextResponse.json({ error: "Öğrenci numarası bulunamadı." }, { status: 400 });
  }

  try {
    const url = new URL(req.url);
    const paramId = url.searchParams.get("kayitId");
    let kayitId = paramId ? Number(paramId) : NaN;

    if (Number.isNaN(kayitId)) {
      const body = (await req.json().catch(() => null)) as { kayitId?: unknown } | null;
      kayitId = Number(body?.kayitId);
    }

    if (!Number.isInteger(kayitId) || kayitId <= 0) {
      return NextResponse.json({ error: "Geçersiz kayıt ID." }, { status: 400 });
    }

    const existing = await queryOne<{
      kayitid: number;
      derskodu: string;
      vizenotu: number | null;
      finalnotu: number | null;
      butnotu: number | null;
    }>(
      `SELECT dk.kayitid, dk.derskodu, s.vizenotu, s.finalnotu, s.butnotu
       FROM ders_kayit dk
       LEFT JOIN sinav_sonuc s ON dk.kayitid = s.kayitid
       WHERE dk.kayitid = $1 AND dk.ogrencino = $2`,
      [kayitId, ogrenciNo]
    );

    if (!existing) {
      return NextResponse.json({ error: "Ders kaydı bulunamadı." }, { status: 404 });
    }

    if (
      existing.vizenotu !== null ||
      existing.finalnotu !== null ||
      existing.butnotu !== null
    ) {
      return NextResponse.json(
        { error: "Not girilmiş bir ders bırakılamaz." },
        { status: 400 }
      );
    }

    await query(
      `DELETE FROM ders_kayit WHERE kayitid = $1 AND ogrencino = $2`,
      [kayitId, ogrenciNo]
    );

    return NextResponse.json({
      ok: true,
      message: `${existing.derskodu} dersi kaydınızdan bırakıldı.`,
    });
  } catch (err) {
    return handleDbError(err, "Ders bırakılırken hata oluştu.");
  }
}
