import { NextRequest } from "next/server";
import { getSupabase } from "@/lib/supabase";

const ALLOWED_ORIGINS = [
  "https://uncscares.org",
  "http://localhost:3009",
  "http://localhost:3000",
  "http://localhost:3099",
];

/**
 * POST /api/admin/slideshow/publish
 * Publish all slides — sets is_draft = false on every slide.
 */
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin") || "";
  const referer = request.headers.get("referer") || "";
  const isAllowed = ALLOWED_ORIGINS.some((o) => origin.startsWith(o) || referer.startsWith(o));
  if (!isAllowed) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const slideshowId = body.slideshow_id;

    const supabase = getSupabase();

    let query = supabase
      .from("slideshow_slides")
      .update({ is_draft: false, updated_at: new Date().toISOString() })
      .eq("is_draft", true);

    if (slideshowId) query = query.eq("slideshow_id", slideshowId);

    const { error, count } = await query.select("id");

    if (error) throw error;

    return Response.json({ success: true, published: count ?? 0 });
  } catch (err) {
    console.error("[admin/slideshow] publish error:", err);
    return Response.json({ error: "Failed to publish slides" }, { status: 500 });
  }
}
