import { NextResponse } from "next/server";
import { getSignedDownload, readSignedFile } from "@/features/knowledge";
import { fail, ok } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  const { id } = await params;
  const token = new URL(req.url).searchParams.get("token");
  if (!token) {
    const res = await getSignedDownload(ctx, id);
    return res.ok ? ok(res.data) : fail(res.error.code, res.error.message);
  }
  const file = await readSignedFile(ctx, id, token);
  if (!file.ok) return fail(file.error.code, file.error.message);
  return new NextResponse(Buffer.from(file.data.bytes), {
    headers: {
      "content-type": file.data.contentType,
      "content-disposition": `attachment; filename="${file.data.name.replace(/[^\w.-]/g, "_")}"`,
      "cache-control": "private, no-store",
    },
  });
}
