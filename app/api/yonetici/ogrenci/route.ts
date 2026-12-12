import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { sha256 } from "@/lib/auth";
import { siteConfig } from "@/lib/config";
import { query, withTransaction } from "@/lib/db";
import type { OgrenciSatiri } from "@/lib/types";

export async function GET() {
  const auth = await requireApiSession(["Yonetici"]);
  if (!auth.ok) return auth.response;

  try {
    const rows = await query<OgrenciSatiri>(
      `SELECT
         o.ogrencino,
         o.ad,
         o.soyad,
         o.sinif,
         o.agno,
         o.dogumtarihi,
         o.kayittarihi,
         o.bolumkodu,
         o.bolumkodu AS bolumid,
         b.bolumadi,
         f.fakulteadi,
         k.kullaniciadi,
         k.aktifmi,
         COUNT(dk.kayitid)::INT AS derssayisi
       FROM ogrenci o
       INNER JOIN bolum b ON o.bolumkodu = b.bolumkodu
       INNER JOIN fakulte f ON b.fakultekodu = f.fakultekodu
       INNER JOIN kullanici k ON o.kullaniciid = k.kullaniciid
       LEFT JOIN ders_kayit dk ON o.ogrencino = dk.ogrencino
       GROUP BY
         o.ogrencino, o.ad, o.soyad, o.sinif, o.agno, o.dogumtarihi,
         o.kayittarihi, o.bolumkodu, b.bolumadi, f.fakulteadi, k.kullaniciadi, k.aktifmi
       ORDER BY o.ogrencino`
    );
    return NextResponse.json({ rows });
  } catch (err) {
    return handleDbError(err, "Öğrenci listesi alınamadı.");
  }
}

const ADVISOR_MAP: Record<string, string> = {
  "1-1": "orhanyaman",
  "1-2": "orhanyaman",
  "1-3": "orhanyaman",
  "1-4": "orhanyaman",
  "3-1": "meaydin",
  "3-2": "cbektas",
  "3-3": "tgulsen",
  "3-4": "eyilmaz",
  "2-1": "balatas",
  "2-2": "sakyol",
  "2-3": "irfankilic",
  "2-4": "fatihozyurt",
};

