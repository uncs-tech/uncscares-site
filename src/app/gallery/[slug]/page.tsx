"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { C } from "@/lib/slideshow-types";

interface GalleryData {
  name: string;
  slug: string;
  created_at: string;
  photos: string[];
  slide_count: number;
}

export default function GalleryPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [gallery, setGallery] = useState<GalleryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch(`/api/gallery/${slug}`)
      .then((r) => r.json())
      .then((d) => { if (d.photos) setGallery(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  /* WHY: Web Share API for native share on mobile, clipboard fallback on desktop */
  const handleShare = useCallback(async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: gallery?.name || "Event Gallery", url });
      } catch { /* user cancelled */ }
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [gallery]);

  /* WHY: Trigger browser download by creating a temporary link with download attribute */
  function downloadPhoto(url: string) {
    const a = document.createElement("a");
    a.href = url;
    a.download = url.split("/").pop() || "photo.jpg";
    a.click();
  }

  /* Keyboard navigation for lightbox */
  useEffect(() => {
    if (lightbox === null || !gallery) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight") setLightbox((p) => p !== null ? (p + 1) % gallery!.photos.length : null);
      if (e.key === "ArrowLeft") setLightbox((p) => p !== null ? (p - 1 + gallery!.photos.length) % gallery!.photos.length : null);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightbox, gallery]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: C.snowWhite }}>
        <div className="text-center">
          <div className="w-10 h-10 border-4 rounded-full animate-spin mx-auto mb-4"
            style={{ borderColor: C.crystalSilver, borderTopColor: C.divaBlue }} />
          <p className="uppercase tracking-[0.3em] font-medium"
            style={{ color: C.slateBlue, fontFamily: "var(--font-montserrat)", fontSize: "11px" }}>
            Loading Gallery
          </p>
        </div>
      </div>
    );
  }

  if (!gallery) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: C.snowWhite }}>
        <p style={{ color: C.slateBlue, fontFamily: "var(--font-playfair)" }}>Gallery not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: C.snowWhite }}>
      {/* Hero */}
      <div
        className="relative py-16 sm:py-24 px-6 text-center"
        style={{ background: `linear-gradient(180deg, ${C.midnightNavy} 0%, ${C.royalNavy} 100%)` }}
      >
        <p
          className="uppercase tracking-[0.5em] font-medium mb-4"
          style={{ color: C.glacierBlue, fontFamily: "var(--font-montserrat)", fontSize: "11px" }}
        >
          UNCS Cares Foundation
        </p>
        <h1
          className="font-bold leading-[1.1] text-white mb-4"
          style={{ fontFamily: "var(--font-cinzel)", fontSize: "clamp(28px, 6vw, 56px)" }}
        >
          {gallery.name}
        </h1>
        <p
          className="font-medium mb-8"
          style={{ color: C.glacierBlue, fontFamily: "var(--font-playfair)", fontSize: "clamp(16px, 2.5vw, 22px)" }}
        >
          {gallery.photos.length > 0
            ? `${gallery.photos.length} photos from the event`
            : "Event photos coming soon"}
        </p>
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <a
            href={`/holiday-party?show=${gallery.slug}`}
            className="px-6 py-3 font-semibold uppercase tracking-wider text-white transition-colors"
            style={{ background: C.divaBlue, fontFamily: "var(--font-montserrat)", fontSize: "13px", borderRadius: "2px" }}
          >
            Watch Slideshow
          </a>
          <button
            onClick={handleShare}
            className="px-6 py-3 font-semibold uppercase tracking-wider transition-colors border"
            style={{ color: "white", borderColor: C.glacierBlue, fontFamily: "var(--font-montserrat)", fontSize: "13px", borderRadius: "2px" }}
          >
            {copied ? "Link Copied!" : "Share Slideshow"}
          </button>
        </div>
        <div className="flex justify-center mt-4">
          <a
            href="https://donate.stripe.com/5kQ5kDgKW6Yu2Ua8jBaEE01"
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3 font-semibold uppercase tracking-wider transition-colors"
            style={{ background: C.crystalSilver, color: C.royalNavy, fontFamily: "var(--font-montserrat)", fontSize: "13px", borderRadius: "2px" }}
          >
            There&apos;s Still Time to Donate
          </a>
        </div>
      </div>

      {/* Video Section — always visible; event video exists independent of photo uploads */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <div className="text-center mb-6">
          <h2
            className="font-bold mb-2"
            style={{ color: C.royalNavy, fontFamily: "var(--font-cinzel)", fontSize: "clamp(20px, 4vw, 32px)" }}
          >
            Event Video
          </h2>
          <div
            className="w-12 h-0.5 mx-auto rounded-full"
            style={{ background: `linear-gradient(90deg, transparent, ${C.glacierBlue}, transparent)` }}
          />
        </div>
        <div
          className="relative overflow-hidden"
          style={{ background: C.midnightNavy, borderRadius: "4px", aspectRatio: "16/9" }}
        >
          <video
            src="/video/speech.mp4"
            controls
            playsInline
            className="absolute inset-0 w-full h-full object-contain"
          />
        </div>
        <div className="text-center mt-4">
          <a
            href="/video/speech.mp4"
            download
            className="inline-flex items-center gap-2 px-4 py-2 font-semibold uppercase tracking-wider border transition-colors"
            style={{ color: C.slateBlue, borderColor: C.crystalSilver, fontFamily: "var(--font-montserrat)", fontSize: "11px", borderRadius: "2px" }}
          >
            Download Video
          </a>
        </div>
      </div>

      {/* Photo Grid or Empty State */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        {gallery.photos.length > 0 ? (
          <>
            <div className="text-center mb-8">
              <h2
                className="font-bold mb-2"
                style={{ color: C.royalNavy, fontFamily: "var(--font-cinzel)", fontSize: "clamp(20px, 4vw, 32px)" }}
              >
                Event Photos
              </h2>
              <div
                className="w-12 h-0.5 mx-auto rounded-full"
                style={{ background: `linear-gradient(90deg, transparent, ${C.glacierBlue}, transparent)` }}
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {gallery.photos.map((src, i) => (
                <div
                  key={i}
                  className="group relative aspect-square overflow-hidden cursor-pointer"
                  style={{ background: C.midnightNavy, borderRadius: "4px" }}
                  onClick={() => setLightbox(i)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`Event photo ${i + 1}`}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {/* Hover overlay with download button */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-end justify-between p-3 opacity-0 group-hover:opacity-100">
                    <button
                      onClick={(e) => { e.stopPropagation(); downloadPhoto(src); }}
                      className="px-3 py-1.5 font-semibold uppercase tracking-wider text-white"
                      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)", fontFamily: "var(--font-montserrat)", fontSize: "10px", borderRadius: "2px" }}
                    >
                      Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="text-center py-16 sm:py-24">
            <div
              className="w-16 h-16 mx-auto mb-6 rounded-full flex items-center justify-center"
              style={{ background: C.iceBlue }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={C.divaBlue} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
            </div>
            <h2
              className="font-bold mb-3"
              style={{ color: C.royalNavy, fontFamily: "var(--font-cinzel)", fontSize: "clamp(20px, 4vw, 28px)" }}
            >
              Photos Coming Soon
            </h2>
            <p
              className="mb-8 max-w-md mx-auto"
              style={{ color: C.slateBlue, fontFamily: "var(--font-playfair)", fontSize: "16px" }}
            >
              Event photos will be available here after the party. In the meantime, check out the slideshow!
            </p>
            <a
              href={`/holiday-party?show=${gallery.slug}`}
              className="inline-block px-8 py-3 font-semibold uppercase tracking-wider text-white transition-colors"
              style={{ background: C.divaBlue, fontFamily: "var(--font-montserrat)", fontSize: "13px", borderRadius: "2px" }}
            >
              Watch Slideshow
            </a>
          </div>
        )}
      </div>

      {/* Thank You Note */}
      {gallery.photos.length > 0 && (
        <div
          className="relative py-16 sm:py-24 px-6"
          style={{ background: `linear-gradient(180deg, ${C.iceBlue} 0%, ${C.snowWhite} 100%)` }}
        >
          <div className="max-w-2xl mx-auto text-center">
            <p
              className="uppercase tracking-[0.5em] font-medium mb-6"
              style={{ color: C.divaBlue, fontFamily: "var(--font-montserrat)", fontSize: "11px" }}
            >
              From Our Hearts to Yours
            </p>
            <h2
              className="font-bold mb-6"
              style={{ color: C.royalNavy, fontFamily: "var(--font-cinzel)", fontSize: "clamp(24px, 5vw, 40px)" }}
            >
              Thank You
            </h2>
            <div
              className="w-12 h-0.5 mx-auto rounded-full mb-8"
              style={{ background: `linear-gradient(90deg, transparent, ${C.glacierBlue}, transparent)` }}
            />
            <p
              className="leading-relaxed mb-6"
              style={{ color: C.slateBlue, fontFamily: "var(--font-playfair)", fontSize: "clamp(16px, 2vw, 20px)" }}
            >
              This year&apos;s Annual Holiday Bicycle &amp; Toy Drive was made possible by the
              generosity of our donors, volunteers, and the entire UNCS family. Because of you,
              children and families in our community will experience the joy of the holiday season
              with new bicycles, toys, and the knowledge that someone cares.
            </p>
            <p
              className="leading-relaxed mb-6"
              style={{ color: C.slateBlue, fontFamily: "var(--font-playfair)", fontSize: "clamp(16px, 2vw, 20px)" }}
            >
              A special thank you to our partners at the University of Central Florida
              for hosting this incredible evening and to every person who gave their time,
              their resources, and their heart to make it happen.
            </p>
            <p
              className="leading-relaxed mb-10"
              style={{ color: C.slateBlue, fontFamily: "var(--font-playfair)", fontSize: "clamp(16px, 2vw, 20px)" }}
            >
              The drive isn&apos;t over yet. If these photos inspire you, there&apos;s still time
              to make a difference.
            </p>
            <a
              href="https://donate.stripe.com/5kQ5kDgKW6Yu2Ua8jBaEE01"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block px-8 py-3 font-semibold uppercase tracking-wider transition-colors"
              style={{ background: C.crystalSilver, color: C.royalNavy, fontFamily: "var(--font-montserrat)", fontSize: "13px", borderRadius: "2px" }}
            >
              Donate Today
            </a>
            <p
              className="mt-10 italic"
              style={{ color: C.glacierBlue, fontFamily: "var(--font-playfair)", fontSize: "14px" }}
            >
              With gratitude,<br />The UNCS Cares Foundation
            </p>
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center"
          style={{ background: "rgba(8,15,48,0.95)" }}
          onClick={() => setLightbox(null)}
        >
          {/* Close */}
          <button
            className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full flex items-center justify-center text-white/60 hover:text-white text-2xl"
            style={{ background: "rgba(255,255,255,0.1)" }}
            onClick={() => setLightbox(null)}
          >
            &times;
          </button>

          {/* Nav arrows */}
          <button
            className="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full flex items-center justify-center text-white/60 hover:text-white text-xl"
            style={{ background: "rgba(255,255,255,0.1)" }}
            onClick={(e) => { e.stopPropagation(); setLightbox((lightbox - 1 + gallery.photos.length) % gallery.photos.length); }}
          >
            &#8249;
          </button>
          <button
            className="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full flex items-center justify-center text-white/60 hover:text-white text-xl"
            style={{ background: "rgba(255,255,255,0.1)" }}
            onClick={(e) => { e.stopPropagation(); setLightbox((lightbox + 1) % gallery.photos.length); }}
          >
            &#8250;
          </button>

          {/* Image */}
          <div className="max-w-[90vw] max-h-[85vh]" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={gallery.photos[lightbox]}
              alt={`Photo ${lightbox + 1}`}
              className="max-w-full max-h-[85vh] object-contain"
            />
          </div>

          {/* Bottom bar */}
          <div className="absolute bottom-6 left-0 right-0 flex items-center justify-center gap-6 z-10">
            <span
              className="font-medium tracking-wider"
              style={{ color: "rgba(255,255,255,0.4)", fontFamily: "var(--font-montserrat)", fontSize: "12px" }}
            >
              {lightbox + 1} / {gallery.photos.length}
            </span>
            <button
              onClick={(e) => { e.stopPropagation(); downloadPhoto(gallery.photos[lightbox]); }}
              className="px-4 py-2 font-semibold uppercase tracking-wider text-white"
              style={{ background: C.divaBlue, fontFamily: "var(--font-montserrat)", fontSize: "11px", borderRadius: "2px" }}
            >
              Download
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
