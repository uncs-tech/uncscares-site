/**
 * One-time seed script: creates the slideshow_slides table and storage bucket,
 * then inserts the existing hardcoded slides from the holiday-party page.
 *
 * Run: node scripts/seed-slideshow.mjs
 * Requires: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Parse .env.local
const envPath = resolve(__dirname, "../.env.local");
const envContent = readFileSync(envPath, "utf-8");
const env = {};
for (const line of envContent.split("\n")) {
  const match = line.match(/^([^#=]+)=(.*)$/);
  if (match) {
    // Strip quotes and literal \n
    env[match[1].trim()] = match[2].trim().replace(/^["']|["']$/g, "").replace(/\\n/g, "");
  }
}

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

console.log(`Connecting to Supabase: ${url}`);
const supabase = createClient(url, key);

// --- Step 1: Create table via raw SQL (using Supabase's pg_net or rpc if available) ---
// WHY: Can't run DDL through PostgREST. We'll try inserting — if the table doesn't exist,
// we print the SQL the user needs to run in the Supabase dashboard.

const TABLE_SQL = `
CREATE TABLE IF NOT EXISTS slideshow_slides (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  slide_type  TEXT NOT NULL CHECK (slide_type IN ('title', 'photo', 'year', 'flyer', 'qr')),
  data        JSONB NOT NULL DEFAULT '{}',
  is_draft    BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_slideshow_sort ON slideshow_slides (sort_order);
`;

const BUCKET_SQL = `
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('slideshow-images', 'slideshow-images', true, 10485760)
ON CONFLICT (id) DO NOTHING;
`;

// --- Step 2: Seed data ---

const slides = [
  {
    slide_type: "photo",
    data: {
      src: "/images/holiday-slideshow/Company_Team_Photos/01.jpg",
      heading: "Welcome to\nA Winter Wonderland",
      subheading: "UNCS 25th Anniversary Holiday Soirée",
    },
  },
  {
    slide_type: "flyer",
    data: {
      src: "/images/holiday-slideshow/holiday-soiree-2026.jpg",
      durationMs: 20000,
    },
  },
  {
    slide_type: "title",
    data: {
      label: "UNCS Cares Foundation • Est. 2002",
      heading: "Happy Holidays",
      subheading: "Putting Joy in Motion, One Bike at a Time.",
    },
  },
  {
    slide_type: "title",
    data: {
      label: "Through the Years",
      heading: "25 Years of\nFamily & Giving",
      subheading: "A look back at the moments that made us who we are.",
    },
  },
  {
    slide_type: "year",
    data: {
      year: "2006",
      caption: "Where it all began.",
      photos: [
        "/images/holiday-slideshow/2006_Holiday_Party/01.jpg",
        "/images/holiday-slideshow/2006_Holiday_Party/02.jpg",
        "/images/holiday-slideshow/2006_Holiday_Party/03.jpg",
      ],
    },
  },
  {
    slide_type: "year",
    data: {
      year: "2009",
      caption: "Holiday memories, shared together.",
      photos: [
        "/images/holiday-slideshow/2009_Xmas_Party/01.jpg",
        "/images/holiday-slideshow/2009_Xmas_Party/02.jpg",
        "/images/holiday-slideshow/2009_Xmas_Party/03.jpg",
      ],
    },
  },
  {
    slide_type: "qr",
    data: {
      src: "/images/holiday-slideshow/donate-qr.png",
      heading: "Scan to Donate",
      subheading: "Every bicycle, every toy, and every dollar makes a difference.",
      durationMs: 20000,
    },
  },
  {
    slide_type: "year",
    data: {
      year: "2016",
      caption: "A decade of celebrations.",
      photos: [
        "/images/holiday-slideshow/2016_Holiday_Party/01.jpg",
        "/images/holiday-slideshow/2016_Holiday_Party/02.jpg",
        "/images/holiday-slideshow/2016_Holiday_Party/03.jpg",
      ],
    },
  },
  {
    slide_type: "year",
    data: {
      year: "2017",
      caption: "Together we shine.",
      photos: [
        "/images/holiday-slideshow/2017_Holiday_Party/01.jpg",
        "/images/holiday-slideshow/2017_Holiday_Party/02.jpg",
        "/images/holiday-slideshow/2017_Holiday_Party/03.jpg",
      ],
    },
  },
  {
    slide_type: "year",
    data: {
      year: "2025",
      caption: "Last year's celebration.",
      photos: [
        "/images/holiday-slideshow/2025_Holiday_Party/01.jpg",
        "/images/holiday-slideshow/2025_Holiday_Party/02.jpg",
        "/images/holiday-slideshow/2025_Holiday_Party/03.jpg",
      ],
    },
  },
  {
    slide_type: "title",
    data: {
      label: "From Our Family to Yours",
      heading: "May you feel the\nwarmth of our\nfamily's love.",
      subheading: "Not only this holiday season, but for always.",
    },
  },
  {
    slide_type: "title",
    data: {
      heading: "May you be\nsurrounded by the\npeople you love.",
      subheading: "The holidays are for celebrating with the ones who matter most.",
    },
  },
  {
    slide_type: "title",
    data: {
      heading: "We wish you\ncalmness and peace.",
      subheading: "Good health and joy to live the true spirit of the holidays.",
    },
  },
  {
    slide_type: "qr",
    data: {
      src: "/images/holiday-slideshow/donate-qr.png",
      heading: "Give the Gift\nof Joy",
      subheading: "Scan to donate — 100% goes directly to children in our community.",
      durationMs: 20000,
    },
  },
  {
    slide_type: "title",
    data: {
      heading: "From the bottom\nof our hearts",
      subheading: "We hope this season brings forth great joy.",
    },
  },
  {
    slide_type: "title",
    data: {
      label: "UNCS • Est. 2002 • 25th Anniversary",
      heading: "Have a Cheerful\nHoliday Season!",
      subheading: "Love, the UNCS Family",
    },
  },
  {
    slide_type: "title",
    data: {
      label: "A Winter Wonderland • Powered by DIVA AI",
      heading: "Thank You",
      subheading: "uncscares.org",
    },
  },
];

async function seed() {
  // Check if table exists by trying a select
  const { error: checkError } = await supabase
    .from("slideshow_slides")
    .select("id")
    .limit(1);

  if (checkError && (checkError.message.includes("does not exist") || checkError.message.includes("schema cache"))) {
    console.error("\n❌ Table 'slideshow_slides' does not exist.");
    console.error("Please run this SQL in the Supabase SQL Editor (https://supabase.com/dashboard):\n");
    console.error("--- TABLE ---");
    console.error(TABLE_SQL);
    console.error("--- STORAGE BUCKET ---");
    console.error(BUCKET_SQL);
    console.error("\nThen re-run this script.");
    process.exit(1);
  }

  // Check if already seeded
  const { data: existing } = await supabase
    .from("slideshow_slides")
    .select("id")
    .limit(1);

  if (existing && existing.length > 0) {
    console.log("⚠️  Table already has data. Skipping seed to avoid duplicates.");
    console.log("   To re-seed, delete all rows first: DELETE FROM slideshow_slides;");
    process.exit(0);
  }

  // Insert slides with sort_order
  const rows = slides.map((s, i) => ({
    ...s,
    sort_order: i,
    is_draft: false,
  }));

  const { error: insertError } = await supabase
    .from("slideshow_slides")
    .insert(rows);

  if (insertError) {
    console.error("❌ Failed to insert slides:", insertError.message);
    process.exit(1);
  }

  console.log(`✅ Seeded ${rows.length} slides into slideshow_slides (all published).`);
}

seed();
