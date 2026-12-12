import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query, queryOne } from "@/lib/db";
import type {
  AkademisyenDersi,
  AkademisyenProfil,
  ProgramSatiri,
} from "@/lib/types";

export async function GET() {
  const auth = await requireApiSession(["Akademisyen"]);
  if (!auth.ok) return auth.response;

  const sicilNo = auth.session.refId;
  if (!sicilNo) {
    return NextResponse.json(
      { error: "Akademisyen sicil numarası bulunamadı." },
      { status: 400 }
    );
  }

  try {
    const profil = await queryOne<AkademisyenProfil>(
      `SELECT
         a.sicilno,
         a.unvan,
         a.ad,
         a.soyad,
         a.kurumsaleposta,
         a.brans,
         a.bolumkodu,
         b.bolumadi
       FROM akademisyen a
       INNER JOIN bolum b ON a.bolumkodu = b.bolumkodu
       WHERE a.sicilno = $1`,
      [sicilNo]
    );

    if (!profil) {
      return NextResponse.json(
        { error: "Akademisyen profili bulunamadı." },
        { status: 404 }
      );
    }

    const dersler = await query<AkademisyenDersi>(
      `SELECT
         d.derskodu,
         d.dersadi,
         d.kredi,
         d.akts,
         d.zorunlumu,
         COUNT(DISTINCT dp.programid)::INT AS oturumsayisi,
         COUNT(DISTINCT dk.kayitid)::INT AS ogrencisayisi,
         STRING_AGG(DISTINCT dp.derslikkodu, ', ' ORDER BY dp.derslikkodu) AS derslikler
       FROM ders_programi dp
       INNER JOIN ders d ON dp.derskodu = d.derskodu
       LEFT JOIN ders_kayit dk ON dk.derskodu = d.derskodu
       WHERE dp.sicilno = $1
       GROUP BY d.derskodu, d.dersadi, d.kredi, d.akts, d.zorunlumu
       ORDER BY d.derskodu`,
      [sicilNo]
    );

    const program = await query<ProgramSatiri>(
      `SELECT
         v.programid,
         v.akademikyil,
         v.donem,
         v.gun,
         TO_CHAR(v.baslangicsaati, 'HH24:MI') AS baslangic,
         TO_CHAR(v.bitissaati, 'HH24:MI') AS bitis,
         v.derskodu,
         v.dersadi,
         v.sicilno,
         v.ogretimelemani,
         v.derslikkodu,
         CASE
           WHEN v.derslikkodu ILIKE '%Lab%' THEN 'Lab'
           ELSE 'Teorik'
         END AS dersturu
       FROM vw_haftalikdersprogrami v
       WHERE v.sicilno = $1
       ORDER BY
         CASE v.gun
           WHEN 'Pazartesi' THEN 1
           WHEN 'Salı' THEN 2
           WHEN 'Çarşamba' THEN 3
           WHEN 'Perşembe' THEN 4
           WHEN 'Cuma' THEN 5
           ELSE 6
         END,
         v.baslangicsaati`,
      [sicilNo]
    );

    return NextResponse.json({ profil, dersler, program });
  } catch (err) {
    return handleDbError(err, "Akademisyen ders bilgileri alınamadı.");
  }
}
