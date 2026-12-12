import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query, queryOne, withTransaction } from "@/lib/db";
import type { DersOgrencisi, Durum, HarfNotu } from "@/lib/types";

function parseNullableScore(val: unknown): { ok: true; value: number | null } | { ok: false } {
  if (val === null || val === undefined || val === "") {
    return { ok: true, value: null };
  }
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    return { ok: false };
  }
  return { ok: true, value: Math.round(num * 100) / 100 };
}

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
        { error: "Bu ders için not görüntüleme yetkiniz bulunmamaktadır." },
        { status: 403 }
      );
    }

    const ogrenciler = await query<DersOgrencisi>(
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

    const anySonuclandirildi = ogrenciler.some((o) => o.sonuclandirildi);
    const sonuclandirmatarihi =
      ogrenciler.find((o) => o.sonuclandirmatarihi)?.sonuclandirmatarihi ?? null;

    return NextResponse.json({
      ogrenciler,
      dersDurumu: {
        sonuclandirildi: anySonuclandirildi,
        sonuclandirmatarihi,
      },
    });
  } catch (err) {
    return handleDbError(err, "Ders öğrenci listesi alınamadı.");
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
      vizeNotu?: unknown;
      finalNotu?: unknown;
      butNotu?: unknown;
    } | null;

    const kayitId = Number(body?.kayitId);
    if (!Number.isInteger(kayitId) || kayitId <= 0) {
      return NextResponse.json({ error: "Geçersiz kayıt ID." }, { status: 400 });
    }

    const vizeParsed = parseNullableScore(body?.vizeNotu);
    const finalParsed = parseNullableScore(body?.finalNotu);
    const butParsed = parseNullableScore(body?.butNotu);

    if (!vizeParsed.ok || !finalParsed.ok || !butParsed.ok) {
      return NextResponse.json(
        { error: "Notlar 0 ile 100 arasında geçerli sayılar olmalıdır." },
        { status: 400 }
      );
    }

    const result = await withTransaction(async (client) => {
      const kayitRes = await client.query<{
        kayitid: number;
        ogrencino: number;
        adsoyad: string;
        agno: number;
      }>(
        `SELECT
           dk.kayitid,
           o.ogrencino,
           o.ad || ' ' || o.soyad AS adsoyad,
           o.agno
         FROM ders_kayit dk
         INNER JOIN ogrenci o ON dk.ogrencino = o.ogrencino
         WHERE dk.kayitid = $1
           AND EXISTS (
             SELECT 1 FROM ders_programi dp
             WHERE dp.derskodu = dk.derskodu AND dp.sicilno = $2
           )`,
        [kayitId, sicilNo]
      );

      const kayit = kayitRes.rows[0];
      if (!kayit) {
        return { kind: "forbidden" as const };
      }

      const prevRes = await client.query<{
        ortalama: number | null;
        harfnotu: HarfNotu | null;
        durum: Durum | null;
        sonuclandirildi: boolean;
      }>(
        `SELECT ortalama, harfnotu, durum, sonuclandirildi
         FROM sinav_sonuc
         WHERE kayitid = $1`,
        [kayitId]
      );

      const prev = prevRes.rows[0] ?? null;
      if (prev?.sonuclandirildi) {
        return { kind: "locked" as const };
      }

      const islem = prev ? ("UPDATE" as const) : ("INSERT" as const);

      if (prev) {
        await client.query(
          `UPDATE sinav_sonuc
           SET vizenotu = $1, finalnotu = $2, butnotu = $3, sonuclandirildi = FALSE
           WHERE kayitid = $4`,
          [vizeParsed.value, finalParsed.value, butParsed.value, kayitId]
        );
      } else {
        await client.query(
          `INSERT INTO sinav_sonuc (kayitid, vizenotu, finalnotu, butnotu, sonuclandirildi)
           VALUES ($1, $2, $3, $4, FALSE)`,
          [kayitId, vizeParsed.value, finalParsed.value, butParsed.value]
        );
      }

      const afterRes = await client.query<{
        vizenotu: number | null;
        finalnotu: number | null;
        butnotu: number | null;
        ortalama: number | null;
        harfnotu: HarfNotu | null;
        durum: Durum | null;
        sonuclandirildi: boolean;
        agno: number;
      }>(
        `SELECT
           s.vizenotu,
           s.finalnotu,
           s.butnotu,
           s.ortalama,
           s.harfnotu,
           s.durum,
           s.sonuclandirildi,
           o.agno
         FROM ders_kayit dk
         INNER JOIN ogrenci o ON dk.ogrencino = o.ogrencino
         INNER JOIN sinav_sonuc s ON dk.kayitid = s.kayitid
         WHERE dk.kayitid = $1`,
        [kayitId]
      );

      const sonra = afterRes.rows[0];

      return {
        kind: "ok" as const,
        data: {
          kayitid: kayit.kayitid,
          ogrencino: kayit.ogrencino,
          adsoyad: kayit.adsoyad,
          islem,
          once: {
            ortalama: prev?.ortalama ?? null,
            harfnotu: prev?.harfnotu ?? null,
            durum: prev?.durum ?? null,
            agno: kayit.agno,
          },
          sonra,
        },
      };
    });

    if (result.kind === "forbidden") {
      return NextResponse.json(
        { error: "Bu kayıt üzerinde not düzenleme yetkiniz yok." },
        { status: 403 }
      );
    }

    if (result.kind === "locked") {
      return NextResponse.json(
        {
          error:
            "Bu ders sonuçlandırıldığı için notlar kilitlidir. Düzenlemek için önce 'Sonuçlandırmayı Geri Al' butonunu kullanın.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      message:
        "Not taslak olarak kaydedildi ve sayısal ortalama güncellendi. Harf notlarının ilan edilmesi için 'Dersi Sonuçlandır' butonunu kullanın.",
      sonuc: result.data,
    });
  } catch (err) {
    return handleDbError(err, "Not kaydedilirken hata oluştu.");
  }
}
