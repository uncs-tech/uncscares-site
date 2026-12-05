/**
 * Reorder slideshow with exact pattern:
 *
 * 1. Welcome slide (10s)
 * 2. QR donate (20s)
 * 3. 10 collages (4s)
 * 4. Through the Years slide (10s)
 * 5. Merry message slide (10s)
 * 6. QR donate (20s)
 * 7. 10 collages (4s)
 * 8. Repeat from step 4
 *
 * Run: node scripts/reorder-slideshow.mjs
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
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

async function reorder() {
  const { data: all, error } = await supabase
    .from("slideshow_slides")
    .select("*")
    .order("sort_order");

  if (error) { console.error(error); process.exit(1); }

  // Categorize into 4 buckets
  const photoSlides = [];   // collages + single photos (4s)
  const yearSlides = [];    // "Through the Years" year slides (10s)
  const messageSlides = []; // holiday message title slides (10s)
  const qrSlides = [];      // QR donate slides (20s)
  let welcomeSlide = null;  // the one welcome slide
  const brokenIds = [];

  for (const s of all) {
    if (s.slide_type === "year") {
      yearSlides.push(s);
    } else if (s.slide_type === "qr") {
      qrSlides.push(s);
    } else if (s.slide_type === "title") {
      const heading = (s.data?.heading || "").toLowerCase();
      /* WHY: The welcome slide is the one with "Welcome" + "Soiree" or "Winter Wonderland".
         All other title slides are merry/holiday message slides. */
      if (heading.includes("welcome") && !welcomeSlide) {
        welcomeSlide = s;
      } else {
        messageSlides.push(s);
      }
    } else if (s.slide_type === "photo" && !Array.isArray(s.data?.photos) && !s.data?.src) {
      brokenIds.push(s.id);
    } else {
      photoSlides.push(s);
    }
  }

  // Shuffle photos so singles mix with collages
  for (let i = photoSlides.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [photoSlides[i], photoSlides[j]] = [photoSlides[j], photoSlides[i]];
  }

  // Delete broken slides
  for (const id of brokenIds) {
    await supabase.from("slideshow_slides").delete().eq("id", id);
  }
  if (brokenIds.length > 0) console.log(`Deleted ${brokenIds.length} broken slide(s)`);

  // Delete old duplicate welcome/QR/year/message slides from previous runs
  // (they have sort_order >= 9999 or are exact data duplicates)
  // Skip this — just build fresh

  console.log(`Photos: ${photoSlides.length}`);
  console.log(`Welcome: ${welcomeSlide ? 1 : 0} ("${(welcomeSlide?.data?.heading || "").split("\n")[0]}")`);
  console.log(`Years: ${yearSlides.length}`);
  console.log(`Messages: ${messageSlides.length}`);
  console.log(`QRs: ${qrSlides.length}`);

  if (!welcomeSlide) {
    console.error("No welcome slide found!");
    process.exit(1);
  }

  // Calculate how many repeating blocks we need
  // Opening: welcome + QR + 10 photos = uses 10 photos
  // Each repeat: year + message + QR + 10 photos = uses 10 photos
  const photosAfterOpening = photoSlides.length - 10;
  const repeatBlocks = Math.floor(photosAfterOpening / 10);

  console.log(`\nOpening block: welcome → QR → 10 photos`);
  console.log(`Repeating blocks: ${repeatBlocks} × (year → message → QR → 10 photos)`);

  // We need: 1 welcome, (repeatBlocks + 1) QRs, repeatBlocks years, repeatBlocks messages
  // Create duplicate DB rows for any shortfall

  async function ensurePool(label, originals, needed) {
    const pool = [];
    for (let i = 0; i < needed; i++) {
      const original = originals[i % originals.length];
      if (i < originals.length) {
        pool.push(original);
      } else {
        // Create duplicate row
        const { data: created, error: err } = await supabase
          .from("slideshow_slides")
          .insert({
            slide_type: original.slide_type,
            data: original.data,
            sort_order: 9999,
            is_draft: false,
          })
          .select()
          .single();
        if (err) { console.error(`Failed to dupe ${label}:`, err); continue; }
        pool.push(created);
      }
    }
    const dupes = Math.max(0, needed - originals.length);
    if (dupes > 0) console.log(`Created ${dupes} ${label} duplicates`);
    return pool;
  }

  const qrPool = await ensurePool("QR", qrSlides, repeatBlocks + 1);
  const yearPool = await ensurePool("year", yearSlides, repeatBlocks);
  const msgPool = await ensurePool("message", messageSlides, repeatBlocks);

  // Build the final ordered sequence
  const ordered = [];
  let photoIdx = 0;

  // --- Opening block ---
  // 1. Welcome slide
  ordered.push({ id: welcomeSlide.id, dur: 10000 });
  // 2. QR donate
  ordered.push({ id: qrPool[0].id, dur: 20000 });
  // 3. 10 collages
  for (let i = 0; i < 10 && photoIdx < photoSlides.length; i++) {
    ordered.push({ id: photoSlides[photoIdx].id, dur: 4000 });
    photoIdx++;
  }

  // --- Repeating blocks ---
  for (let block = 0; block < repeatBlocks && photoIdx < photoSlides.length; block++) {
    // 4. Through the Years
    ordered.push({ id: yearPool[block].id, dur: 10000 });
    // 5. Merry message
    ordered.push({ id: msgPool[block].id, dur: 10000 });
    // 6. QR donate
    ordered.push({ id: qrPool[block + 1].id, dur: 20000 });
    // 7. 10 collages
    for (let i = 0; i < 10 && photoIdx < photoSlides.length; i++) {
      ordered.push({ id: photoSlides[photoIdx].id, dur: 4000 });
      photoIdx++;
    }
  }

  // Any remaining photos (less than 10)
  while (photoIdx < photoSlides.length) {
    ordered.push({ id: photoSlides[photoIdx].id, dur: 4000 });
    photoIdx++;
  }

  const totalMs = ordered.reduce((sum, o) => sum + o.dur, 0);
  console.log(`\nFinal: ${ordered.length} slides, ${(totalMs / 60000).toFixed(1)} min loop`);

  // Update sort_order and durationMs
  console.log("Updating...");
  for (let i = 0; i < ordered.length; i++) {
    const { id, dur } = ordered[i];
    const slide = all.find((s) => s.id === id);
    const slideData = slide ? { ...slide.data, durationMs: dur } : { durationMs: dur };

    await supabase
      .from("slideshow_slides")
      .update({ sort_order: i, data: slideData, updated_at: new Date().toISOString() })
      .eq("id", id);

    if ((i + 1) % 100 === 0 || i === ordered.length - 1) {
      console.log(`  ${i + 1}/${ordered.length}`);
    }
  }

  // Show first 30 for verification
  console.log("\nFirst 30 slides:");
  for (let i = 0; i < Math.min(30, ordered.length); i++) {
    const { id, dur } = ordered[i];
    const slide = all.find((s) => s.id === id);
    const st = slide?.slide_type || "?";
    const isCollage = st === "photo" && Array.isArray(slide?.data?.photos);
    const label = isCollage ? "COLLAGE" : st.toUpperCase();
    let detail = "";
    if (st === "title") detail = (slide?.data?.heading || "").split("\n")[0].slice(0, 35);
    else if (st === "qr") detail = (slide?.data?.heading || "").slice(0, 35);
    else if (st === "year") detail = `Year ${slide?.data?.year || ""}`;
    console.log(`  #${String(i).padStart(3)}  [${label.padEnd(8)}]  ${dur / 1000}s  ${detail}`);
  }

  console.log("\n✅ Done!");
}

reorder().catch(console.error);
