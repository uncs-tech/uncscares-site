import { NextRequest } from "next/server";
import { getSupabase } from "@/lib/supabase";

/**
 * GET /api/gallery/[slug]
 * Public endpoint — returns all unique photo URLs and metadata for a gallery.
 * Extracts photos from the slideshow's slides (src and photos[] fields).
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const supabase = getSupabase();

    /* Look up slideshow by slug */
    const { data: show, error: showErr } = await supabase
      .from("slideshows")
      .select("id, name, slug, created_at")
      .eq("slug", slug)
      .single();

    if (showErr || !show) {
      return Response.json({ error: "Gallery not found" }, { status: 404 });
    }

    /* Get all published slides for this slideshow */
    const { data: slides, error } = await supabase
      .from("slideshow_slides")
      .select("slide_type, data")
      .eq("slideshow_id", show.id)
      .eq("is_draft", false)
      .order("sort_order", { ascending: true });

    if (error) throw error;

    /* Extract all unique photo URLs from slides */
    const photoSet = new Set<string>();
    for (const slide of slides || []) {
      const d = slide.data as Record<string, unknown>;
      if (typeof d.src === "string" && d.src && !d.src.includes("qr")) {
        photoSet.add(d.src);
      }
      if (Array.isArray(d.photos)) {
        for (const p of d.photos) {
          if (typeof p === "string" && p) photoSet.add(p);
        }
      }
    }

    /* WHY: Cache-busting param forces browsers to re-fetch photos even if
       old versions are cached (30-day nginx static rule). Uses the slideshow's
       updated_at timestamp so the bust changes when slides are modified. */
    const bust = `v=${Date.now()}`;
    const photos = Array.from(photoSet).map((p) => `${p}?${bust}`);

    return Response.json({
      name: show.name,
      slug: show.slug,
      created_at: show.created_at,
      photos,
      slide_count: slides?.length ?? 0,
    }, {
      headers: { "Cache-Control": "public, max-age=60" },
    });
  } catch (err) {
    console.error("[gallery] GET error:", err);
    return Response.json({ error: "Failed to load gallery" }, { status: 500 });
  }
}
