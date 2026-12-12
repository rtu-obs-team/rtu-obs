import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query, queryOne } from "@/lib/db";
import type {
  AgnoSirasi,
  DersBasariOzeti,
  GenelSayilar,
  HarfDagilimi,
} from "@/lib/types";

export async function GET() {
  const auth = await requireApiSession(["Yonetici"]);
  if (!auth.ok) return auth.response;

  try {
    const sayilar = await queryOne<GenelSayilar>(
      `SELECT
         (SELECT COUNT(*)::INT FROM ogrenci) AS ogrenci,
         (SELECT COUNT(*)::INT FROM akademisyen) AS akademisyen,
         (SELECT COUNT(*)::INT FROM ders) AS ders,
         (SELECT COUNT(*)::INT FROM fakulte) AS fakulte,
         (SELECT COUNT(*)::INT FROM bolum) AS bolum,
         (SELECT COUNT(*)::INT FROM kullanici WHERE aktifmi = TRUE) AS aktifkullanici,
         (SELECT COUNT(*)::INT FROM kullanici WHERE aktifmi = FALSE) AS pasifkullanici,
         (SELECT COUNT(*)::INT FROM ders_kayit WHERE danismanonayi = FALSE) AS bekleyenonay`
    );

    const dersler = await query<DersBasariOzeti>(
      `SELECT
         v.derskodu,
         v.dersadi,
         v.kredi,
         v.akts,
         v.kayitliogrenci::INT AS kayitliogrenci,
         v.sinifortalamasi,
         COALESCE(v.gecensayisi, 0)::INT AS gecensayisi,
         COALESCE(v.kalansayisi, 0)::INT AS kalansayisi,
         d.bolumkodu AS bolumid,
         b.bolumadi,
         f.fakulteadi
       FROM vw_dersbasariozeti v
       INNER JOIN ders d ON d.derskodu = v.derskodu
       INNER JOIN bolum b ON d.bolumkodu = b.bolumkodu
       INNER JOIN fakulte f ON b.fakultekodu = f.fakultekodu
       ORDER BY v.derskodu`
    );

    const agno = await query<AgnoSirasi>(
      `SELECT
         ROW_NUMBER() OVER (ORDER BY o.agno DESC, o.ogrencino ASC)::INT AS sira,
         o.ogrencino,
         o.ad,
         o.soyad,
         o.sinif,
         o.agno,
         o.bolumkodu AS bolumid,
         b.bolumadi,
         f.fakulteadi
       FROM ogrenci o
       INNER JOIN bolum b ON o.bolumkodu = b.bolumkodu
       INNER JOIN fakulte f ON b.fakultekodu = f.fakultekodu
       ORDER BY o.agno DESC, o.ogrencino ASC`
    );

    const harfler = await query<HarfDagilimi>(
      `SELECT
         harfnotu,
         COUNT(*)::INT AS adet
       FROM sinav_sonuc
       WHERE harfnotu IS NOT NULL
       GROUP BY harfnotu
       ORDER BY CASE harfnotu
         WHEN 'AA' THEN 1
         WHEN 'BA' THEN 2
         WHEN 'BB' THEN 3
         WHEN 'CB' THEN 4
         WHEN 'CC' THEN 5
         WHEN 'DC' THEN 6
         WHEN 'DD' THEN 7
         WHEN 'FD' THEN 8
         WHEN 'FF' THEN 9
         ELSE 10
       END`
    );

    return NextResponse.json({
      sayilar,
      dersler,
      agno,
      harfler,
    });
  } catch (err) {
    return handleDbError(err, "Yönetici rapor verileri alınamadı.");
  }
}
