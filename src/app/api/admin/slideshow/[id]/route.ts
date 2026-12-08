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
 * PUT /api/admin/slideshow/[id]
 * Update a slide's type, data, sort_order, or draft status.
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isAllowed(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };

    if (body.slide_type !== undefined) updates.slide_type = body.slide_type;
    if (body.data !== undefined) updates.data = body.data;
    if (body.sort_order !== undefined) updates.sort_order = body.sort_order;
    if (body.is_draft !== undefined) updates.is_draft = body.is_draft;

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("slideshow_slides")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    if (!data) return Response.json({ error: "Slide not found" }, { status: 404 });

    return Response.json(data);
  } catch (err) {
    console.error("[admin/slideshow] PUT error:", err);
    return Response.json({ error: "Failed to update slide" }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/slideshow/[id]
 * Delete a slide. Also removes its image from Supabase Storage if applicable.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isAllowed(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const supabase = getSupabase();

    // Fetch the slide first to check for storage images
    const { data: slide } = await supabase
      .from("slideshow_slides")
      .select("data")
      .eq("id", id)
      .single();

    // Delete from Supabase Storage if the image is hosted there
    if (slide?.data) {
      const srcs: string[] = [];
      const d = slide.data as Record<string, unknown>;
      if (typeof d.src === "string") srcs.push(d.src);
      if (Array.isArray(d.photos)) srcs.push(...(d.photos as string[]));

      for (const src of srcs) {
        if (typeof src === "string" && src.includes("supabase.co/storage")) {
          // Extract path after /slideshow-images/
          const match = src.match(/slideshow-images\/(.+)$/);
          if (match) {
            await supabase.storage.from("slideshow-images").remove([match[1]]);
          }
        }
      }
    }

    const { error } = await supabase
      .from("slideshow_slides")
      .delete()
      .eq("id", id);

    if (error) throw error;
    return Response.json({ success: true });
  } catch (err) {
    console.error("[admin/slideshow] DELETE error:", err);
    return Response.json({ error: "Failed to delete slide" }, { status: 500 });
  }
}
