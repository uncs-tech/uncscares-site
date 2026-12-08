import { NextRequest } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { type SlideRow, rowToSlide } from "@/lib/slideshow-types";

/* WHY: Default slug ensures backward compatibility — existing URLs
   without ?slug= continue to show the original holiday party slideshow. */
const DEFAULT_SLUG = "holiday-party-2026";

/**
 * GET /api/slideshow?slug=<slug>
 * Public endpoint — returns published slides for a slideshow, ordered by sort_order.
 * Defaults to holiday-party-2026 if no slug is provided.
 */
export async function GET(request: NextRequest) {
  try {
    const slug = request.nextUrl.searchParams.get("slug") || DEFAULT_SLUG;
    const supabase = getSupabase();

    /* WHY: Look up the slideshow by slug to get its ID for the join. */
    const { data: show, error: showErr } = await supabase
      .from("slideshows")
      .select("id")
      .eq("slug", slug)
      .single();

    if (showErr || !show) {
      return Response.json([], { status: 200 });
    }

    const { data, error } = await supabase
      .from("slideshow_slides")
      .select("*")
      .eq("is_draft", false)
      .eq("slideshow_id", show.id)
      .order("sort_order", { ascending: true });

    if (error) throw error;

    /* WHY: Cache-busting on image URLs so browsers don't serve stale photos
       after the bulk images were replaced on disk. */
    const bust = `v=${Date.now()}`;
    const slides = (data as SlideRow[]).map(rowToSlide).map((slide) => {
      if ("src" in slide && typeof slide.src === "string" && slide.src) {
        return { ...slide, src: `${slide.src}?${bust}` };
      }
      if ("photos" in slide && Array.isArray(slide.photos)) {
        return { ...slide, photos: slide.photos.map((p: string) => p ? `${p}?${bust}` : p) };
      }
      return slide;
    });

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
