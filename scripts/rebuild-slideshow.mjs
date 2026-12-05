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

/* WHY: These folders contain personal/non-UNCS photos or the China trip.
   Only UNCS company events should appear in the holiday slideshow. */
const EXCLUDED_FOLDERS = [
  "2012_Teresa_Xmas",
  "2004_Christmas_Day",
  "2008_Christmas",
  "2007-08_Christmas",
  "2010_MAW_Ball",
  "2006_Halloween_UNCS",
  "Marketing_Assets",
];

const SOURCE_DIR = resolve(process.env.HOME, "Downloads/UNCS_Holiday_Slideshow_2026");
const BULK_DIR = resolve(__dirname, "../public/images/holiday-slideshow/bulk");
const TARGET_SLIDE_COUNT = 380; // ~380 collages + ~20 non-collage = ~400 total
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png"]);

function collectPhotos() {
  const photos = [];
  const folders = readdirSync(SOURCE_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !EXCLUDED_FOLDERS.includes(d.name));

  for (const folder of folders) {
    const folderPath = join(SOURCE_DIR, folder.name);
    const files = readdirSync(folderPath);
    for (const file of files) {
      if (!IMAGE_EXTENSIONS.has(extname(file).toLowerCase())) continue;
      /* WHY: Skip China trip photos — they're in UNCS_Trips_Events mixed
         with other event photos. Filter by filename prefix. */
      if (file.toLowerCase().startsWith("china")) continue;
      photos.push({ folder: folder.name, path: join(folderPath, file), file });
    }
  }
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

  // Shuffle and pick enough for our target
  /* WHY: 3 photos per collage on average means we need ~1,140 photos for 380 slides.
     We have 1,692 available, so we pick randomly to get variety. */
  const shuffled = shuffleArray([...allPhotos]);
  const photosPerSlide = 3;
  const needed = TARGET_SLIDE_COUNT * photosPerSlide;
  const selected = shuffled.slice(0, Math.min(needed, shuffled.length));
  console.log(`   Selected ${selected.length} photos for ${TARGET_SLIDE_COUNT} collage slides`);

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
      /* WHY: sips is macOS built-in — no ImageMagick needed. Resize to max 1920px
         wide which is enough for TV displays while keeping files small (~200KB). */
      execSync(
        `sips --resampleWidth 1920 --setProperty format jpeg "${selected[i].path}" --out "${dest}" 2>/dev/null`,
        { stdio: "pipe" }
      );
    } catch {
      // Fallback: just copy if sips fails
      copyFileSync(selected[i].path, dest);
    }
    if ((i + 1) % 100 === 0) console.log(`   Resized ${i + 1}/${selected.length}`);
  }
  console.log(`   Done: ${selected.length} photos in bulk/`);

  // 3. Delete all collage slides from DB
  console.log("3. Deleting existing collage slides from DB...");
  /* WHY: Collages are stored as slide_type="photo" with photos[] in data.
     We delete those but keep real photo slides (which have src, not photos[]). */
  const { data: existing } = await supabase
    .from("slideshow_slides")
    .select("id, slide_type, data")
    .order("sort_order");

  const collageIds = existing
    .filter((s) => s.slide_type === "photo" && Array.isArray(s.data?.photos))
    .map((s) => s.id);

  if (collageIds.length > 0) {
    // Delete in batches of 100
    for (let i = 0; i < collageIds.length; i += 100) {
      const batch = collageIds.slice(i, i + 100);
      await supabase.from("slideshow_slides").delete().in("id", batch);
    }
    console.log(`   Deleted ${collageIds.length} collage slides`);
  }

  // Count remaining non-collage slides
  const { data: remaining } = await supabase
    .from("slideshow_slides")
    .select("id")
    .order("sort_order");
  const nonCollageCount = remaining?.length || 0;

  // Get max sort_order
  const { data: maxRow } = await supabase
    .from("slideshow_slides")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .single();
  let nextOrder = (maxRow?.sort_order ?? -1) + 1;

  // 4. Create new collage slides
  console.log("4. Creating new collage slides...");
  const slides = [];
  let photoIdx = 0;

  for (let i = 0; i < TARGET_SLIDE_COUNT && photoIdx < selected.length; i++) {
    /* WHY: Vary collage sizes (1-3 photos) for visual variety.
       Weighted toward 3-photo collages since they look best on widescreen TVs. */
    const rand = Math.random();
    const count = rand < 0.15 ? 1 : rand < 0.35 ? 2 : 3;
    const photos = [];

    for (let j = 0; j < count && photoIdx < selected.length; j++) {
      const num = String(photoIdx + 1).padStart(4, "0");
      photos.push(`/images/holiday-slideshow/bulk/${num}.jpg`);
      photoIdx++;
    }

    slides.push({
      slide_type: "photo", // WHY: DB CHECK constraint — collage stored as photo with photos[]
      data: { photos },
      sort_order: nextOrder++,
      is_draft: false,
    });
  }

  // Insert in batches of 50
  for (let i = 0; i < slides.length; i += 50) {
    const batch = slides.slice(i, i + 50);
    const { error } = await supabase.from("slideshow_slides").insert(batch);
    if (error) {
      console.error(`   Batch ${i / 50 + 1} failed:`, error.message);
    }
    if ((i + 50) % 100 === 0 || i + 50 >= slides.length) {
      console.log(`   Inserted ${Math.min(i + 50, slides.length)}/${slides.length}`);
    }
  }

  const totalSlides = nonCollageCount + slides.length;
  console.log(`\n✅ Done! ${totalSlides} total slides (${nonCollageCount} non-collage + ${slides.length} collages)`);
  console.log(`   ${selected.length} photos in bulk/, 0 China photos`);
}

rebuild().catch(console.error);
