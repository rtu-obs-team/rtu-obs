import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query, queryOne } from "@/lib/db";
import type { DersDevamsizlikKaydi } from "@/lib/types";

export async function GET(req: Request) {
  const auth = await requireApiSession(["Akademisyen"]);
  if (!auth.ok) return auth.response;

  const sicilNo = auth.session.refId;
  if (!sicilNo) {
    return NextResponse.json({ error: "Sicil numarası bulunamadı." }, { status: 400 });
  }

  const url = new URL(req.url);
  const dersKodu = (url.searchParams.get("dersKodu") ?? "").trim();
  if (!dersKodu) {
    return NextResponse.json({ error: "dersKodu parametresi gereklidir." }, { status: 400 });
  }

  try {
    const teaches = await queryOne<{ ok: number }>(
      `SELECT 1 AS ok FROM ders_programi WHERE sicilno = $1 AND derskodu = $2 LIMIT 1`,
      [sicilNo, dersKodu]
    );
    if (!teaches) {
      return NextResponse.json(
        { error: "Bu dersin devamsızlık kayıtlarını görme yetkiniz yok." },
        { status: 403 }
      );
    }

    const ogrenciler = await query<{
      kayitid: number;
      ogrencino: number;
      ad: string;
      soyad: string;
    }>(
      `SELECT dk.kayitid, o.ogrencino, o.ad, o.soyad
       FROM ders_kayit dk
       INNER JOIN ogrenci o ON dk.ogrencino = o.ogrencino
       WHERE dk.derskodu = $1
       ORDER BY o.ogrencino`,
      [dersKodu]
    );

    const kayitlar = await query<DersDevamsizlikKaydi>(
      `SELECT
         dv.devamsizlikid,
         dv.tarih,
         dv.saatsayisi,
         dv.raporlumu,
         o.ogrencino,
         o.ad,
         o.soyad
       FROM devamsizlik dv
       INNER JOIN ders_kayit dk ON dv.kayitid = dk.kayitid
       INNER JOIN ogrenci o ON dk.ogrencino = o.ogrencino
       WHERE dk.derskodu = $1
       ORDER BY dv.tarih DESC, dv.devamsizlikid DESC`,
      [dersKodu]
    );

    return NextResponse.json({ ogrenciler, kayitlar });
  } catch (err) {
    return handleDbError(err, "Devamsızlık kayıtları alınamadı.");
  }
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["Akademisyen"]);
  if (!auth.ok) return auth.response;

  const sicilNo = auth.session.refId;
  if (!sicilNo) {
    return NextResponse.json({ error: "Sicil numarası bulunamadı." }, { status: 400 });
  }

  try {
    const body = (await req.json().catch(() => null)) as {
      kayitId?: unknown;
      tarih?: unknown;
      saatSayisi?: unknown;
      raporluMu?: unknown;
    } | null;

    const kayitId = Number(body?.kayitId);
    const tarih = typeof body?.tarih === "string" ? body.tarih.trim() : "";
    const saatSayisi = Number(body?.saatSayisi);
    const raporluMu = false;

    if (!Number.isInteger(kayitId) || kayitId <= 0) {
      return NextResponse.json({ error: "Lütfen bir öğrenci seçin." }, { status: 400 });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih)) {
      return NextResponse.json({ error: "Geçerli bir tarih seçin." }, { status: 400 });
    }
    if (!Number.isInteger(saatSayisi) || saatSayisi < 1 || saatSayisi > 24) {
      return NextResponse.json(
        { error: "Saat sayısı 1 ile 24 arasında bir tam sayı olmalıdır." },
        { status: 400 }
      );
    }

    const allowed = await queryOne<{ ok: number }>(
      `SELECT 1 AS ok
       FROM ders_kayit dk
       INNER JOIN ders_programi dp ON dp.derskodu = dk.derskodu
       WHERE dk.kayitid = $1 AND dp.sicilno = $2
       LIMIT 1`,
      [kayitId, sicilNo]
    );

    if (!allowed) {
      return NextResponse.json(
        { error: "Bu öğrenciye devamsızlık işleme yetkiniz yok." },
        { status: 403 }
      );
    }

    const inserted = await queryOne<{ devamsizlikid: number }>(
      `INSERT INTO devamsizlik (kayitid, tarih, saatsayisi, raporlumu)
       VALUES ($1, $2::DATE, $3, $4)
       RETURNING devamsizlikid`,
      [kayitId, tarih, saatSayisi, raporluMu]
    );

    return NextResponse.json(
      {
        ok: true,
        devamsizlikid: inserted?.devamsizlikid,
        message: "Devamsızlık kaydı başarıyla eklendi.",
      },
      { status: 201 }
    );
  } catch (err) {
    return handleDbError(err, "Devamsızlık kaydedilirken hata oluştu.");
  }
}
