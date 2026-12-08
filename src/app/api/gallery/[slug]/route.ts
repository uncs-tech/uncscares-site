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

    /* WHY: Gallery photos come from actual event photos uploaded to a
       dedicated gallery_photos table — NOT from slideshow slides. The
       slideshow is a curated presentation; the gallery is for guests to
       browse and download real event photos. Until event photos are
       uploaded, this returns an empty array. */
    const { data: galleryPhotos, error } = await supabase
      .from("gallery_photos")
      .select("url")
      .eq("slideshow_id", show.id)
      .order("sort_order", { ascending: true });

    /* WHY: If gallery_photos table doesn't exist yet, return empty gracefully */
    const photos = (error || !galleryPhotos)
      ? []
      : galleryPhotos.map((p) => p.url);

    return Response.json({
      name: show.name,
      slug: show.slug,
      created_at: show.created_at,
      photos,
      slide_count: 0,
    }, {
      headers: { "Cache-Control": "public, max-age=60" },
    });
  } catch (err) {
    console.error("[gallery] GET error:", err);
    return Response.json({ error: "Failed to load gallery" }, { status: 500 });
  }
}
