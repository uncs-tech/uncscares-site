/**
 * GET/POST /api/slideshow/sync
 *
 * In-memory sync hub for the holiday party slideshow.
 * The "leader" screen auto-advances and POSTs its current index.
 * All other screens poll GET and follow the leader's index.
 *
 * WHY: In-memory instead of Supabase table — this is a temporary
 * event feature for the holiday party. Single Next.js process in
 * production means module-level state persists across requests.
 * If the server restarts, the leader re-establishes within one
 * slide advance cycle (~8 seconds).
 */

interface SyncState {
  /** Current slide index the leader is showing */
  index: number;
  /** Total number of slides (so followers can validate) */
  total: number;
  /** Unix timestamp (ms) of last leader heartbeat */
  updatedAt: number;
}

/* WHY: Module-level state persists across requests in production
   (next start = single Node.js process). Safe for this use case. */
let syncState: SyncState = { index: 0, total: 0, updatedAt: 0 };

export async function GET() {
  return Response.json(syncState, {
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const index = typeof body.index === "number" ? body.index : 0;
    const total = typeof body.total === "number" ? body.total : 0;

    syncState = { index, total, updatedAt: Date.now() };

    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }
}
