/**
 * GET/POST /api/slideshow/sync?slug=<slug>
 *
 * In-memory sync hub for multi-screen slideshows.
 * The "leader" screen auto-advances and POSTs its current index.
 * All other screens poll GET and follow the leader's index.
 *
 * WHY: Keyed by slideshow slug so multiple slideshows can sync
 * independently on different screen groups.
 */

import { NextRequest } from "next/server";

interface SyncState {
  index: number;
  total: number;
  updatedAt: number;
}

const DEFAULT_SLUG = "holiday-party-2026";

/* WHY: Map keyed by slug so each slideshow has independent sync state. */
const syncStates = new Map<string, SyncState>();

function getState(slug: string): SyncState {
  return syncStates.get(slug) || { index: 0, total: 0, updatedAt: 0 };
}

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug") || DEFAULT_SLUG;

  return Response.json(getState(slug), {
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const slug = request.nextUrl.searchParams.get("slug") || DEFAULT_SLUG;
    const body = await request.json();
    const index = typeof body.index === "number" ? body.index : 0;
    const total = typeof body.total === "number" ? body.total : 0;

    syncStates.set(slug, { index, total, updatedAt: Date.now() });

    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }
}
