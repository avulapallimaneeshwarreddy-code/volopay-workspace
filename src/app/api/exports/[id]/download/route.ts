import { NextResponse } from "next/server";
import { getArtifactDownload } from "@/features/exports";
import { fail } from "@/lib/api";
import { getAuthContext } from "@/lib/auth/context";

const TYPES = {
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getAuthContext();
  if (!ctx) return fail("unauthenticated", "Sign in required");
  const res = await getArtifactDownload(ctx, (await params).id);
  if (!res.ok) return fail(res.error.code, res.error.message);
  return new NextResponse(Buffer.from(res.data.bytes), {
    headers: {
      "content-type": TYPES[res.data.format],
      "content-disposition": `attachment; filename="${res.data.name}"`,
      "cache-control": "private, no-store",
    },
  });
}
