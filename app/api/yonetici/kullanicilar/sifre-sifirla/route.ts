import { NextResponse } from "next/server";
import { handleDbError, requireApiSession } from "@/lib/api-auth";
import { sha256 } from "@/lib/auth";
import { queryOne } from "@/lib/db";

export async function POST(req: Request) {
  const auth = await requireApiSession(
    ["Yonetici"],
    "Bu işlem için yalnızca Yönetici yetkilidir."
  );
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) as {
      kullaniciId?: unknown;
      yeniSifre?: unknown;
    } | null;

    const kullaniciId = Number(body?.kullaniciId);
    const yeniSifre =
      typeof body?.yeniSifre === "string" ? body.yeniSifre.trim() : "";

    if (!Number.isInteger(kullaniciId) || kullaniciId <= 0) {
      return NextResponse.json(
        { error: "Geçerli bir kullanıcı seçin." },
        { status: 400 }
      );
    }

    if (yeniSifre.length < 6) {
      return NextResponse.json(
        { error: "Yeni şifre en az 6 karakter olmalıdır." },
        { status: 400 }
      );
    }

    const sifreHash = sha256(yeniSifre);
    const updated = await queryOne<{
      kullaniciid: number;
      kullaniciadi: string;
      rol: string;
    }>(
      `UPDATE kullanici
       SET sifrehash = $1
       WHERE kullaniciid = $2
       RETURNING kullaniciid, kullaniciadi, rol`,
      [sifreHash, kullaniciId]
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Kullanıcı hesabı bulunamadı." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      kullaniciadi: updated.kullaniciadi,
      yeniSifre,
      message: `${updated.kullaniciadi} hesabının şifresi başarıyla sıfırlandı.`,
    });
  } catch (err) {
    return handleDbError(err, "Şifre sıfırlanırken hata oluştu.");
  }
}
