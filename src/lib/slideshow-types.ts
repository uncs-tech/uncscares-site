/* ---------- Slideshow color scheme ---------- */
/* WHY: Emma's UNCS Cares brand color system. All slides follow this palette. */
export const C = {
  midnightNavy: "#080F30",   // darkest background
  royalNavy: "#101B56",      // text-primary, deep accents
  divaBlue: "#194BFF",       // hero accent color
  glacierBlue: "#A4C5E8",    // soft accents
  iceBlue: "#EAF2FC",        // light backgrounds
  snowWhite: "#FAFCFF",      // page background
  crystalSilver: "#C4CFDE",  // borders, dividers
  slateBlue: "#526584",      // text-secondary, captions
  uncsRed: "#9E0B22",        // accent (donate badge)
  surface: "#FFFFFF",        // card surfaces
  border: "#D3DFEE",         // borders
  /* WHY: Legacy aliases so existing renderer references don't break */
  deepBlue: "#194BFF",
  brightBlue: "#A4C5E8",
  iceSilver: "#EAF2FC",
  frostWhite: "#FAFCFF",
  darkText: "#101B56",
  silverText: "#526584",
  white: "#FFFFFF",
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

export interface CollageSlide {
  type: "collage";
  photos: string[];
  /* WHY: 1-4 photos per slide in a dynamic grid layout.
     Keeps the slideshow visually varied — not every slide is a single full-bleed photo. */
  durationMs?: number;
}

export type Slide = TitleSlide | PhotoSlide | YearSlide | FlyerSlide | QrSlide | CollageSlide;

export type SlideType = Slide["type"];

/** Validate slide_type for DB constraint */
export const VALID_SLIDE_TYPES: SlideType[] = ["title", "photo", "year", "flyer", "qr", "collage"];

export const DEFAULT_DURATION_MS = 4000;

/* ---------- Database row shapes ---------- */

export interface SlideshowRow {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

export interface SlideRow {
  id: string;
  slideshow_id: string;
  sort_order: number;
  slide_type: SlideType;
  data: Record<string, unknown>;
  is_draft: boolean;
  created_at: string;
  updated_at: string;
}

/** Convert a database row to the Slide union type used by renderers.
 *  WHY: Collage slides are stored as slide_type="photo" with a photos[] array
 *  in data (DB CHECK constraint doesn't include "collage"). We detect the
 *  array here and remap the type for the renderer. */
export function rowToSlide(row: SlideRow): Slide {
  if (row.slide_type === "photo" && Array.isArray(row.data.photos)) {
    return { type: "collage", ...row.data } as Slide;
  }
  return { type: row.slide_type, ...row.data } as Slide;
}

/** Convert a Slide to the data payload for a database row */
export function slideToData(slide: Slide): Record<string, unknown> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { type, ...data } = slide;
  return data;
}
