"use client";

import {
  C,
  type TitleSlide,
  type PhotoSlide,
  type YearSlide,
  type FlyerSlide,
  type QrSlide,
  type CollageSlide,
} from "@/lib/slideshow-types";

/* ---------- Snowflakes overlay ---------- */
/* WHY: CSS-only snowflakes — no JS, no dependencies. 12 flakes at different
   speeds/sizes create a natural drift. Renders on title, QR, and year slides. */
function Snowflakes() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-10">
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} className="snowflake">&#10052;</span>
      ))}
    </div>
  );
}

/* ---------- Branding footer ---------- */
/* WHY: "Powered by DIVA AI" on every slide
   per Jerry's directive — this year's event is branded DIVA AI everywhere. */
function SlideBranding({ variant = "light" }: { variant?: "light" | "dark" }) {
  const opacity = variant === "light" ? "opacity-40" : "opacity-60";
  return (
    <div className={`absolute bottom-8 left-0 right-0 flex items-center justify-center gap-4 z-20 ${opacity}`}>
      <span className="text-xs font-medium tracking-widest uppercase" style={{ color: variant === "light" ? C.silverText : "#ffffff" }}>
        Powered by
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={variant === "light" ? "/images/logo/diva-ai.png" : "/images/logo/diva-ai-white.png"}
        alt="DIVA AI"
        className="h-7"
      />
    </div>
  );
}

export function TitleCard({ slide }: { slide: TitleSlide }) {
  return (
    <div
      className="h-full flex flex-col items-center justify-center px-12 text-center relative"
      style={{ background: `linear-gradient(180deg, ${C.white} 0%, ${C.iceSilver} 100%)` }}
    >
      <Snowflakes />
      {slide.label && (
        <p className="text-xs uppercase tracking-[0.4em] font-semibold mb-8 z-20 relative" style={{ color: C.brightBlue }}>
          {slide.label}
        </p>
      )}
      <h1
        className="text-5xl sm:text-6xl lg:text-8xl font-bold leading-[1.05] whitespace-pre-line z-20 relative"
        style={{ color: C.deepBlue }}
      >
        {slide.heading}
      </h1>
      {slide.subheading && (
        <p className="mt-8 text-xl sm:text-2xl font-medium leading-relaxed whitespace-pre-line z-20 relative" style={{ color: C.silverText }}>
          {slide.subheading}
        </p>
      )}
      <SlideBranding variant="light" />
    </div>
  );
}

export function PhotoCard({ slide }: { slide: PhotoSlide }) {
  /* WHY: Photos with headings get a subtle text overlay. Photos without headings
     (standalone photo slides) show the image full-screen with just a soft vignette.
     object-contain prevents face cropping on wide lobby screens. */
  const hasText = !!(slide.heading || slide.subheading);

  return (
    <div className="relative h-full" style={{ background: "#0a1535" }}>
      {slide.src ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={slide.src}
          alt=""
          className={`absolute inset-0 w-full h-full ${hasText ? "object-cover object-top" : "object-contain"}`}
          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-white/30 text-sm">No image set</span>
        </div>
      )}
      {/* Uniform soft vignette — not heavy on one side */}
      <div
        className="absolute inset-0"
        style={{
          background: hasText
            ? "radial-gradient(ellipse at center, rgba(26,43,107,0.15) 40%, rgba(26,43,107,0.5) 100%)"
            : "radial-gradient(ellipse at center, transparent 50%, rgba(10,21,53,0.6) 100%)",
        }}
      />
      <Snowflakes />
      {hasText && (
        <div className="absolute bottom-16 left-0 right-0 text-center px-12 z-20">
          {slide.heading && (
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-[1.1] whitespace-pre-line text-white drop-shadow-lg">
              {slide.heading}
            </h1>
          )}
          {slide.subheading && (
            <p className="mt-4 text-base sm:text-lg font-medium leading-relaxed whitespace-pre-line drop-shadow-md" style={{ color: C.iceSilver }}>
              {slide.subheading}
            </p>
          )}
        </div>
      )}
      <SlideBranding variant="dark" />
    </div>
  );
}

