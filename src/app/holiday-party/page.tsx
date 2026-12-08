"use client";

import { Suspense, useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { type Slide, DEFAULT_DURATION_MS, C } from "@/lib/slideshow-types";
import { TitleCard, PhotoCard, YearCard, FlyerCard, QrCard, CollageCard } from "@/components/slideshow/SlideRenderers";

/* WHY: Mode can be passed as a prop from dedicated route pages (/leader, /sync)
   so devices don't need to type query params. Falls back to search params
   for backward compatibility with ?sync and ?sync&leader URLs. */
export type SlideshowMode = "standalone" | "leader" | "follower";

/* WHY: 5-minute refresh interval so admin changes (new slides, reorders,
   deletions) appear on the TV without anyone touching it. */
const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

/* WHY: 500ms poll interval gives near-instant sync between screens while
   keeping server load negligible (~2 req/s per screen, single-row response). */
const SYNC_POLL_MS = 500;

/* WHY: If the leader hasn't sent a heartbeat in 15 seconds, followers
   revert to standalone auto-advance so the slideshow never freezes. */
const LEADER_TIMEOUT_MS = 15_000;

/* ---------- Hardcoded fallback slides ---------- */
/* WHY: If the API is unreachable (DB down, first deploy before seeding),
   the slideshow still runs at the party with this static set. */
const FALLBACK_SLIDES: Slide[] = [
  {
    type: "title",
    label: "UNCS Cares Foundation • Est. 2002",
    heading: "Happy Holidays",
    subheading: "Putting Joy in Motion, One Bike at a Time.",
  },
  {
    type: "title",
    label: "UNCS • Est. 2002 • 25th Anniversary",
    heading: "Have a Cheerful\nHoliday Season!",
    subheading: "Love, the UNCS Family",
  },
];

/* WHY: Shared loading spinner used by all slideshow entry points */
function SlideshowLoading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: C.frostWhite }}>
      <div className="text-center">
        <div className="w-10 h-10 border-4 rounded-full animate-spin mx-auto mb-4"
          style={{ borderColor: C.iceSilver, borderTopColor: C.deepBlue }} />
        <p className="text-sm uppercase tracking-[0.3em] font-semibold" style={{ color: C.silverText }}>Loading</p>
      </div>
    </div>
  );
}

/* WHY: Suspense boundary required by Next.js 16 when using useSearchParams()
   in a page that may be statically prerendered. */
export default function HolidayPartyPage() {
  return (
    <Suspense fallback={<SlideshowLoading />}>
      <HolidayPartySlideshow />
    </Suspense>
  );
}

/* WHY: Exported so /leader and /sync pages can render the slideshow
   with a fixed mode prop, avoiding query-param issues on TVs/tablets. */
export function HolidayPartySlideshowWithMode({ mode }: { mode: SlideshowMode }) {
  return (
    <Suspense fallback={<SlideshowLoading />}>
      <HolidayPartySlideshow forceMode={mode} />
    </Suspense>
  );
}

