import { NextRequest } from "next/server";
import { getSupabase } from "@/lib/supabase";

const ALLOWED_ORIGINS = [
  "https://uncscares.org",
  "http://localhost:3009",
  "http://localhost:3000",
  "http://localhost:3099",
];

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * POST /api/admin/slideshow/upload
 * Upload an image to Supabase Storage.
 * Accepts FormData with a "file" field.
 * Returns { url } — the public URL of the uploaded image.
 */
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin") || "";
  const referer = request.headers.get("referer") || "";
  const isAllowed = ALLOWED_ORIGINS.some((o) => origin.startsWith(o) || referer.startsWith(o));
  if (!isAllowed) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return Response.json({ error: "No file provided" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return Response.json(
        { error: `Invalid file type. Allowed: ${ALLOWED_TYPES.join(", ")}` },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE) {
      return Response.json({ error: "File too large. Max 10MB." }, { status: 400 });
    }

    // Generate unique filename
    const ext = file.name.split(".").pop() || "jpg";
    const filename = `${crypto.randomUUID()}.${ext}`;

    const supabase = getSupabase();
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error } = await supabase.storage
      .from("slideshow-images")
      .upload(filename, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (error) throw error;

    // Get public URL
    const { data: urlData } = supabase.storage
      .from("slideshow-images")
      .getPublicUrl(filename);

    return Response.json({ url: urlData.publicUrl }, { status: 201 });
  } catch (err) {
    console.error("[admin/slideshow] upload error:", err);
    return Response.json({ error: "Failed to upload image" }, { status: 500 });
  }
}
