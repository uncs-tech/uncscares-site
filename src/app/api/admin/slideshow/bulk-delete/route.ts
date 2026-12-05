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
 * POST /api/admin/slideshow/bulk-delete
 * Delete multiple slides by ID array.
 * Body: { ids: string[] }
 *
 * WHY: With 736 slides, deleting one at a time is impractical.
 * This lets the admin clean up large batches (e.g. all collage slides)
 * in a single request.
 */
export async function POST(request: NextRequest) {
  if (!isAllowed(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { ids } = await request.json();
    if (!Array.isArray(ids) || ids.length === 0) {
      return Response.json({ error: "ids array required" }, { status: 400 });
    }

    const supabase = getSupabase();

    /* WHY: Clean up Supabase Storage images before deleting rows.
       Fetch all slides first to find storage-hosted images. */
    const { data: slides } = await supabase
      .from("slideshow_slides")
      .select("id, data")
      .in("id", ids);

    if (slides) {
      const storagePaths: string[] = [];
      for (const slide of slides) {
        const d = slide.data as Record<string, unknown>;
        const srcs: string[] = [];
        if (typeof d.src === "string") srcs.push(d.src);
        if (Array.isArray(d.photos)) srcs.push(...(d.photos as string[]));
        for (const src of srcs) {
          if (typeof src === "string" && src.includes("supabase.co/storage")) {
            const match = src.match(/slideshow-images\/(.+)$/);
            if (match) storagePaths.push(match[1]);
          }
        }
      }
      if (storagePaths.length > 0) {
        await supabase.storage.from("slideshow-images").remove(storagePaths);
      }
    }

    const { error } = await supabase
      .from("slideshow_slides")
      .delete()
      .in("id", ids);

    if (error) throw error;
    return Response.json({ deleted: ids.length });
  } catch (err) {
    console.error("[admin/slideshow] bulk-delete error:", err);
    return Response.json({ error: "Failed to delete slides" }, { status: 500 });
  }
}