function HolidayPartySlideshow({ forceMode }: { forceMode?: SlideshowMode }) {
  const searchParams = useSearchParams();
  /* WHY: URL params control sync behavior:
     - No params: standalone mode (original behavior, backward compatible)
     - ?sync: follower mode (polls leader's index)
     - ?sync&leader: leader mode (auto-advances + broadcasts index)
     forceMode overrides search params when set by /leader or /sync pages. */
  const mode: SlideshowMode = forceMode ?? (
    searchParams.has("sync")
      ? (searchParams.has("leader") ? "leader" : "follower")
      : "standalone"
  );
  const isSyncEnabled = mode === "leader" || mode === "follower";
  const isLeader = mode === "leader";

  /* WHY: ?show=<slug> selects which slideshow to display.
     Defaults to holiday-party-2026 for backward compatibility. */
  const showSlug = searchParams.get("show") || "holiday-party-2026";

  const [slides, setSlides] = useState<Slide[]>([]);
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncActive, setSyncActive] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const slidesRef = useRef<Slide[]>([]);

  /* Keep ref in sync for use in intervals/callbacks */
  useEffect(() => { slidesRef.current = slides; }, [slides]);

  /* ---------- Fetch slides ---------- */
  const fetchSlides = useCallback(async () => {
    try {
      const res = await fetch(`/api/slideshow?slug=${showSlug}&_t=${Date.now()}`);
      if (!res.ok) throw new Error(String(res.status));
      const data: Slide[] = await res.json();
      if (data.length > 0) {
        setSlides(data);
      }
    } catch {
      setSlides((prev) => (prev.length > 0 ? prev : FALLBACK_SLIDES));
    } finally {
      setLoading(false);
    }
  }, [showSlug]);

  /* Initial fetch */
  useEffect(() => { fetchSlides(); }, [fetchSlides]);

  /* Periodic slide data refresh */
  useEffect(() => {
    const interval = setInterval(fetchSlides, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchSlides]);

  /* ---------- Wake Lock ---------- */
  useEffect(() => {
    async function acquireWakeLock() {
      try {
        if ("wakeLock" in navigator) {
          wakeLockRef.current = await navigator.wakeLock.request("screen");
        }
      } catch {
        /* Wake Lock denied — slideshow still runs, screen may dim */
      }
    }

    acquireWakeLock();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        acquireWakeLock();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      wakeLockRef.current?.release();
    };
  }, []);

  /* ---------- Navigation ---------- */
  const next = useCallback(() => {
    setCurrent((prev) => (prev + 1) % slidesRef.current.length);
  }, []);

  const prev = useCallback(() => {
    setCurrent((prev) => (prev - 1 + slidesRef.current.length) % slidesRef.current.length);
  }, []);

  /* ---------- Leader: broadcast index after each advance ---------- */
  const broadcastIndex = useCallback(async (index: number) => {
    if (!isSyncEnabled || !isLeader) return;
    try {
      await fetch(`/api/slideshow/sync?slug=${showSlug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ index, total: slidesRef.current.length }),
      });
    } catch {
      /* Silent fail — followers will revert to standalone after timeout */
    }
  }, [isSyncEnabled, isLeader, showSlug]);

  /* Leader broadcasts whenever current changes */
  useEffect(() => {
    if (isSyncEnabled && isLeader && slides.length > 0) {
      broadcastIndex(current);
    }
  }, [current, isSyncEnabled, isLeader, slides.length, broadcastIndex]);

  /* ---------- Follower: poll sync endpoint ---------- */
  useEffect(() => {
    if (!isSyncEnabled || isLeader) return;

    const poll = async () => {
      try {
        const res = await fetch(`/api/slideshow/sync?slug=${showSlug}&_t=${Date.now()}`);
        if (!res.ok) return;
        const state = await res.json();

        const isLeaderAlive = Date.now() - state.updatedAt < LEADER_TIMEOUT_MS;
        setSyncActive(isLeaderAlive);

        if (isLeaderAlive && typeof state.index === "number") {
          setCurrent(state.index);
        }
      } catch {
        setSyncActive(false);
      }
    };

    poll();
    const interval = setInterval(poll, SYNC_POLL_MS);
    return () => clearInterval(interval);
  }, [isSyncEnabled, isLeader, showSlug]);

  /* ---------- Auto-advance timer ---------- */
  /* WHY: Leader always auto-advances. Standalone always auto-advances.
     Followers only auto-advance if the leader is offline (timeout). */
  const shouldAutoAdvance =
    !isPaused &&
    slides.length > 0 &&
    (!isSyncEnabled || isLeader || !syncActive);

  useEffect(() => {
    if (!shouldAutoAdvance) return;
    /* WHY: Type-based defaults so collages linger longer (12s) for a
       ~38-min loop. Per-slide durationMs in DB still overrides if set. */
    const duration = slides[current]?.durationMs || (
      slides[current]?.type === "collage" ? 12000 :
      slides[current]?.type === "flyer" ? 20000 :
      (slides[current]?.type === "title" || slides[current]?.type === "year" || slides[current]?.type === "qr") ? 10000 :
      DEFAULT_DURATION_MS
    );
    const timer = setTimeout(next, duration);
    return () => clearTimeout(timer);
  }, [shouldAutoAdvance, current, next, slides]);

  /* Keyboard controls */
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
      if (e.key === "p") setIsPaused((p) => !p);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [next, prev]);

  /* ---------- Loading state ---------- */
  if (loading || slides.length === 0) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{ background: C.frostWhite }}
      >
        <div className="text-center">
          <div
            className="w-10 h-10 border-4 rounded-full animate-spin mx-auto mb-4"
            style={{ borderColor: C.iceSilver, borderTopColor: C.deepBlue }}
          />
          <p className="text-sm uppercase tracking-[0.3em] font-semibold" style={{ color: C.silverText }}>
            Loading
          </p>
        </div>
      </div>
    );
  }

  const slide = slides[current];

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      onClick={next}
      style={{ cursor: "none", background: C.frostWhite }}
    >
      {/* Progress bar */}
      <div className="absolute top-0 left-0 right-0 h-1 z-50" style={{ background: C.iceSilver }}>
        <div
          className="h-full transition-all duration-500"
          style={{
            width: `${((current + 1) / slides.length) * 100}%`,
            background: `linear-gradient(90deg, ${C.deepBlue}, ${C.brightBlue})`,
          }}
        />
      </div>

      <div key={current} style={{ animation: "fadeIn 0.8s ease-out" }} className="absolute inset-0">
        {slide.type === "title" && <TitleCard slide={slide} />}
        {slide.type === "photo" && <PhotoCard slide={slide} />}
        {slide.type === "year" && <YearCard slide={slide} />}
        {slide.type === "flyer" && <FlyerCard slide={slide} />}
        {slide.type === "qr" && <QrCard slide={slide} />}
        {slide.type === "collage" && <CollageCard slide={slide} />}
      </div>

      {/* Bottom status bar */}
      <div className="absolute bottom-6 right-8 z-50 text-sm font-medium tracking-wider" style={{ color: C.silverText }}>
        {current + 1} / {slides.length}
      </div>
      {isPaused && (
        <div className="absolute bottom-6 left-8 z-50 text-sm font-medium tracking-wider" style={{ color: C.silverText }}>
          PAUSED
        </div>
      )}
      {/* WHY: Sync mode indicator — visible only during setup so the team
         can confirm which screen is the leader and which are following. */}
      {isSyncEnabled && (
        <div className="absolute top-4 right-4 z-50 flex items-center gap-2 opacity-0 hover:opacity-100 transition-opacity duration-300">
          <div
            className="w-2 h-2 rounded-full"
            style={{ background: isLeader ? "#22c55e" : syncActive ? "#3b82f6" : "#ef4444" }}
          />
          <span className="text-[10px] font-medium uppercase tracking-widest" style={{ color: C.silverText }}>
            {isLeader ? "Leader" : syncActive ? "Synced" : "Standalone"}
          </span>
        </div>
      )}
    </div>
  );
}
