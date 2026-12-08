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
 * PUT /api/admin/slideshows/[id]
 * Rename a slideshow. Body: { name }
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

    if (body.name) updates.name = body.name;
    if (body.slug) updates.slug = body.slug;

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("slideshows")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return Response.json(data);
  } catch (err) {
    console.error("[admin/slideshows] PUT error:", err);
    return Response.json({ error: "Failed to update slideshow" }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/slideshows/[id]
 * Delete a slideshow and all its slides.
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

    /* WHY: Delete slides first (FK constraint), then the slideshow. */
    const { error: slidesError } = await supabase
      .from("slideshow_slides")
      .delete()
      .eq("slideshow_id", id);

    if (slidesError) throw slidesError;

    const { error } = await supabase
      .from("slideshows")
      .delete()
      .eq("id", id);

    if (error) throw error;
    return Response.json({ success: true });
  } catch (err) {
    console.error("[admin/slideshows] DELETE error:", err);
    return Response.json({ error: "Failed to delete slideshow" }, { status: 500 });
  }
}
