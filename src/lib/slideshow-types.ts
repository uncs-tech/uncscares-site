/* ---------- Slideshow color scheme ---------- */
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
export const C = {
  deepBlue: "#1a2b6b",
  brightBlue: "#2255cc",
  iceSilver: "#e8edf5",
  frostWhite: "#f4f6fb",
  darkText: "#1a1a2e",
  silverText: "#8892a8",
  white: "#ffffff",
};

/* ---------- Slide types ---------- */

export interface TitleSlide {
  type: "title";
  heading: string;
  subheading?: string;
  label?: string;
  durationMs?: number;
}

export interface PhotoSlide {
  type: "photo";
  src: string;
  heading?: string;
  subheading?: string;
  durationMs?: number;
}

export interface YearSlide {
  type: "year";
  year: string;
  caption: string;
  photos: string[];
  durationMs?: number;
}

export interface FlyerSlide {
  type: "flyer";
  src: string;
  /* WHY: 20s so guests can read details and scan QR codes */
  durationMs?: number;
}

export interface QrSlide {
  type: "qr";
  src: string;
  heading: string;
  subheading?: string;
  /* WHY: 20s so guests have time to pull out phones and scan */
  durationMs?: number;
}

export type Slide = TitleSlide | PhotoSlide | YearSlide | FlyerSlide | QrSlide;

export type SlideType = Slide["type"];

export const DEFAULT_DURATION_MS = 8000;

/* ---------- Database row shape ---------- */

export interface SlideRow {
  id: string;
  sort_order: number;
  slide_type: SlideType;
  data: Record<string, unknown>;
  is_draft: boolean;
  created_at: string;
  updated_at: string;
}

/** Convert a database row to the Slide union type used by renderers */
export function rowToSlide(row: SlideRow): Slide {
  return { type: row.slide_type, ...row.data } as Slide;
}

/** Convert a Slide to the data payload for a database row */
export function slideToData(slide: Slide): Record<string, unknown> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { type, ...data } = slide;
  return data;
}
