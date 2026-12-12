import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query } from "@/lib/db";
import type { DevamsizlikDersOzeti, DevamsizlikKaydi } from "@/lib/types";

export async function GET() {
  const auth = await requireApiSession(["Ogrenci"]);
  if (!auth.ok) return auth.response;

  const ogrenciNo = auth.session.refId;
  if (!ogrenciNo) {
    return NextResponse.json({ error: "Öğrenci numarası bulunamadı." }, { status: 400 });
  }

  try {
    const kayitlar = await query<DevamsizlikKaydi>(
      `SELECT
         dv.devamsizlikid,
         dv.tarih,
         dv.saatsayisi,
         dv.raporlumu,
         d.derskodu,
         d.dersadi
       FROM devamsizlik dv
       INNER JOIN ders_kayit dk ON dv.kayitid = dk.kayitid
       INNER JOIN ders d ON dk.derskodu = d.derskodu
       WHERE dk.ogrencino = $1
       ORDER BY dv.tarih DESC, dv.devamsizlikid DESC`,
      [ogrenciNo]
    );

    const ozet = await query<DevamsizlikDersOzeti>(
      `SELECT
         d.derskodu,
         d.dersadi,
         COALESCE(SUM(dv.saatsayisi), 0)::INT AS toplamsaat,
         COALESCE(SUM(CASE WHEN dv.raporlumu THEN dv.saatsayisi ELSE 0 END), 0)::INT AS raporlusaat,
         COUNT(dv.devamsizlikid)::INT AS kayitsayisi
       FROM ders_kayit dk
       INNER JOIN ders d ON dk.derskodu = d.derskodu
       LEFT JOIN devamsizlik dv ON dv.kayitid = dk.kayitid
       WHERE dk.ogrencino = $1
       GROUP BY d.derskodu, d.dersadi
       ORDER BY toplamsaat DESC, d.derskodu`,
      [ogrenciNo]
    );

    return NextResponse.json({ kayitlar, ozet });
  } catch (err) {
    return handleDbError(err, "Devamsızlık kayıtları alınamadı.");
  }
}