export function YearCard({ slide }: { slide: YearSlide }) {
  return (
    <div className="h-full flex relative" style={{ background: C.frostWhite }}>
      <Snowflakes />
      {/* Left panel — year + caption (z-30 to stay above photos) */}
      <div className="w-[35%] flex flex-col justify-center px-12 sm:px-16 z-30 shrink-0 relative">
        <p className="text-xs uppercase tracking-[0.4em] font-semibold mb-4" style={{ color: C.brightBlue }}>
          Through the Years
        </p>
        <h1 className="text-[100px] sm:text-[140px] font-bold leading-none" style={{ color: C.deepBlue }}>
          {slide.year}
        </h1>
        <p className="mt-4 text-xl font-normal" style={{ color: C.silverText }}>
          {slide.caption}
        </p>
      </div>
      {/* Right panel — photo grid (z-10, behind text) */}
      <div className="w-[65%] flex flex-col gap-3 p-3 pt-8 pb-20 z-10">
        <div className="flex-[2] relative overflow-hidden rounded-lg min-h-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.photos[0]} alt={`UNCS ${slide.year}`} className="absolute inset-0 w-full h-full object-cover" />
        </div>
        <div className="flex-1 flex gap-3 min-h-0">
          <div className="flex-1 relative overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={slide.photos[1] || slide.photos[0]} alt={`UNCS ${slide.year}`} className="absolute inset-0 w-full h-full object-cover" />
          </div>
          <div className="flex-1 relative overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={slide.photos[2] || slide.photos[0]} alt={`UNCS ${slide.year}`} className="absolute inset-0 w-full h-full object-cover" />
          </div>
        </div>
      </div>
      <SlideBranding variant="light" />
    </div>
  );
}

export function FlyerCard({ slide }: { slide: FlyerSlide }) {
  return (
    <div
      className="h-full flex items-center justify-center relative"
      style={{ background: `linear-gradient(180deg, ${C.deepBlue} 0%, #0f1a45 100%)` }}
    >
      <Snowflakes />
      {slide.src ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={slide.src}
          alt="UNCS 25th Anniversary Holiday Soirée — A Winter Wonderland"
          className="max-h-[95vh] max-w-[95vw] object-contain z-20"
          style={{ filter: "drop-shadow(0 12px 48px rgba(0,0,0,0.4))" }}
          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
        />
      ) : (
        <span className="text-white/30 text-sm z-20">No flyer image set</span>
      )}
    </div>
  );
}

