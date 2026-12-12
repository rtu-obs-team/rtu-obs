import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query, queryOne } from "@/lib/db";
import type { KullaniciSatiri } from "@/lib/types";

export async function GET() {
  const auth = await requireApiSession(["Yonetici"]);
  if (!auth.ok) return auth.response;

  try {
    const rows = await query<KullaniciSatiri>(
      `SELECT
         k.kullaniciid,
         k.kullaniciadi,
         k.rol,
         k.aktifmi,
         COALESCE(
           NULLIF(TRIM(o.ad || ' ' || o.soyad), ''),
           NULLIF(TRIM(a.unvan || ' ' || a.ad || ' ' || a.soyad), ''),
           'Öğrenci İşleri (Sistem Yöneticisi)'
         ) AS adsoyad,
         COALESCE(o.ogrencino::TEXT, a.sicilno::TEXT) AS referansno,
         CASE
           WHEN k.rol = 'Yonetici' OR k.kullaniciadi = 'ortak.hoca' THEN NULL
           ELSE b.bolumkodu
         END AS bolumid,
         CASE
           WHEN k.rol = 'Yonetici' OR k.kullaniciadi = 'ortak.hoca' THEN 'Ortak Dersler / Yönetim'
           ELSE COALESCE(b.bolumadi, 'Ortak Dersler / Yönetim')
         END AS bolumadi,
         CASE
           WHEN k.rol = 'Yonetici' THEN 'Rektörlük / Öğrenci İşleri'
           WHEN k.kullaniciadi = 'ortak.hoca' THEN 'Rektörlük / Ortak Dersler'
           ELSE COALESCE(f.fakulteadi, 'Rektörlük / Öğrenci İşleri')
         END AS fakulteadi
       FROM kullanici k
       LEFT JOIN ogrenci o ON k.kullaniciid = o.kullaniciid
       LEFT JOIN akademisyen a ON k.kullaniciid = a.kullaniciid
       LEFT JOIN bolum b ON b.bolumkodu = COALESCE(o.bolumkodu, a.bolumkodu)
       LEFT JOIN fakulte f ON f.fakultekodu = b.fakultekodu
       ORDER BY
         CASE k.rol
           WHEN 'Yonetici' THEN 1
           WHEN 'Akademisyen' THEN 2
           ELSE 3
         END,
         k.kullaniciid`
    );

    return NextResponse.json({ rows, currentUid: auth.session.uid });
  } catch (err) {
    return handleDbError(err, "Kullanıcı listesi alınamadı.");
  }
}

export async function PATCH(req: Request) {
  const auth = await requireApiSession(["Yonetici"]);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) as {
      kullaniciId?: unknown;
    } | null;

    const kullaniciId = Number(body?.kullaniciId);
    if (!Number.isInteger(kullaniciId) || kullaniciId <= 0) {
      return NextResponse.json({ error: "Geçersiz kullanıcı ID." }, { status: 400 });
    }

    if (kullaniciId === auth.session.uid) {
      return NextResponse.json(
        { error: "Kendi aktif yönetici hesabınızı pasif yapamazsınız." },
        { status: 400 }
      );
    }

    const updated = await queryOne<{
      kullaniciid: number;
      kullaniciadi: string;
      aktifmi: boolean;
    }>(
      `UPDATE kullanici
       SET aktifmi = NOT aktifmi
       WHERE kullaniciid = $1
       RETURNING kullaniciid, kullaniciadi, aktifmi`,
      [kullaniciId]
    );

    if (!updated) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı." }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      user: updated,
      message: `${updated.kullaniciadi} hesabı ${updated.aktifmi ? "Aktif" : "Pasif"} durumuna getirildi.`,
    });
  } catch (err) {
    return handleDbError(err, "Kullanıcı durumu güncellenemedi.");
  }
}
