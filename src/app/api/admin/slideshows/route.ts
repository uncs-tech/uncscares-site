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
 * GET /api/admin/slideshows
 * Returns all slideshows with slide counts.
 */
export async function GET(request: NextRequest) {
  if (!isAllowed(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("slideshows")
      .select("*, slideshow_slides(count)")
      .order("created_at", { ascending: false });

    if (error) throw error;

    /* WHY: Supabase returns count as [{count: N}]. Flatten for the UI. */
    const result = (data || []).map((s) => ({
      ...s,
      slide_count: s.slideshow_slides?.[0]?.count ?? 0,
      slideshow_slides: undefined,
    }));

    return Response.json(result);
  } catch (err) {
    console.error("[admin/slideshows] GET error:", err);
    return Response.json({ error: "Failed to fetch slideshows" }, { status: 500 });
  }
}

/**
 * POST /api/admin/slideshows
 * Create a new slideshow. Body: { name, slug? }
 */
export async function POST(request: NextRequest) {
  if (!isAllowed(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return Response.json({ error: "name is required" }, { status: 400 });
    }

    /* WHY: Auto-generate slug from name if not provided. Lowercase,
       replace spaces/special chars with hyphens, collapse multiples. */
    const slug = (body.slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("slideshows")
      .insert({ name: name.trim(), slug })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return Response.json({ error: "A slideshow with that name already exists" }, { status: 409 });
      }
      throw error;
    }

    return Response.json(data, { status: 201 });
  } catch (err) {
    console.error("[admin/slideshows] POST error:", err);
    return Response.json({ error: "Failed to create slideshow" }, { status: 500 });
  }
}
