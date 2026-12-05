/**
 * CLEAN REBUILD — Holiday Party Slideshow
 *
 * GUARDRAIL: This script ONLY reads photos from:
 *   ~/Downloads/UNCS_Holiday_Slideshow_2026/UCF_Slideshow_Holiday-Party_Photos/
 * No other folder is touched. Period.
 *
 * What it does:
 *   1. Deletes ALL existing slides from Supabase
 *   2. Clears the entire /public/images/holiday-slideshow/ directory (bulk + curated)
 *   3. Processes every photo from UCF with Pillow auto-orient → bulk/
 *   4. Creates year-specific photos → year_XXXX/ folders
 *   5. Seeds title, year, and QR slides
 *   6. Creates collage slides from all UCF photos (1-2 per slide, no repeats)
 *   7. Orders everything: welcome → QR → 10 photos → year → msg → QR → 10 photos → repeat
 *
 * Durations (per Emma's brand spec):
 *   - Collage/photo: 4s
 *   - Title/year: 10s
 *   - QR donate: 10s
 *
 * Run: node scripts/rebuild-clean.mjs
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync, readdirSync, mkdirSync, existsSync, rmSync } from "fs";
import { resolve, dirname, extname, join } from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));

// --- Config ---
const UCF_DIR = resolve(
  process.env.HOME,
  "Downloads/UNCS_Holiday_Slideshow_2026/UCF_Slideshow_Holiday-Party_Photos"
);
const SLIDESHOW_DIR = resolve(__dirname, "../public/images/holiday-slideshow");
const BULK_DIR = join(SLIDESHOW_DIR, "bulk");
const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp"]);

// --- Supabase ---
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

// --- GUARDRAIL: Verify UCF folder exists ---
if (!existsSync(UCF_DIR)) {
  console.error(`\n❌ UCF folder not found: ${UCF_DIR}`);
  console.error("   This script ONLY uses photos from this folder. Nothing else.");
  process.exit(1);
}

// --- Helpers ---
function scanDir(dir) {
  const photos = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      photos.push(...scanDir(fullPath));
    } else if (IMAGE_EXTS.has(extname(entry.name).toLowerCase())) {
      photos.push(fullPath);
    }
  }
  return photos;
}

function resizeWithPillow(src, dest) {
  try {
    execSync(
      `python3 -c "
from PIL import Image, ImageOps
img = Image.open('''${src}''')
img = ImageOps.exif_transpose(img)
img.thumbnail((1920, 1920), Image.LANCZOS)
img.save('''${dest}''', 'JPEG', quality=85)
"`,
      { stdio: "pipe" }
    );
    return true;
  } catch {
    return false;
  }
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// --- Year subfolder detection ---
const YEAR_FOLDERS = ["2004", "2006", "2009", "2016", "2017", "2025"];
const YEAR_CAPTIONS = {
  "2004": "Our first holiday celebration.",
  "2006": "Where it all began.",
  "2009": "Holiday memories, shared together.",
  "2016": "A decade of celebrations.",
  "2017": "Together we shine.",
  "2025": "Last year's celebration.",
};

async function rebuild() {
  console.log("=" .repeat(60));
  console.log("CLEAN REBUILD — Holiday Party Slideshow");
  console.log("Source: UCF_Slideshow_Holiday-Party_Photos ONLY");
  console.log("=".repeat(60));

  // ─── STEP 1: Scan UCF folder ───
  console.log("\n1. Scanning UCF folder...");
  const allPhotos = scanDir(UCF_DIR);
  console.log(`   ${allPhotos.length} photos found`);

  if (allPhotos.length === 0) {
    console.error("   ❌ No photos found in UCF folder. Aborting.");
    process.exit(1);
  }

  // Categorize by subfolder
  for (const year of YEAR_FOLDERS) {
    const yearDir = join(UCF_DIR, year);
    if (existsSync(yearDir)) {
      const count = scanDir(yearDir).length;
      console.log(`   ${year}: ${count} photos`);
    }
  }
  const miscDir = join(UCF_DIR, "Misc");
  if (existsSync(miscDir)) {
    console.log(`   Misc: ${scanDir(miscDir).length} photos`);
  }

  // ─── STEP 2: Delete ALL existing slides ───
  console.log("\n2. Deleting all existing slides from DB...");
  const { data: existing } = await supabase
    .from("slideshow_slides")
    .select("id");

  if (existing && existing.length > 0) {
    for (let i = 0; i < existing.length; i += 100) {
      const batch = existing.slice(i, i + 100).map((s) => s.id);
      await supabase.from("slideshow_slides").delete().in("id", batch);
    }
    console.log(`   Deleted ${existing.length} slides`);
  } else {
    console.log("   No existing slides");
  }

  // ─── STEP 3: Clear and rebuild image directories ───
  console.log("\n3. Rebuilding image directories...");

  // Clear bulk folder
  if (existsSync(BULK_DIR)) {
    const oldFiles = readdirSync(BULK_DIR);
    for (const f of oldFiles) {
      rmSync(join(BULK_DIR, f));
    }
    console.log(`   Cleared ${oldFiles.length} old bulk files`);
  }
  mkdirSync(BULK_DIR, { recursive: true });

  // Clear old curated year folders
  for (const year of YEAR_FOLDERS) {
    const curatedDir = join(SLIDESHOW_DIR, `${year}_curated`);
    if (existsSync(curatedDir)) {
      const oldFiles = readdirSync(curatedDir);
      for (const f of oldFiles) {
        rmSync(join(curatedDir, f));
      }
    }
    mkdirSync(curatedDir, { recursive: true });
  }

  // ─── STEP 4: Process ALL UCF photos → bulk/ ───
  console.log("\n4. Processing all UCF photos with Pillow auto-orient...");
  const shuffledPhotos = shuffle([...allPhotos]);
  let processed = 0;
  let orientFixed = 0;

  for (let i = 0; i < shuffledPhotos.length; i++) {
    const num = String(i + 1).padStart(4, "0");
    const dest = join(BULK_DIR, `${num}.jpg`);
    const ok = resizeWithPillow(shuffledPhotos[i], dest);
    if (ok) processed++;
    if ((i + 1) % 100 === 0) console.log(`   Processed ${i + 1}/${shuffledPhotos.length}`);
  }
  console.log(`   Done: ${processed} photos in bulk/`);

  // ─── STEP 5: Create year-specific photos ───
  console.log("\n5. Creating year photos from UCF subfolders...");
  for (const year of YEAR_FOLDERS) {
    const yearSrcDir = join(UCF_DIR, year);
    if (!existsSync(yearSrcDir)) {
      console.log(`   ${year}: folder not found, skipping`);
      continue;
    }
    const yearPhotos = scanDir(yearSrcDir).sort();
    const destDir = join(SLIDESHOW_DIR, `${year}_curated`);

    for (let i = 0; i < Math.min(3, yearPhotos.length); i++) {
      const dest = join(destDir, `0${i + 1}.jpg`);
      resizeWithPillow(yearPhotos[i], dest);
    }
    console.log(`   ${year}: ${Math.min(3, yearPhotos.length)} photos`);
  }

  // ─── STEP 6: Create all slides ───
  console.log("\n6. Creating slides...");

  // --- Seed slides (title, year, QR) ---
  const titleSlides = [
    { heading: "Welcome to the \nUNCS \nHoliday Soiree!", label: "celebrating 25 years!", subheading: "" },
    { heading: "Happy Holidays", label: "UNCS Cares Foundation • Est. 2002", subheading: "Putting Joy in Motion, One Bike at a Time." },
    { heading: "25 Years of\nFamily & Giving", label: "Through the Years", subheading: "A look back at the moments that made us who we are." },
    { heading: "May you feel the\nwarmth of our\nfamily's love.", label: "From Our Family to Yours", subheading: "Not only this holiday season, but for always." },
    { heading: "May you be\nsurrounded by the\npeople you love.", subheading: "The holidays are for celebrating with the ones who matter most." },
    { heading: "We wish you\ncalmness and peace.", subheading: "Good health and joy to live the true spirit of the holidays." },
    { heading: "From the bottom\nof our hearts", subheading: "We hope this season brings forth great joy." },
    { heading: "Have a Cheerful\nHoliday Season!", label: "UNCS • Est. 2002 • 25th Anniversary", subheading: "Love, the UNCS Family" },
    { heading: "Thank You", label: "A Winter Wonderland • Powered by DIVA AI", subheading: "uncscares.org" },
  ];

  const welcomeSlide = titleSlides[0]; // "Welcome to the UNCS Holiday Soiree"
  const messageSlides = titleSlides.slice(1); // All other title slides

  const yearSlideData = YEAR_FOLDERS.filter((y) => existsSync(join(UCF_DIR, y))).map((y) => ({
    year: y,
    caption: YEAR_CAPTIONS[y] || `Memories from ${y}.`,
    photos: [
      `/images/holiday-slideshow/${y}_curated/01.jpg`,
      `/images/holiday-slideshow/${y}_curated/02.jpg`,
      `/images/holiday-slideshow/${y}_curated/03.jpg`,
    ],
  }));

  const qrTemplates = [
    { src: "/images/holiday-slideshow/donate-qr.png", heading: "Scan to Donate", subheading: "Every bicycle, every toy, and every dollar makes a difference." },
    { src: "/images/holiday-slideshow/donate-qr.png", heading: "Give the Gift\nof Joy", subheading: "Scan to donate — 100% goes directly to children in our community." },
  ];

  // --- Build collage slides from bulk ---
  const collageSlides = [];
  let photoIdx = 0;
  while (photoIdx < processed) {
    const count = Math.random() < 0.4 ? 1 : 2;
    const photos = [];
    for (let j = 0; j < count && photoIdx < processed; j++) {
      photos.push(`/images/holiday-slideshow/bulk/${String(photoIdx + 1).padStart(4, "0")}.jpg`);
      photoIdx++;
    }
    collageSlides.push(photos);
  }

  console.log(`   ${collageSlides.length} collage slides from ${processed} photos`);
  console.log(`   ${yearSlideData.length} year slides`);
  console.log(`   ${messageSlides.length} message slides`);
  console.log(`   ${qrTemplates.length} QR templates`);

  // ─── STEP 7: Build ordered sequence ───
  console.log("\n7. Building slide order...");
  // Pattern: welcome → QR → 10 collages → [year → message → QR → 10 collages] repeat

  const orderedRows = [];
  let collageIdx = 0;
  let yearIdx = 0;
  let msgIdx = 0;
  let qrIdx = 0;

  function addCollageBlock() {
    for (let i = 0; i < 10 && collageIdx < collageSlides.length; i++) {
      orderedRows.push({
        slide_type: "photo",
        data: { photos: collageSlides[collageIdx], durationMs: 4000 },
        is_draft: false,
      });
      collageIdx++;
    }
  }

  // Opening: welcome → QR → 10 collages
  orderedRows.push({
    slide_type: "title",
    data: { ...welcomeSlide, durationMs: 10000 },
    is_draft: false,
  });
  orderedRows.push({
    slide_type: "qr",
    data: { ...qrTemplates[qrIdx++ % qrTemplates.length], durationMs: 10000 },
    is_draft: false,
  });
  addCollageBlock();

  // Repeating: year → message → QR → 10 collages
  while (collageIdx < collageSlides.length) {
    // Year slide (cycling through available years)
    if (yearSlideData.length > 0) {
      orderedRows.push({
        slide_type: "year",
        data: { ...yearSlideData[yearIdx % yearSlideData.length], durationMs: 10000 },
        is_draft: false,
      });
      yearIdx++;
    }

    // Message slide (cycling through messages)
    orderedRows.push({
      slide_type: "title",
      data: { ...messageSlides[msgIdx % messageSlides.length], durationMs: 10000 },
      is_draft: false,
    });
    msgIdx++;

    // QR donate slide
    orderedRows.push({
      slide_type: "qr",
      data: { ...qrTemplates[qrIdx % qrTemplates.length], durationMs: 10000 },
      is_draft: false,
    });
    qrIdx++;

    // 10 collages
    addCollageBlock();
  }

  // Set sort_order
  orderedRows.forEach((row, i) => { row.sort_order = i; });

  // ─── STEP 8: Insert all slides ───
  console.log("\n8. Inserting slides...");
  for (let i = 0; i < orderedRows.length; i += 50) {
    const batch = orderedRows.slice(i, i + 50);
    const { error } = await supabase.from("slideshow_slides").insert(batch);
    if (error) console.error(`   Batch ${Math.floor(i / 50) + 1} failed:`, error.message);
    if ((i + 50) % 100 === 0 || i + 50 >= orderedRows.length) {
      console.log(`   ${Math.min(i + 50, orderedRows.length)}/${orderedRows.length}`);
    }
  }

  // ─── Summary ───
  const totalMs = orderedRows.reduce((sum, r) => sum + (r.data.durationMs || 4000), 0);
  const collageCount = orderedRows.filter((r) => r.slide_type === "photo").length;
  const titleCount = orderedRows.filter((r) => r.slide_type === "title").length;
  const yearCount = orderedRows.filter((r) => r.slide_type === "year").length;
  const qrCount = orderedRows.filter((r) => r.slide_type === "qr").length;

  console.log("\n" + "=".repeat(60));
  console.log("✅ CLEAN REBUILD COMPLETE");
  console.log("=".repeat(60));
  console.log(`Total slides: ${orderedRows.length}`);
  console.log(`  Collages: ${collageCount} (from ${processed} UCF photos, 0 repeats)`);
  console.log(`  Titles: ${titleCount} (1 welcome + ${titleCount - 1} messages)`);
  console.log(`  Years: ${yearCount} (cycling ${yearSlideData.length} years)`);
  console.log(`  QR donate: ${qrCount}`);
  console.log(`Loop time: ${(totalMs / 60000).toFixed(1)} minutes`);
  console.log(`Source: UCF_Slideshow_Holiday-Party_Photos ONLY`);

  // Show first 30
  console.log("\nFirst 30 slides:");
  for (let i = 0; i < Math.min(30, orderedRows.length); i++) {
    const r = orderedRows[i];
    const dur = r.data.durationMs / 1000;
    let label = r.slide_type.toUpperCase();
    if (r.slide_type === "photo") label = "COLLAGE";
    let detail = "";
    if (r.slide_type === "title") detail = (r.data.heading || "").split("\n")[0].slice(0, 30);
    else if (r.slide_type === "qr") detail = (r.data.heading || "").split("\n")[0].slice(0, 30);
    else if (r.slide_type === "year") detail = `Year ${r.data.year}`;
    else if (r.slide_type === "photo") detail = `${r.data.photos.length}p`;
    console.log(`  #${String(i + 1).padStart(3)}  [${label.padEnd(8)}]  ${dur}s  ${detail}`);
  }
}

rebuild().catch(console.error);
