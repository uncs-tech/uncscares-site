/**
 * Rebuild slideshow: delete all collage slides, regenerate bulk photos
 * (excluding China trip + personal folders), create ~380 new collages.
 *
 * Run: node scripts/rebuild-slideshow.mjs
 *
 * WHY: Original bulk had 2,839 photos including 235 China trip photos
 * and personal/excluded folders. Party is Dec 5 — need a clean 400-slide set.
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync, readdirSync, mkdirSync, existsSync, copyFileSync } from "fs";
import { resolve, dirname, extname, join } from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Parse .env.local
const envPath = resolve(__dirname, "../.env.local");
const envContent = readFileSync(envPath, "utf-8");
const env = {};
for (const line of envContent.split("\n")) {
  const match = line.match(/^([^#=]+)=(.*)$/);
  if (match) {
    env[match[1].trim()] = match[2].trim().replace(/^["']|["']$/g, "").replace(/\\n/g, "");
  }
}

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

/* WHY: Jerry curated exactly the photos he wants in this single folder.
   No more guessing which folders to include/exclude. */
const SOURCE_DIR = resolve(process.env.HOME, "Downloads/UNCS_Holiday_Slideshow_2026/UCF_Slideshow_Holiday-Party_Photos");
const BULK_DIR = resolve(__dirname, "../public/images/holiday-slideshow/bulk");
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp"]);

function collectPhotos() {
  const photos = [];
  /* WHY: Jerry organized curated photos into year subfolders (2004, 2006, etc.)
     and a Misc folder. Scan recursively to find all images. */
  function scan(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        scan(fullPath);
      } else if (IMAGE_EXTENSIONS.has(extname(entry.name).toLowerCase())) {
        photos.push({ folder: dir.split("/").pop(), path: fullPath, file: entry.name });
      }
    }
  }
  scan(SOURCE_DIR);
  return photos;
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