export function QrCard({ slide }: { slide: QrSlide }) {
  /* WHY: Styled to match the printed Holiday Bicycle & Toy Drive flyer —
     deep blue gradient background, frosted white center panel, decorative
     border, "DONATE TODAY" badge, same winter wonderland visual language. */
  return (
    <div
      className="h-full flex items-center justify-center relative overflow-hidden"
      style={{ background: `radial-gradient(ellipse at center, #1a3a7b 0%, ${C.deepBlue} 50%, #0a1535 100%)` }}
    >
      <Snowflakes />

      {/* Frosted center card */}
      <div
        className="relative z-20 flex flex-col items-center text-center px-16 py-14 rounded-xl mx-8 max-w-2xl"
        style={{
          background: "rgba(255,255,255,0.95)",
          boxShadow: "0 0 80px rgba(26,43,107,0.3), 0 0 0 1px rgba(255,255,255,0.4)",
          backdropFilter: "blur(12px)",
        }}
      >
        {/* Top accent line */}
        <div
          className="w-16 h-0.5 mb-6 rounded-full"
          style={{ background: `linear-gradient(90deg, transparent, ${C.brightBlue}, transparent)` }}
        />

        {/* Small label */}
        <p
          className="text-[10px] uppercase tracking-[0.5em] font-semibold mb-4"
          style={{ color: C.brightBlue }}
        >
          In Honor of Our 25th Anniversary
        </p>

        {/* Heading */}
        <h1
          className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-[1.1] whitespace-pre-line mb-2"
          style={{ color: C.deepBlue }}
        >
          {slide.heading}
        </h1>

        {/* Subheading */}
        {slide.subheading && (
          <p
            className="text-sm sm:text-base font-medium leading-relaxed max-w-md mb-8 italic"
            style={{ color: C.silverText }}
          >
            {slide.subheading}
          </p>
        )}

        {/* QR code with decorative frame */}
        <div
          className="rounded-lg p-4 mb-6"
          style={{
            border: `2px solid ${C.deepBlue}`,
            boxShadow: `0 4px 24px rgba(26,43,107,0.1)`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={slide.src}
            alt="Scan to donate to UNCS Cares Foundation"
            className="w-[220px] h-[220px] sm:w-[280px] sm:h-[280px]"
          />
        </div>

        {/* DONATE TODAY badge */}
        <div
          className="px-8 py-2.5 rounded-sm text-xs sm:text-sm font-bold uppercase tracking-[0.3em] text-white"
          style={{ background: C.deepBlue }}
        >
          Donate Today
        </div>

        {/* Bottom accent line */}
        <div
          className="w-16 h-0.5 mt-6 rounded-full"
          style={{ background: `linear-gradient(90deg, transparent, ${C.brightBlue}, transparent)` }}
        />
      </div>

      {/* Corner decorations — pine/gift visual accents via CSS */}
      <div className="absolute top-0 left-0 w-48 h-48 opacity-20 z-10"
        style={{ background: "radial-gradient(circle at top left, rgba(255,255,255,0.3), transparent 70%)" }}
      />
      <div className="absolute bottom-0 right-0 w-48 h-48 opacity-20 z-10"
        style={{ background: "radial-gradient(circle at bottom right, rgba(255,255,255,0.3), transparent 70%)" }}
      />
      <div className="absolute top-0 right-0 w-64 h-64 opacity-10 z-10"
        style={{ background: "radial-gradient(circle at top right, rgba(255,255,255,0.4), transparent 60%)" }}
      />

      <SlideBranding variant="dark" />
    </div>
  );
}

export function CollageCard({ slide }: { slide: CollageSlide }) {
  /* WHY: Uses CSS grid with explicit fr units so cells fill 100% of the
     viewport on any screen. object-cover fills each cell edge-to-edge.
     object-position: center 20% keeps faces visible (most people are
     in the upper portion of party photos). */
  const photos = slide.photos.filter(Boolean);
  const count = photos.length;
  const imgClass = "absolute inset-0 w-full h-full object-cover";
  const imgStyle = { objectPosition: "center 20%" };

  if (count === 0) {
    return (
      <div className="h-full w-full relative flex items-center justify-center" style={{ background: "#0a1535" }}>
        <span className="text-white/30 text-sm">No photos added</span>
      </div>
    );
  }

  return (
    <div className="h-full w-full relative" style={{ background: "#0a1535" }}>
      <Snowflakes />
      <div className="absolute inset-0" style={{ display: "grid", gap: "2px", ...gridStyle(count) }}>
        {photos.slice(0, 4).map((src, i) => (
          <div
            key={i}
            className="relative overflow-hidden"
            style={count === 3 && i === 0 ? { gridRow: "1 / 3" } : undefined}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              className={imgClass}
              style={imgStyle}
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
          </div>
        ))}
      </div>
      <SlideBranding variant="dark" />
    </div>
  );
}

/* WHY: Returns CSS grid template based on photo count.
   1 = full screen, 2 = two columns, 3 = big left + two stacked right,
   4 = 2x2 grid. All use fr units so they fill 100vh/100vw exactly. */
function gridStyle(count: number): React.CSSProperties {
  switch (count) {
    case 1: return { gridTemplateColumns: "1fr", gridTemplateRows: "1fr" };
    case 2: return { gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr" };
    case 3: return { gridTemplateColumns: "3fr 2fr", gridTemplateRows: "1fr 1fr" };
    default: return { gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr" };
  }
}
