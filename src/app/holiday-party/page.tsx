"use client";

import { useState, useEffect, useCallback } from "react";

/* ---------- Color scheme ---------- */
/* WHY: Matches the 2026 Holiday Soirée "A Winter Wonderland" flyer:
   - Royal blue:    #1a2b6b (curtains, deep accents)
   - Bright blue:   #2255cc (chrome lettering, links)
   - Ice silver:    #e8edf5 (backgrounds)
   - Frost white:   #f4f6fb (lighter bg)
   - Pure white:    #ffffff (highlights, sparkle)
   - Dark text:     #1a1a2e (headings)
   - Silver text:   #8892a8 (captions)
   UNCS 25th Anniversary — "Putting Joy in Motion, One Bike at a Time"
*/

const C = {
  deepBlue: "#1a2b6b",
  brightBlue: "#2255cc",
  iceSilver: "#e8edf5",
  frostWhite: "#f4f6fb",
  darkText: "#1a1a2e",
  silverText: "#8892a8",
  white: "#ffffff",
};

/* ---------- Slide types ---------- */

interface TitleSlide {
  type: "title";
  heading: string;
  subheading?: string;
  label?: string;
  durationMs?: number;
}

interface PhotoSlide {
  type: "photo";
  src: string;
  heading?: string;
  subheading?: string;
  durationMs?: number;
}

interface YearSlide {
  type: "year";
  year: string;
  caption: string;
  photos: string[];
  durationMs?: number;
}

interface FlyerSlide {
  type: "flyer";
  src: string;
  /* WHY: 20s so guests can read details and scan QR codes */
  durationMs?: number;
}

type Slide = TitleSlide | PhotoSlide | YearSlide | FlyerSlide;

const DEFAULT_DURATION_MS = 8000;

const slides: Slide[] = [
  /* --- Welcome --- */
  {
    type: "photo",
    src: "/images/holiday-slideshow/Company_Team_Photos/01.jpg",
    heading: "Welcome to\nA Winter Wonderland",
    subheading: "UNCS 25th Anniversary Holiday Soirée",
  },

  /* --- Flyer (first) --- */
  {
    type: "flyer",
    src: "/images/holiday-slideshow/holiday-soiree-2026.jpg",
    durationMs: 20000,
  },

  /* --- Happy Holidays --- */
  {
    type: "title",
    label: "UNCS Cares Foundation • Est. 2002",
    heading: "Happy Holidays",
    subheading: "Putting Joy in Motion, One Bike at a Time.",
  },

  /* --- Through the Years intro --- */
  {
    type: "title",
    label: "Through the Years",
    heading: "25 Years of\nFamily & Giving",
    subheading: "A look back at the moments that made us who we are.",
  },

  /* --- Year slides --- */
  {
    type: "year",
    year: "2006",
    caption: "Where it all began.",
    photos: [
      "/images/holiday-slideshow/2006_Holiday_Party/01.jpg",
      "/images/holiday-slideshow/2006_Holiday_Party/02.jpg",
      "/images/holiday-slideshow/2006_Holiday_Party/03.jpg",
    ],
  },
  {
    type: "year",
    year: "2009",
    caption: "Holiday memories, shared together.",
    photos: [
      "/images/holiday-slideshow/2009_Xmas_Party/01.jpg",
      "/images/holiday-slideshow/2009_Xmas_Party/02.jpg",
      "/images/holiday-slideshow/2009_Xmas_Party/03.jpg",
    ],
  },
  /* --- Flyer (second, mid-slideshow) --- */
  {
    type: "flyer",
    src: "/images/holiday-slideshow/holiday-soiree-2026.jpg",
    durationMs: 20000,
  },

  {
    type: "year",
    year: "2016",
    caption: "A decade of celebrations.",
    photos: [
      "/images/holiday-slideshow/2016_Holiday_Party/01.jpg",
      "/images/holiday-slideshow/2016_Holiday_Party/02.jpg",
      "/images/holiday-slideshow/2016_Holiday_Party/03.jpg",
    ],
  },
  {
    type: "year",
    year: "2017",
    caption: "Together we shine.",
    photos: [
      "/images/holiday-slideshow/2017_Holiday_Party/01.jpg",
      "/images/holiday-slideshow/2017_Holiday_Party/02.jpg",
      "/images/holiday-slideshow/2017_Holiday_Party/03.jpg",
    ],
  },
  {
    type: "year",
    year: "2025",
    caption: "Last year's celebration.",
    photos: [
      "/images/holiday-slideshow/2025_Holiday_Party/01.jpg",
      "/images/holiday-slideshow/2025_Holiday_Party/02.jpg",
      "/images/holiday-slideshow/2025_Holiday_Party/03.jpg",
    ],
  },

  /* --- Holiday wishes --- */
  {
    type: "title",
    label: "From Our Family to Yours",
    heading: "May you feel the\nwarmth of our\nfamily's love.",
    subheading: "Not only this holiday season, but for always.",
  },
  {
    type: "title",
    heading: "May you be\nsurrounded by the\npeople you love.",
    subheading: "The holidays are for celebrating with the ones who matter most.",
  },
  {
    type: "title",
    heading: "We wish you\ncalmness and peace.",
    subheading: "Good health and joy to live the true spirit of the holidays.",
  },

  /* --- Flyer (third, near end) --- */
  {
    type: "flyer",
    src: "/images/holiday-slideshow/holiday-soiree-2026.jpg",
    durationMs: 20000,
  },

  {
    type: "title",
    heading: "From the bottom\nof our hearts",
    subheading: "We hope this season brings forth great joy.",
  },

  /* --- Closing --- */
  {
    type: "title",
    label: "UNCS • Est. 2002 • 25th Anniversary",
    heading: "Have a Cheerful\nHoliday Season!",
    subheading: "Love, the UNCS Family",
  },
  {
    type: "title",
    label: "A Winter Wonderland • Powered by DIVA AI",
    heading: "Thank You",
    subheading: "uncscares.org",
  },
];

