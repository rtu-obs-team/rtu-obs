import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query, queryOne } from "@/lib/db";
import type { OgrenciProfil, ProgramSatiri } from "@/lib/types";

export async function GET() {
  const auth = await requireApiSession(["Ogrenci"]);
  if (!auth.ok) return auth.response;

  const ogrenciNo = auth.session.refId;
  if (!ogrenciNo) {
    return NextResponse.json({ error: "Öğrenci numarası bulunamadı." }, { status: 400 });
  }

  try {
    const [profil, rows] = await Promise.all([
      queryOne<OgrenciProfil>(
        `SELECT
           o.ogrencino,
           o.ad,
           o.soyad,
           o.sinif,
           o.agno,
           o.kayittarihi,
           o.dogumtarihi,
           b.bolumadi,
           f.fakulteadi,
           k.kullaniciadi,
           k.aktifmi
         FROM ogrenci o
         INNER JOIN bolum b ON o.bolumkodu = b.bolumkodu
         INNER JOIN fakulte f ON b.fakultekodu = f.fakultekodu
         INNER JOIN kullanici k ON o.kullaniciid = k.kullaniciid
         WHERE o.ogrencino = $1`,
        [ogrenciNo]
      ),
      // ABM için Şube 2 ve ortak/seçmeli/uzaktan oturumlar (Şb.1 hariç);
      // diğer tüm bölümlerde öğrencinin kayıtlı derslerinin tüm oturumları
      query<ProgramSatiri>(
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
             WHEN v.derslikkodu ILIKE '%Lab%' OR v.derslikkodu ILIKE '%Lb.%' THEN 'Lab'
             ELSE 'Teorik'
           END AS dersturu
         FROM vw_haftalikdersprogrami v
         INNER JOIN ders_kayit dk ON dk.derskodu = v.derskodu
         INNER JOIN ogrenci o ON o.ogrencino = dk.ogrencino
         WHERE dk.ogrencino = $1
           AND (o.bolumkodu <> 1 OR v.derslikkodu NOT ILIKE '%Şb.1%')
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
        [ogrenciNo]
      ),
    ]);

    return NextResponse.json({ profil, rows });
  } catch (err) {
    return handleDbError(err, "Haftalık ders programı alınamadı.");
  }
}
