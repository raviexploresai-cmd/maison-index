import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/guard";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Uploads a licensed image to the public storage bucket. Licence details are recorded separately. */
export async function POST(req: Request) {
  const a = await requireAdmin();
  if ("error" in a) return a.error;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file." }, { status: 400 });
  if (!TYPES[file.type]) return NextResponse.json({ error: "Use JPEG, PNG or WebP." }, { status: 400 });
  if (file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Maximum 8 MB." }, { status: 400 });
  const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${TYPES[file.type]}`;
  const { error } = await a.db.storage.from("licensed-images").upload(path, file, { contentType: file.type, upsert: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const { data } = a.db.storage.from("licensed-images").getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl });
}
