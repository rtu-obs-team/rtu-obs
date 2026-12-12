import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { query, queryOne } from "@/lib/db";
import type { BolumSatiri } from "@/lib/types";

export async function GET() {
  const auth = await requireApiSession(["Yonetici"]);
  if (!auth.ok) return auth.response;

  try {
    const rows = await query<BolumSatiri>(
      `SELECT
         b.bolumkodu,
         b.bolumadi,
         b.fakultekodu,
         f.fakulteadi,
         (SELECT COUNT(*)::INT FROM ogrenci o WHERE o.bolumkodu = b.bolumkodu) AS ogrencisayisi,
         (SELECT COUNT(*)::INT FROM akademisyen a WHERE a.bolumkodu = b.bolumkodu) AS akademisyensayisi,
         (SELECT COUNT(*)::INT FROM ders d WHERE d.bolumkodu = b.bolumkodu) AS derssayisi
       FROM bolum b
       INNER JOIN fakulte f ON b.fakultekodu = f.fakultekodu
       ORDER BY b.bolumkodu`
    );
    return NextResponse.json({ rows });
  } catch (err) {
    return handleDbError(err, "Bölüm listesi alınamadı.");
  }
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["Yonetici"]);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) as {
      bolumAdi?: unknown;
      fakulteKodu?: unknown;
    } | null;

    const bolumAdi =
      typeof body?.bolumAdi === "string" ? body.bolumAdi.trim() : "";
    const fakulteKodu = Number(body?.fakulteKodu);

    if (bolumAdi.length < 2) {
      return NextResponse.json(
        { error: "Bölüm adı en az 2 karakter olmalıdır." },
        { status: 400 }
      );
    }
    if (!Number.isInteger(fakulteKodu) || fakulteKodu <= 0) {
      return NextResponse.json(
        { error: "Lütfen geçerli bir fakülte seçin." },
        { status: 400 }
      );
    }

    const row = await queryOne<{ bolumkodu: number; bolumadi: string }>(
      `INSERT INTO bolum (bolumadi, fakultekodu)
       VALUES ($1, $2)
       RETURNING bolumkodu, bolumadi`,
      [bolumAdi, fakulteKodu]
    );

    return NextResponse.json(
      { ok: true, row, message: `${bolumAdi} bölümü eklendi.` },
      { status: 201 }
    );
  } catch (err) {
    return handleDbError(err, "Bölüm eklenirken hata oluştu.");
  }
}
