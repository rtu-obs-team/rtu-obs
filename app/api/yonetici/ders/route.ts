import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query, queryOne } from "@/lib/db";
import type { DersSatiri } from "@/lib/types";

export async function GET() {
  const auth = await requireApiSession(["Yonetici"]);
  if (!auth.ok) return auth.response;

  try {
    const rows = await query<DersSatiri>(
      `SELECT
         d.derskodu,
         d.dersadi,
         d.kredi,
         d.akts,
         d.zorunlumu,
         d.bolumkodu,
         d.bolumkodu AS bolumid,
         b.bolumadi,
         f.fakulteadi,
         COUNT(dk.kayitid)::INT AS kayitsayisi
       FROM ders d
       INNER JOIN bolum b ON d.bolumkodu = b.bolumkodu
       INNER JOIN fakulte f ON b.fakultekodu = f.fakultekodu
       LEFT JOIN ders_kayit dk ON d.derskodu = dk.derskodu
       GROUP BY d.derskodu, d.dersadi, d.kredi, d.akts, d.zorunlumu, d.bolumkodu, b.bolumadi, f.fakulteadi
       ORDER BY d.derskodu`
    );
    return NextResponse.json({ rows });
  } catch (err) {
    return handleDbError(err, "Ders listesi alınamadı.");
  }
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["Yonetici"]);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) as {
      dersKodu?: unknown;
      dersAdi?: unknown;
      kredi?: unknown;
      akts?: unknown;
      zorunluMu?: unknown;
      bolumKodu?: unknown;
    } | null;

    const dersKodu =
      typeof body?.dersKodu === "string"
        ? body.dersKodu.trim().toUpperCase()
        : "";
    const dersAdi =
      typeof body?.dersAdi === "string" ? body.dersAdi.trim() : "";
    const kredi = Number(body?.kredi);
    const akts = Number(body?.akts);
    const zorunluMu = Boolean(body?.zorunluMu ?? true);
    const bolumKodu = Number(body?.bolumKodu);

    if (!dersKodu || dersKodu.length > 10) {
      return NextResponse.json(
        { error: "Ders kodu 1-10 karakter arasında olmalıdır." },
        { status: 400 }
      );
    }
    if (dersAdi.length < 2) {
      return NextResponse.json(
        { error: "Ders adı en az 2 karakter olmalıdır." },
        { status: 400 }
      );
    }
    if (!Number.isInteger(kredi) || kredi <= 0 || !Number.isInteger(akts) || akts <= 0) {
      return NextResponse.json(
        { error: "Kredi ve AKTS sıfırdan büyük tam sayı olmalıdır." },
        { status: 400 }
      );
    }
    if (!Number.isInteger(bolumKodu) || bolumKodu <= 0) {
      return NextResponse.json(
        { error: "Geçerli bir bölüm seçin." },
        { status: 400 }
      );
    }

    const row = await queryOne<{ derskodu: string; dersadi: string }>(
      `INSERT INTO ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING derskodu, dersadi`,
      [dersKodu, dersAdi, kredi, akts, zorunluMu, bolumKodu]
    );

    return NextResponse.json(
      { ok: true, row, message: `${dersKodu} — ${dersAdi} dersi eklendi.` },
      { status: 201 }
    );
  } catch (err) {
    return handleDbError(err, "Ders eklenirken hata oluştu.");
  }
}
