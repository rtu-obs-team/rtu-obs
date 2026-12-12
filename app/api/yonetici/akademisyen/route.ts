import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query } from "@/lib/db";
import type { AkademisyenSatiri } from "@/lib/types";

export async function GET() {
  const auth = await requireApiSession(["Yonetici"]);
  if (!auth.ok) return auth.response;

  try {
    const rows = await query<AkademisyenSatiri>(
      `SELECT
         a.sicilno,
         a.unvan,
         a.ad,
         a.soyad,
         a.kurumsaleposta,
         a.brans,
         k.kullaniciadi,
         k.aktifmi,
         CASE
           WHEN k.kullaniciadi = 'ortak.hoca' THEN NULL
           ELSE a.bolumkodu
         END AS bolumid,
         CASE
           WHEN k.kullaniciadi = 'ortak.hoca' THEN 'Ortak Dersler / Yönetim'
           ELSE b.bolumadi
         END AS bolumadi,
         CASE
           WHEN k.kullaniciadi = 'ortak.hoca' THEN 'Rektörlük / Ortak Dersler'
           ELSE f.fakulteadi
         END AS fakulteadi,
         COUNT(DISTINCT dp.derskodu)::INT AS derssayisi
       FROM akademisyen a
       INNER JOIN kullanici k ON a.kullaniciid = k.kullaniciid
       INNER JOIN bolum b ON a.bolumkodu = b.bolumkodu
       INNER JOIN fakulte f ON b.fakultekodu = f.fakultekodu
       LEFT JOIN ders_programi dp ON dp.sicilno = a.sicilno
       GROUP BY
         a.sicilno, a.unvan, a.ad, a.soyad, a.kurumsaleposta, a.brans,
         k.kullaniciadi, k.aktifmi, a.bolumkodu, b.bolumadi, f.fakulteadi
       ORDER BY a.sicilno`
    );

    return NextResponse.json({ rows });
  } catch (err) {
    return handleDbError(err, "Akademisyen listesi alınamadı.");
  }
}
