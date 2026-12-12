import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query, queryOne } from "@/lib/db";
import type { FakulteSatiri } from "@/lib/types";

export async function GET() {
  const auth = await requireApiSession(["Yonetici"]);
  if (!auth.ok) return auth.response;

  try {
    const rows = await query<FakulteSatiri>(
      `SELECT
         f.fakultekodu,
         f.fakulteadi,
         f.binakodu,
         COUNT(b.bolumkodu)::INT AS bolumsayisi
       FROM fakulte f
       LEFT JOIN bolum b ON f.fakultekodu = b.fakultekodu
       GROUP BY f.fakultekodu, f.fakulteadi, f.binakodu
       ORDER BY f.fakultekodu`
    );
    return NextResponse.json({ rows });
  } catch (err) {
    return handleDbError(err, "Fakülte listesi alınamadı.");
  }
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["Yonetici"]);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) as {
      fakulteAdi?: unknown;
      binaKodu?: unknown;
    } | null;

    const fakulteAdi =
      typeof body?.fakulteAdi === "string" ? body.fakulteAdi.trim() : "";
    const binaKodu =
      typeof body?.binaKodu === "string" && body.binaKodu.trim() !== ""
        ? body.binaKodu.trim()
        : null;

    if (fakulteAdi.length < 2) {
      return NextResponse.json(
        { error: "Fakülte adı en az 2 karakter olmalıdır." },
        { status: 400 }
      );
    }

    const row = await queryOne<{ fakultekodu: number; fakulteadi: string }>(
      `INSERT INTO fakulte (fakulteadi, binakodu)
       VALUES ($1, $2)
       RETURNING fakultekodu, fakulteadi`,
      [fakulteAdi, binaKodu]
    );

    return NextResponse.json(
      { ok: true, row, message: `${fakulteAdi} eklendi.` },
      { status: 201 }
    );
  } catch (err) {
    return handleDbError(err, "Fakülte eklenirken hata oluştu.");
  }
}
