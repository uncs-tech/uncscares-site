import { NextRequest } from "next/server";
import { getSupabase } from "@/lib/supabase";

const ALLOWED_ORIGINS = [
  "https://uncscares.org",
  "http://localhost:3009",
  "http://localhost:3000",
  "http://localhost:3099",
];

function isAllowed(request: NextRequest): boolean {
  const origin = request.headers.get("origin") || "";
  const referer = request.headers.get("referer") || "";
  return ALLOWED_ORIGINS.some((o) => origin.startsWith(o) || referer.startsWith(o));
}

/**
 * GET /api/admin/gallery?slideshow_id=...
 * Returns all gallery_photos for a slideshow, ordered by sort_order.
 */
export async function GET(request: NextRequest) {
  if (!isAllowed(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const slideshowId = request.nextUrl.searchParams.get("slideshow_id");
  if (!slideshowId) {
    return Response.json({ error: "slideshow_id is required" }, { status: 400 });
  }

  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("gallery_photos")
      .select("*")
      .eq("slideshow_id", slideshowId)
      .order("sort_order", { ascending: true });

    if (error) throw error;
    return Response.json(data);
  } catch (err) {
    console.error("[admin/gallery] GET error:", err);
    return Response.json({ error: "Failed to fetch gallery photos" }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/gallery
 * Body: { ids: string[] }
 * Deletes gallery_photos by ID.
 */
export async function DELETE(request: NextRequest) {
  if (!isAllowed(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { ids } = await request.json();
    if (!Array.isArray(ids) || ids.length === 0) {
      return Response.json({ error: "ids array is required" }, { status: 400 });
    }

    const supabase = getSupabase();
    const { error } = await supabase
      .from("gallery_photos")
      .delete()
      .in("id", ids);

    if (error) throw error;
    return Response.json({ deleted: ids.length });
  } catch (err) {
    console.error("[admin/gallery] DELETE error:", err);
    return Response.json({ error: "Failed to delete photos" }, { status: 500 });
  }
}

/**
 * PUT /api/admin/gallery
 * Body: { ids: string[] }
 * Reorders gallery_photos — ids[0] gets sort_order=0, ids[1] gets sort_order=1, etc.
 */
export async function PUT(request: NextRequest) {
  if (!isAllowed(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { ids } = await request.json();
    if (!Array.isArray(ids) || ids.length === 0) {
      return Response.json({ error: "ids array is required" }, { status: 400 });
    }

    const supabase = getSupabase();

    /* WHY: Batch update sort_order for each photo. Supabase doesn't support
       bulk positional updates, so we do them sequentially. 94 photos is fine. */
    for (let i = 0; i < ids.length; i++) {
      const { error } = await supabase
        .from("gallery_photos")
        .update({ sort_order: i })
        .eq("id", ids[i]);
      if (error) throw error;
    }

    return Response.json({ reordered: ids.length });
  } catch (err) {
    console.error("[admin/gallery] PUT error:", err);
    return Response.json({ error: "Failed to reorder photos" }, { status: 500 });
  }
}