export async function POST(req: Request) {
  const auth = await requireApiSession(
    ["Yonetici"],
    "Bu işlem için yalnızca Yönetici yetkilidir."
  );
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) as {
      ogrenciNo?: unknown;
      ad?: unknown;
      soyad?: unknown;
      dogumTarihi?: unknown;
      kayitTarihi?: unknown;
      sinif?: unknown;
      bolumKodu?: unknown;
      sifre?: unknown;
      otomatikDersKaydi?: unknown;
    } | null;

    const ogrenciNo = Number(body?.ogrenciNo);
    const ad = typeof body?.ad === "string" ? body.ad.trim() : "";
    const soyad = typeof body?.soyad === "string" ? body.soyad.trim() : "";
    const dogumTarihi =
      typeof body?.dogumTarihi === "string" && body.dogumTarihi.trim() !== ""
        ? body.dogumTarihi.trim()
        : null;
    const kayitTarihi =
      typeof body?.kayitTarihi === "string" && body.kayitTarihi.trim() !== ""
        ? body.kayitTarihi.trim()
        : null;
    const sinif = Number(body?.sinif);
    const bolumKodu = Number(body?.bolumKodu);
    const rawSifre =
      typeof body?.sifre === "string" && body.sifre.trim() !== ""
        ? body.sifre.trim()
        : siteConfig.defaultStudentPassword;
    const otomatikDersKaydi =
      typeof body?.otomatikDersKaydi === "boolean" ? body.otomatikDersKaydi : true;

    if (!Number.isInteger(ogrenciNo) || ogrenciNo <= 0) {
      return NextResponse.json(
        { error: "Geçerli bir öğrenci numarası girin (tam sayı)." },
        { status: 400 }
      );
    }
    if (ad.length < 2 || soyad.length < 2) {
      return NextResponse.json(
        { error: "Öğrenci ad ve soyadı en az 2 karakter olmalıdır." },
        { status: 400 }
      );
    }
    if (!Number.isInteger(sinif) || sinif < 1 || sinif > 4) {
      return NextResponse.json(
        { error: "Sınıf 1 ile 4 arasında olmalıdır." },
        { status: 400 }
      );
    }
    if (!Number.isInteger(bolumKodu) || bolumKodu <= 0) {
      return NextResponse.json(
        { error: "Lütfen geçerli bir bölüm seçin." },
        { status: 400 }
      );
    }
    if (rawSifre.length < 4) {
      return NextResponse.json(
        { error: "İlk giriş şifresi en az 4 karakter olmalıdır." },
        { status: 400 }
      );
    }

    const sifreHash = sha256(rawSifre);

    const txResult = await withTransaction(async (client) => {
      const existing = await client.query<{ var_mi: number }>(
        `SELECT 1 AS var_mi
         FROM ogrenci
         WHERE ogrencino = $1
         UNION ALL
         SELECT 1 AS var_mi
         FROM kullanici
         WHERE kullaniciadi = $2
         LIMIT 1`,
        [ogrenciNo, String(ogrenciNo)]
      );

      if (existing.rows.length > 0) {
        return { conflict: true as const };
      }

      const userRes = await client.query<{ kullaniciid: number }>(
        `INSERT INTO kullanici (kullaniciadi, sifrehash, rol, aktifmi)
         VALUES ($1, $2, 'Ogrenci', TRUE)
         RETURNING kullaniciid`,
        [String(ogrenciNo), sifreHash]
      );

      const kullaniciId = userRes.rows[0].kullaniciid;

      const advisorUsername = ADVISOR_MAP[`${bolumKodu}-${sinif}`] ?? null;
      let danismanId: number | null = null;
      if (advisorUsername) {
        const advRes = await client.query<{ sicilno: number }>(
          `SELECT a.sicilno
           FROM akademisyen a
           INNER JOIN kullanici k ON k.kullaniciid = a.kullaniciid
           WHERE k.kullaniciadi = $1
           LIMIT 1`,
          [advisorUsername]
        );
        danismanId = advRes.rows[0]?.sicilno ?? null;
      }
      if (!danismanId) {
        const fallbackAdv = await client.query<{ sicilno: number }>(
          `SELECT sicilno FROM akademisyen WHERE bolumkodu = $1 ORDER BY sicilno LIMIT 1`,
          [bolumKodu]
        );
        danismanId = fallbackAdv.rows[0]?.sicilno ?? null;
      }

      await client.query(
        `INSERT INTO ogrenci
           (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid)
         VALUES
           ($1, $2, $3, $4, $5::DATE, COALESCE($6::DATE, CURRENT_DATE), $7, 0.00, $8, $9)`,
        [ogrenciNo, kullaniciId, ad, soyad, dogumTarihi, kayitTarihi, sinif, bolumKodu, danismanId]
      );

      let kaydedilenDersSayisi = 0;
      let toplamAkts = 0;

      if (otomatikDersKaydi) {
        const adayDersler = await client.query<{
          derskodu: string;
          akts: number;
          zorunlumu: boolean;
        }>(
          `SELECT derskodu, akts, zorunlumu
           FROM ders
           WHERE (bolumkodu = $1 OR ($1 = 1 AND derskodu IN ('MAT1161', 'MAT2171')))
             AND NOT ($1 = 3 AND derskodu IN ('MAT1161', 'MAT2171'))
             AND SUBSTRING(derskodu FROM '[0-9]')::INT = $2
             AND derskodu <> 'ABM4101'
           ORDER BY zorunlumu DESC, derskodu ASC`,
          [bolumKodu, sinif]
        );

        for (const ders of adayDersler.rows) {
          if (toplamAkts + ders.akts > 30) continue;
          const ins = await client.query<{ kayitid: number }>(
            `INSERT INTO ders_kayit (ogrencino, derskodu, danismanonayi)
             VALUES ($1, $2, TRUE)
             ON CONFLICT (ogrencino, derskodu) DO NOTHING
             RETURNING kayitid`,
            [ogrenciNo, ders.derskodu]
          );
          if (ins.rows.length > 0) {
            kaydedilenDersSayisi += 1;
            toplamAkts += ders.akts;
          }
        }
      }

      return {
        conflict: false as const,
        kaydedilenDersSayisi,
        toplamAkts,
      };
    });

    if (txResult.conflict) {
      return NextResponse.json(
        { error: "Bu öğrenci numarası sistemde zaten kayıtlı." },
        { status: 409 }
      );
    }

    const dersNotu =
      txResult.kaydedilenDersSayisi > 0
        ? ` ${txResult.kaydedilenDersSayisi} derse (${txResult.toplamAkts} AKTS) onaylı kayıt yapıldı.`
        : "";

    return NextResponse.json(
      {
        ok: true,
        ogrenciNo,
        sifre: rawSifre,
        kaydedilenDersSayisi: txResult.kaydedilenDersSayisi,
        toplamAkts: txResult.toplamAkts,
        message: `${ogrenciNo} (${ad} ${soyad}) oluşturuldu. Kullanıcı Adı: ${ogrenciNo} | Şifre: ${rawSifre}.${dersNotu}`,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleDbError(err, "Öğrenci eklenirken hata oluştu.");
  }
}
