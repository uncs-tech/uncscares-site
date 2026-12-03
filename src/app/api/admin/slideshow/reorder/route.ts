import { NextRequest } from "next/server";
import { getSupabase } from "@/lib/supabase";

const ALLOWED_ORIGINS = [
  "https://uncscares.org",
  "http://localhost:3009",
  "http://localhost:3000",
  "http://localhost:3099",
];

/**
 * PUT /api/admin/slideshow/reorder
 * Batch update sort_order for all slides.
 * Body: { ids: string[] } — ordered array of slide IDs
 */
export async function PUT(request: NextRequest) {
  const origin = request.headers.get("origin") || "";
  const referer = request.headers.get("referer") || "";
  const isAllowed = ALLOWED_ORIGINS.some((o) => origin.startsWith(o) || referer.startsWith(o));
  if (!isAllowed) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { ids } = await request.json();

    if (!Array.isArray(ids) || ids.length === 0) {
      return Response.json({ error: "ids array is required" }, { status: 400 });
    }

    const supabase = getSupabase();

    // Update each slide's sort_order to match its position in the array
    const updates = ids.map((id: string, index: number) =>
      supabase
        .from("slideshow_slides")
        .update({ sort_order: index, updated_at: new Date().toISOString() })
        .eq("id", id)
    );

    await Promise.all(updates);

    return Response.json({ success: true, count: ids.length });
  } catch (err) {
    console.error("[admin/slideshow] reorder error:", err);
    return Response.json({ error: "Failed to reorder slides" }, { status: 500 });
  }
}
