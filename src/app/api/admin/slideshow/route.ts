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
 * GET /api/admin/slideshow
 * Returns ALL slides (including drafts) for the admin editor.
 */
export async function GET(request: NextRequest) {
  if (!isAllowed(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const slideshowId = request.nextUrl.searchParams.get("slideshow_id");
    if (!slideshowId) {
      return Response.json({ error: "slideshow_id is required" }, { status: 400 });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("slideshow_slides")
      .select("*")
      .eq("slideshow_id", slideshowId)
      .order("sort_order", { ascending: true });

    if (error) throw error;
    return Response.json(data);
  } catch (err) {
    console.error("[admin/slideshow] GET error:", err);
    return Response.json({ error: "Failed to fetch slides" }, { status: 500 });
  }
}

/**
 * POST /api/admin/slideshow
 * Create a new slide. Appends to the end of the sort order.
 * Body: { slide_type, data, is_draft? }
 */
export async function POST(request: NextRequest) {
  if (!isAllowed(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { slide_type, data, is_draft = true, slideshow_id } = body;

    if (!slide_type || !data || !slideshow_id) {
      return Response.json({ error: "slide_type, data, and slideshow_id are required" }, { status: 400 });
    }

    /* WHY: DB CHECK constraint only allows these 5 values. Collage slides
       are stored as "photo" with a photos[] array in data — the frontend
       remaps them via rowToSlide(). */
    const validTypes = ["title", "photo", "year", "flyer", "qr"];
    const dbType = slide_type === "collage" ? "photo" : slide_type;
    if (!validTypes.includes(dbType)) {
      return Response.json({ error: `Invalid slide_type. Must be one of: ${validTypes.join(", ")}, collage` }, { status: 400 });
    }

    const supabase = getSupabase();

    // Get max sort_order within this slideshow to append at end
    const { data: maxRow } = await supabase
      .from("slideshow_slides")
      .select("sort_order")
      .eq("slideshow_id", slideshow_id)
      .order("sort_order", { ascending: false })
      .limit(1)
      .single();

    const nextOrder = (maxRow?.sort_order ?? -1) + 1;

    const { data: created, error } = await supabase
      .from("slideshow_slides")
      .insert({ slide_type: dbType, data, is_draft, sort_order: nextOrder, slideshow_id })
      .select()
      .single();

    if (error) throw error;
    return Response.json(created, { status: 201 });
  } catch (err) {
    console.error("[admin/slideshow] POST error:", err);
    return Response.json({ error: "Failed to create slide" }, { status: 500 });
  }
}
