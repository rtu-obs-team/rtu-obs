import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { queryOne, withTransaction } from "@/lib/db";
import type { DersOgrencisi } from "@/lib/types";

export async function POST(req: Request) {
  const auth = await requireApiSession(["Akademisyen"]);
  if (!auth.ok) return auth.response;

  const sicilNo = auth.session.refId;
  if (!sicilNo) {
    return NextResponse.json(
      { error: "Sicil numarası bulunamadı." },
      { status: 400 }
    );
  }

  try {
    const body = (await req.json().catch(() => null)) as {
      dersKodu?: unknown;
      sonuclandir?: unknown;
    } | null;

    const dersKodu =
      typeof body?.dersKodu === "string" ? body.dersKodu.trim() : "";
    const sonuclandir =
      typeof body?.sonuclandir === "boolean" ? body.sonuclandir : null;

    if (!dersKodu || sonuclandir === null) {
      return NextResponse.json(
        { error: "dersKodu ve sonuclandir (true/false) alanları gereklidir." },
        { status: 400 }
      );
    }

    const teaches = await queryOne<{ ok: number }>(
      `SELECT 1 AS ok
       FROM ders_programi
       WHERE sicilno = $1 AND derskodu = $2
       LIMIT 1`,
      [sicilNo, dersKodu]
    );

    if (!teaches) {
      return NextResponse.json(
        { error: "Bu dersi sonuçlandırma yetkiniz bulunmamaktadır." },
        { status: 403 }
      );
    }

    const result = await withTransaction(async (client) => {
      const updateRes = await client.query<{ sonucid: number }>(
        `UPDATE sinav_sonuc s
         SET sonuclandirildi = $1,
             sonuclandirmatarihi = CASE WHEN $1 THEN CURRENT_TIMESTAMP ELSE NULL END
         FROM ders_kayit dk
         WHERE s.kayitid = dk.kayitid
           AND dk.derskodu = $2
         RETURNING s.sonucid`,
        [sonuclandir, dersKodu]
      );

      if ((updateRes.rowCount ?? 0) === 0) {
        return { kind: "empty" as const };
      }

      const rosterRes = await client.query<DersOgrencisi>(
        `SELECT
           dk.kayitid,
           o.ogrencino,
           o.ad,
           o.soyad,
           o.sinif,
           o.agno,
           b.bolumadi,
           dk.danismanonayi,
           s.vizenotu,
           s.finalnotu,
           s.butnotu,
           s.ortalama,
           s.harfnotu,
           s.durum,
           COALESCE(s.sonuclandirildi, FALSE) AS sonuclandirildi,
           s.sonuclandirmatarihi,
           COALESCE(dv.toplam_saat, 0)::INT AS devamsizliksaat
         FROM ders_kayit dk
         INNER JOIN ogrenci o ON dk.ogrencino = o.ogrencino
         INNER JOIN bolum b ON o.bolumkodu = b.bolumkodu
         LEFT JOIN sinav_sonuc s ON dk.kayitid = s.kayitid
         LEFT JOIN (
           SELECT kayitid, SUM(saatsayisi) AS toplam_saat
           FROM devamsizlik
           GROUP BY kayitid
         ) dv ON dv.kayitid = dk.kayitid
         WHERE dk.derskodu = $1
         ORDER BY o.ogrencino`,
        [dersKodu]
      );

      const ogrenciler = rosterRes.rows;
      const sonuclandirmatarihi =
        ogrenciler.find((o) => o.sonuclandirmatarihi)?.sonuclandirmatarihi ??
        null;

      return {
        kind: "ok" as const,
        ogrenciler,
        sonuclandirmatarihi,
      };
    });

    if (result.kind === "empty") {
      return NextResponse.json(
        {
          error:
            "Bu derse ait sonuçlandırılacak sınav notu kaydı henüz girilmemiş.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      sonuclandirildi: sonuclandir,
      sonuclandirmatarihi: result.sonuclandirmatarihi,
      ogrenciler: result.ogrenciler,
      message: sonuclandir
        ? `${dersKodu} dersi sonuçlandırıldı — Harf notları, geçme/kalma durumları ve öğrenci AGNO ortalamaları güncellendi.`
        : `${dersKodu} dersinin sonuçlandırması geri alındı — Harf notları temizlendi ve not girişi tekrar düzenlemeye açıldı.`,
    });
  } catch (err) {
    return handleDbError(err, "Ders sonuçlandırma işlemi sırasında hata oluştu.");
  }
}
