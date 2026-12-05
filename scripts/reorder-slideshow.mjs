/**
 * Reorder slideshow: every 10 photo/collage slides, insert a welcome (10s)
 * then a QR donate (20s). Cycles through available title/year and QR slides.
 *
 * Pattern: 10 photos → welcome → 10 photos → QR → repeat
 *
 * Durations:
 *   - Photo/collage: 4s (4000ms)
 *   - Welcome (title/year): 10s (10000ms)
 *   - QR donate: 20s (20000ms)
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
  // Fetch all slides
  const { data: all, error } = await supabase
    .from("slideshow_slides")
    .select("*")
    .order("sort_order");

  if (error) { console.error(error); process.exit(1); }

  // Categorize
  const photoSlides = [];  // collages + single photos (4s)
  const welcomeSlides = []; // titles + years (10s)
  const qrSlides = [];      // QR donate (20s)

  for (const s of all) {
    const isCollage = s.slide_type === "photo" && Array.isArray(s.data?.photos);
    if (s.slide_type === "title" || s.slide_type === "year") {
      welcomeSlides.push(s);
    } else if (s.slide_type === "qr") {
      qrSlides.push(s);
    } else {
      // photo (single or collage), flyer — all treated as photo slides
      photoSlides.push(s);
    }
  }

  console.log(`Photo slides: ${photoSlides.length}`);
  console.log(`Welcome slides (title+year): ${welcomeSlides.length}`);
  console.log(`QR donate slides: ${qrSlides.length}`);

  // Build the ordered sequence
  const ordered = [];
  let photoIdx = 0;
  let welcomeIdx = 0;
  let qrIdx = 0;
  let insertWelcomeNext = true; // alternate: welcome, then QR

  while (photoIdx < photoSlides.length) {
    // Add 10 photo slides
    for (let i = 0; i < 10 && photoIdx < photoSlides.length; i++) {
      ordered.push({ slide: photoSlides[photoIdx], durationMs: 4000 });
      photoIdx++;
    }

    // Insert a special slide (alternating welcome / QR)
    if (insertWelcomeNext && welcomeSlides.length > 0) {
      const ws = welcomeSlides[welcomeIdx % welcomeSlides.length];
      ordered.push({ slide: ws, durationMs: 10000 });
      welcomeIdx++;
    } else if (qrSlides.length > 0) {
      const qs = qrSlides[qrIdx % qrSlides.length];
      ordered.push({ slide: qs, durationMs: 20000 });
      qrIdx++;
    }
    insertWelcomeNext = !insertWelcomeNext;
  }

  console.log(`\nFinal order: ${ordered.length} slides`);
  console.log(`  Welcome insertions: ${welcomeIdx} (cycling ${welcomeSlides.length} slides)`);
  console.log(`  QR insertions: ${qrIdx} (cycling ${qrSlides.length} slides)`);

  // Calculate timing
  const totalMs = ordered.reduce((sum, o) => sum + o.durationMs, 0);
  const totalMin = (totalMs / 60000).toFixed(1);
  console.log(`  Total loop time: ${totalMin} minutes`);

  // Update sort_order and durationMs for each slide
  console.log("\nUpdating sort_order and durations...");
  for (let i = 0; i < ordered.length; i++) {
    const { slide, durationMs } = ordered[i];
    const newData = { ...slide.data, durationMs };

    const { error: updateError } = await supabase
      .from("slideshow_slides")
      .update({ sort_order: i, data: newData, updated_at: new Date().toISOString() })
      .eq("id", slide.id);

    if (updateError) {
      console.error(`  Failed to update slide ${slide.id}:`, updateError.message);
    }

    if ((i + 1) % 50 === 0 || i === ordered.length - 1) {
      console.log(`  Updated ${i + 1}/${ordered.length}`);
    }
  }

  console.log("\n✅ Done! Slideshow reordered.");
}

reorder().catch(console.error);
