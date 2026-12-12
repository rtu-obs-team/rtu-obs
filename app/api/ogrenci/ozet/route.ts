import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { queryOne } from "@/lib/db";
import type {
  DanismanBilgi,
  HarfNotu,
  OgrenciIstatistik,
  OgrenciProfil,
} from "@/lib/types";

export async function GET() {
  const auth = await requireApiSession(["Ogrenci"]);
  if (!auth.ok) return auth.response;

  const ogrenciNo = auth.session.refId;
  if (!ogrenciNo) {
    return NextResponse.json(
      { error: "Öğrenci numarası oturumda bulunamadı." },
      { status: 400 }
    );
  }

  try {
    const profil = await queryOne<OgrenciProfil & { bolumkodu: number }>(
      `SELECT
         o.ogrencino,
         o.ad,
         o.soyad,
         o.sinif,
         o.agno,
         o.kayittarihi,
         o.dogumtarihi,
         o.bolumkodu,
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
    );

    if (!profil) {
      return NextResponse.json(
        { error: "Öğrenci profili bulunamadı." },
        { status: 404 }
      );
    }

    const istatistik = await queryOne<
      OgrenciIstatistik & { onaybekleyen: number; onayliders: number }
    >(
      `SELECT
         COUNT(*)::INT AS toplamders,
         COALESCE(SUM(akts), 0)::INT AS toplamakts,
         COALESCE(SUM(CASE WHEN durum = 'Geçti' THEN akts ELSE 0 END), 0)::INT AS kazanilanakts,
         COALESCE(SUM(CASE WHEN durum = 'Geçti' THEN 1 ELSE 0 END), 0)::INT AS gecilen,
         COALESCE(SUM(CASE WHEN durum = 'Kaldı' THEN 1 ELSE 0 END), 0)::INT AS kalan,
         COALESCE(SUM(CASE WHEN durum IS NULL THEN 1 ELSE 0 END), 0)::INT AS bekleyen,
         COALESCE(SUM(CASE WHEN danismanonayi = FALSE THEN 1 ELSE 0 END), 0)::INT AS onaybekleyen,
         COALESCE(SUM(CASE WHEN danismanonayi = TRUE THEN 1 ELSE 0 END), 0)::INT AS onayliders
       FROM vw_ogrencitranskript
       WHERE ogrencino = $1`,
      [ogrenciNo]
    );

    const devamsizlik = await queryOne<{
      toplam: number;
      raporlu: number;
      raporsuz: number;
    }>(
      `SELECT
         COALESCE(SUM(dv.saatsayisi), 0)::INT AS toplam,
         COALESCE(SUM(CASE WHEN dv.raporlumu THEN dv.saatsayisi ELSE 0 END), 0)::INT AS raporlu,
         COALESCE(SUM(CASE WHEN NOT dv.raporlumu THEN dv.saatsayisi ELSE 0 END), 0)::INT AS raporsuz
       FROM devamsizlik dv
       INNER JOIN ders_kayit dk ON dv.kayitid = dk.kayitid
       WHERE dk.ogrencino = $1`,
      [ogrenciNo]
    );

    let danisman = await queryOne<DanismanBilgi>(
      `SELECT
         a.sicilno,
         a.unvan || ' ' || a.ad || ' ' || a.soyad AS adsoyad,
         a.kurumsaleposta,
         b.bolumadi,
         a.brans
       FROM ogrenci o
       INNER JOIN akademisyen a ON a.sicilno = o.danismanid
       INNER JOIN bolum b ON a.bolumkodu = b.bolumkodu
       WHERE o.ogrencino = $1`,
      [ogrenciNo]
    );

    if (!danisman) {
      danisman = await queryOne<DanismanBilgi>(
        `SELECT
           a.sicilno,
           a.unvan || ' ' || a.ad || ' ' || a.soyad AS adsoyad,
           a.kurumsaleposta,
           b.bolumadi,
           a.brans
         FROM akademisyen a
         INNER JOIN bolum b ON a.bolumkodu = b.bolumkodu
         WHERE a.bolumkodu = $1
         ORDER BY a.sicilno
         LIMIT 1`,
        [profil.bolumkodu]
      );
    }

    const enYuksekDers = await queryOne<{
      derskodu: string;
      dersadi: string;
      ortalama: number;
      harfnotu: HarfNotu | null;
    }>(
      `SELECT derskodu, dersadi, ortalama, harfnotu
       FROM vw_ogrencitranskript
       WHERE ogrencino = $1 AND ortalama IS NOT NULL
       ORDER BY ortalama DESC, derskodu ASC
       LIMIT 1`,
      [ogrenciNo]
    );

    return NextResponse.json({
      profil: {
        ogrencino: profil.ogrencino,
        ad: profil.ad,
        soyad: profil.soyad,
        sinif: profil.sinif,
        agno: profil.agno,
        kayittarihi: profil.kayittarihi,
        dogumtarihi: profil.dogumtarihi,
        bolumadi: profil.bolumadi,
        fakulteadi: profil.fakulteadi,
        kullaniciadi: profil.kullaniciadi,
        aktifmi: profil.aktifmi,
      },
      istatistik: {
        toplamders: istatistik?.toplamders ?? 0,
        toplamakts: istatistik?.toplamakts ?? 0,
        kazanilanakts: istatistik?.kazanilanakts ?? 0,
        gecilen: istatistik?.gecilen ?? 0,
        kalan: istatistik?.kalan ?? 0,
        bekleyen: istatistik?.bekleyen ?? 0,
      },
      devamsizlik: devamsizlik ?? { toplam: 0, raporlu: 0, raporsuz: 0 },
      onayBekleyen: istatistik?.onaybekleyen ?? 0,
      onayliDers: istatistik?.onayliders ?? 0,
      danisman,
      enYuksekDers,
    });
  } catch (err) {
    return handleDbError(err, "Öğrenci özet bilgileri alınamadı.");
  }
}