async function rebuild() {
  console.log("1. Collecting source photos (excluding China + personal)...");
  const allPhotos = collectPhotos();
  console.log(`   Found ${allPhotos.length} photos from ${new Set(allPhotos.map((p) => p.folder)).size} folders`);

  /* WHY: Use ALL curated photos — Jerry hand-picked them. Shuffle for variety. */
  const shuffled = shuffleArray([...allPhotos]);
  const selected = shuffled;
  console.log(`   Using all ${selected.length} curated photos`);

  // 2. Clear and rebuild bulk folder
  console.log("2. Rebuilding bulk folder...");
  if (existsSync(BULK_DIR)) {
    execSync(`rm -rf "${BULK_DIR}"`);
  }
  mkdirSync(BULK_DIR, { recursive: true });

  // Resize and copy photos with sequential numbering
  for (let i = 0; i < selected.length; i++) {
    const num = String(i + 1).padStart(4, "0");
    const dest = join(BULK_DIR, `${num}.jpg`);
    try {
      /* WHY: Python Pillow handles EXIF orientation correctly —
         ImageOps.exif_transpose() rotates pixels to match EXIF, then
         thumbnail() resizes to max 1920px wide. sips was stripping EXIF
         without rotating, leaving some photos upside-down. */
      execSync(
        `python3 -c "
from PIL import Image, ImageOps
img = Image.open('${selected[i].path.replace(/'/g, "\\'")}')
img = ImageOps.exif_transpose(img)
img.thumbnail((1920, 1920), Image.LANCZOS)
img.save('${dest}', 'JPEG', quality=85)
"`,
        { stdio: "pipe" }
      );
    } catch {
      copyFileSync(selected[i].path, dest);
    }
    if ((i + 1) % 100 === 0) console.log(`   Resized ${i + 1}/${selected.length}`);
  }
  console.log(`   Done: ${selected.length} photos in bulk/`);

  // 3. Delete all collage slides from DB
  console.log("3. Deleting existing collage slides from DB...");
  /* WHY: Full rebuild — delete ALL slides (including old duplicates from
     previous reorder runs). The reorder script will recreate the welcome/year/QR
     pattern with proper duplicates. */
  const { data: existing } = await supabase
    .from("slideshow_slides")
    .select("id")
    .order("sort_order");

  if (existing && existing.length > 0) {
    for (let i = 0; i < existing.length; i += 100) {
      const batch = existing.slice(i, i + 100).map((s) => s.id);
      await supabase.from("slideshow_slides").delete().in("id", batch);
    }
    console.log(`   Deleted all ${existing.length} slides`);
  }

  // 4. Re-seed the original title/year/QR slides
  console.log("4. Re-seeding title, year, and QR slides...");
  let nextOrder = 0;

  const seedSlides = [
    { slide_type: "title", data: { label: "celebrating 25 years!", heading: "Welcome to the \nUNCS \nHoliday Soiree!", subheading: "", durationMs: 10000 } },
    { slide_type: "title", data: { label: "UNCS Cares Foundation • Est. 2002", heading: "Happy Holidays", subheading: "Putting Joy in Motion, One Bike at a Time.", durationMs: 10000 } },
    { slide_type: "title", data: { label: "Through the Years", heading: "25 Years of\nFamily & Giving", subheading: "A look back at the moments that made us who we are.", durationMs: 10000 } },
    { slide_type: "title", data: { label: "From Our Family to Yours", heading: "May you feel the\nwarmth of our\nfamily's love.", subheading: "Not only this holiday season, but for always.", durationMs: 10000 } },
    { slide_type: "title", data: { heading: "May you be\nsurrounded by the\npeople you love.", subheading: "The holidays are for celebrating with the ones who matter most.", durationMs: 10000 } },
    { slide_type: "title", data: { heading: "We wish you\ncalmness and peace.", subheading: "Good health and joy to live the true spirit of the holidays.", durationMs: 10000 } },
    { slide_type: "title", data: { heading: "From the bottom\nof our hearts", subheading: "We hope this season brings forth great joy.", durationMs: 10000 } },
    { slide_type: "title", data: { label: "UNCS • Est. 2002 • 25th Anniversary", heading: "Have a Cheerful\nHoliday Season!", subheading: "Love, the UNCS Family", durationMs: 10000 } },
    { slide_type: "title", data: { label: "A Winter Wonderland • Powered by DIVA AI", heading: "Thank You", subheading: "uncscares.org", durationMs: 10000 } },
    { slide_type: "year", data: { year: "2006", caption: "Where it all began.", photos: ["/images/holiday-slideshow/2006_Holiday_Party/01.jpg", "/images/holiday-slideshow/2006_Holiday_Party/02.jpg", "/images/holiday-slideshow/2006_Holiday_Party/03.jpg"], durationMs: 10000 } },
    { slide_type: "year", data: { year: "2009", caption: "Holiday memories, shared together.", photos: ["/images/holiday-slideshow/2009_Xmas_Party/01.jpg", "/images/holiday-slideshow/2009_Xmas_Party/02.jpg", "/images/holiday-slideshow/2009_Xmas_Party/03.jpg"], durationMs: 10000 } },
    { slide_type: "year", data: { year: "2016", caption: "A decade of celebrations.", photos: ["/images/holiday-slideshow/2016_Holiday_Party/01.jpg", "/images/holiday-slideshow/2016_Holiday_Party/02.jpg", "/images/holiday-slideshow/2016_Holiday_Party/03.jpg"], durationMs: 10000 } },
    { slide_type: "year", data: { year: "2017", caption: "Together we shine.", photos: ["/images/holiday-slideshow/2017_Holiday_Party/01.jpg", "/images/holiday-slideshow/2017_Holiday_Party/02.jpg", "/images/holiday-slideshow/2017_Holiday_Party/03.jpg"], durationMs: 10000 } },
    { slide_type: "year", data: { year: "2025", caption: "Last year's celebration.", photos: ["/images/holiday-slideshow/2025_Holiday_Party/01.jpg", "/images/holiday-slideshow/2025_Holiday_Party/02.jpg", "/images/holiday-slideshow/2025_Holiday_Party/03.jpg"], durationMs: 10000 } },
    { slide_type: "qr", data: { src: "/images/holiday-slideshow/donate-qr.png", heading: "Scan to Donate", subheading: "Every bicycle, every toy, and every dollar makes a difference.", durationMs: 10000 } },
    { slide_type: "qr", data: { src: "/images/holiday-slideshow/donate-qr.png", heading: "Give the Gift\nof Joy", subheading: "Scan to donate — 100% goes directly to children in our community.", durationMs: 10000 } },
  ];

  const seedRows = seedSlides.map((s) => ({ ...s, sort_order: nextOrder++, is_draft: false }));
  const { error: seedErr } = await supabase.from("slideshow_slides").insert(seedRows);
  if (seedErr) console.error("   Seed failed:", seedErr.message);
  else console.log(`   Seeded ${seedRows.length} title/year/QR slides`);

  // 5. Create collage slides from curated photos
  console.log("5. Creating collage slides...");
  const collages = [];
  let photoIdx = 0;

  while (photoIdx < selected.length) {
    /* WHY: Mix of 1 and 2 photos per slide — 321 curated photos, no repeats.
       ~40% single photo (full bleed), ~60% two-photo collage. */
    const rand = Math.random();
    const count = rand < 0.4 ? 1 : 2;
    const photos = [];

    for (let j = 0; j < count && photoIdx < selected.length; j++) {
      const num = String(photoIdx + 1).padStart(4, "0");
      photos.push(`/images/holiday-slideshow/bulk/${num}.jpg`);
      photoIdx++;
    }

    collages.push({
      slide_type: "photo",
      data: { photos, durationMs: 4000 },
      sort_order: nextOrder++,
      is_draft: false,
    });
  }

  // Insert collages in batches of 50
  for (let i = 0; i < collages.length; i += 50) {
    const batch = collages.slice(i, i + 50);
    const { error } = await supabase.from("slideshow_slides").insert(batch);
    if (error) console.error(`   Batch ${i / 50 + 1} failed:`, error.message);
    if ((i + 50) % 100 === 0 || i + 50 >= collages.length) {
      console.log(`   Inserted ${Math.min(i + 50, collages.length)}/${collages.length}`);
    }
  }

  console.log(`\n✅ Rebuild done! ${seedRows.length + collages.length} total slides (${seedRows.length} seed + ${collages.length} collages)`);
  console.log(`   ${selected.length} curated photos, 0 repeats`);
  console.log("\n   Now run: node scripts/reorder-slideshow.mjs");
}

rebuild().catch(console.error);
