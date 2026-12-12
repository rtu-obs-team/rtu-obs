import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query, queryOne } from "@/lib/db";
import type { OgrenciProfil, TranskriptSatiri } from "@/lib/types";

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
      query<TranskriptSatiri>(
        `SELECT
           ogrencino,
           adsoyad,
           bolumadi,
           agno,
           kayitid,
           danismanonayi,
           derskodu,
           dersadi,
           kredi,
           akts,
           vizenotu,
           finalnotu,
           butnotu,
           ortalama,
           harfnotu,
           durum,
           sonuclandirildi,
           sonuclandirmatarihi
         FROM vw_ogrencitranskript
         WHERE ogrencino = $1
         ORDER BY derskodu`,
        [ogrenciNo]
      ),
    ]);

    return NextResponse.json({ profil, rows });
  } catch (err) {
    return handleDbError(err, "Transkript bilgileri alınamadı.");
  }
}
