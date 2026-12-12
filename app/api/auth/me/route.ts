import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";

export async function GET() {
  const auth = await requireApiSession();
  if (!auth.ok) return auth.response;

  const { uid, username, rol, displayName, refId } = auth.session;
  return NextResponse.json({
    user: { uid, username, rol, displayName, refId },
  });
}