export default function HolidayPartyPage() {
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const next = useCallback(() => {
    setCurrent((prev) => (prev + 1) % slides.length);
  }, []);

  const prev = useCallback(() => {
    setCurrent((prev) => (prev - 1 + slides.length) % slides.length);
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const duration = slides[current].durationMs || DEFAULT_DURATION_MS;
    const timer = setTimeout(next, duration);
    return () => clearTimeout(timer);
  }, [isPaused, current, next]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
      if (e.key === "p") setIsPaused((p) => !p);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [next, prev]);

  const slide = slides[current];

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      onClick={next}
      style={{ cursor: "none", background: C.frostWhite }}
    >
      {/* Progress bar — blue to silver gradient */}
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
      </div>

      <div className="absolute bottom-6 right-8 z-50 text-sm font-medium tracking-wider" style={{ color: C.silverText }}>
        {current + 1} / {slides.length}
      </div>
      {isPaused && (
        <div className="absolute bottom-6 left-8 z-50 text-sm font-medium tracking-wider" style={{ color: C.silverText }}>
          PAUSED
        </div>
      )}
    </div>
  );
}

/* ---------- Slide components ---------- */

function TitleCard({ slide }: { slide: TitleSlide }) {
  return (
    <div
      className="h-full flex flex-col items-center justify-center px-12 text-center"
      style={{ background: `linear-gradient(180deg, ${C.white} 0%, ${C.iceSilver} 100%)` }}
    >
      {slide.label && (
        <p className="text-xs uppercase tracking-[0.4em] font-semibold mb-8" style={{ color: C.brightBlue }}>
          {slide.label}
        </p>
      )}
      <h1
        className="text-5xl sm:text-6xl lg:text-8xl font-bold leading-[1.05] whitespace-pre-line"
        style={{ color: C.deepBlue }}
      >
        {slide.heading}
      </h1>
      {slide.subheading && (
        <p className="mt-8 text-xl sm:text-2xl font-medium leading-relaxed whitespace-pre-line" style={{ color: C.silverText }}>
          {slide.subheading}
        </p>
      )}
    </div>
  );
}

function PhotoCard({ slide }: { slide: PhotoSlide }) {
  return (
    <div className="relative h-full">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={slide.src} alt="" className="absolute inset-0 w-full h-full object-cover" />
      {/* Ice/frost overlay from left */}
      <div
        className="absolute inset-0"
        style={{ background: `linear-gradient(to right, rgba(26,43,107,0.88) 0%, rgba(26,43,107,0.55) 45%, transparent 75%)` }}
      />
      <div className="absolute inset-0 flex flex-col justify-center px-12 sm:px-20 max-w-4xl">
        <p className="text-xs uppercase tracking-[0.4em] font-semibold mb-6" style={{ color: C.iceSilver }}>
          UNCS • Est. 2002 • 25th Anniversary
        </p>
        {slide.heading && (
          <h1 className="text-4xl sm:text-5xl lg:text-7xl font-bold leading-[1.08] whitespace-pre-line text-white">
            {slide.heading}
          </h1>
        )}
        {slide.subheading && (
          <p className="mt-6 text-lg sm:text-xl font-medium leading-relaxed whitespace-pre-line" style={{ color: C.iceSilver }}>
            {slide.subheading}
          </p>
        )}
      </div>
    </div>
  );
}

function YearCard({ slide }: { slide: YearSlide }) {
  return (
    <div className="h-full flex" style={{ background: C.frostWhite }}>
      <div className="w-[35%] flex flex-col justify-center px-12 sm:px-16">
        <p className="text-xs uppercase tracking-[0.4em] font-semibold mb-4" style={{ color: C.brightBlue }}>
          Through the Years
        </p>
        <h1 className="text-[120px] sm:text-[160px] font-bold leading-none" style={{ color: C.deepBlue }}>
          {slide.year}
        </h1>
        <p className="mt-4 text-xl font-normal" style={{ color: C.silverText }}>
          {slide.caption}
        </p>
      </div>
      <div className="w-[65%] grid grid-cols-2 grid-rows-2 gap-3 p-3">
        <div className="col-span-2 relative overflow-hidden rounded-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.photos[0]} alt={`UNCS ${slide.year}`} className="absolute inset-0 w-full h-full object-cover" />
        </div>
        <div className="relative overflow-hidden rounded-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.photos[1] || slide.photos[0]} alt={`UNCS ${slide.year}`} className="absolute inset-0 w-full h-full object-cover" />
        </div>
        <div className="relative overflow-hidden rounded-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.photos[2] || slide.photos[0]} alt={`UNCS ${slide.year}`} className="absolute inset-0 w-full h-full object-cover" />
        </div>
      </div>
    </div>
  );
}

function FlyerCard({ slide }: { slide: FlyerSlide }) {
  return (
    <div
      className="h-full flex items-center justify-center"
      style={{ background: `linear-gradient(180deg, ${C.deepBlue} 0%, #0f1a45 100%)` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={slide.src}
        alt="UNCS 25th Anniversary Holiday Soirée — A Winter Wonderland"
        className="max-h-[95vh] max-w-[95vw] object-contain"
        style={{ filter: "drop-shadow(0 12px 48px rgba(0,0,0,0.4))" }}
      />
    </div>
  );
}
