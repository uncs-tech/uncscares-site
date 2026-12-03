import { getSupabase } from "@/lib/supabase";
import { type SlideRow, rowToSlide } from "@/lib/slideshow-types";

/**
 * GET /api/slideshow
 * Public endpoint — returns published slides ordered by sort_order.
 * Used by the /holiday-party page to load the slideshow.
 */
export async function GET() {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("slideshow_slides")
      .select("*")
      .eq("is_draft", false)
      .order("sort_order", { ascending: true });

    if (error) throw error;

    const slides = (data as SlideRow[]).map(rowToSlide);

    return Response.json(slides, {
      headers: {
        /* WHY: No caching — the slideshow refreshes every 5 minutes and
           admin changes (new slides, reorders, edits) must appear immediately.
           The query is fast (<50ms for ~40 rows) so no caching needed. */
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch (err) {
    console.error("[slideshow] Failed to fetch slides:", err);
    return Response.json([], { status: 200 });
  }
}
