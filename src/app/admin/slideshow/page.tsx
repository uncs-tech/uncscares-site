"use client";

import { useState, useEffect, useCallback } from "react";
import { useMsal } from "@azure/msal-react";
import {
  type SlideRow,
  type SlideshowRow,
  type SlideType,
  type Slide,
  rowToSlide,
  DEFAULT_DURATION_MS,
  C,
} from "@/lib/slideshow-types";
import {
  TitleCard,
  PhotoCard,
  YearCard,
  FlyerCard,
  QrCard,
  CollageCard,
} from "@/components/slideshow/SlideRenderers";

/* ---------- Helpers ---------- */

/* WHY: DB stores collage slides as slide_type="photo" with photos[] in data.
   This helper resolves the effective type for display and editing. */
function effectiveType(row: SlideRow): SlideType {
  if (row.slide_type === "photo" && Array.isArray((row.data as Record<string, unknown>).photos)) {
    return "collage";
  }
  return row.slide_type as SlideType;
}

/* ---------- Constants ---------- */

const SLIDE_TYPE_LABELS: Record<SlideType, string> = {
  title: "Title",
  photo: "Photo",
  year: "Year",
  flyer: "Flyer",
  qr: "QR Code",
  collage: "Collage",
};

const SLIDE_TYPE_COLORS: Record<SlideType, string> = {
  title: "#6366f1",
  photo: "#059669",
  year: "#d97706",
  flyer: "#dc2626",
  qr: "#7c3aed",
  collage: "#0891b2",
};

/* ---------- Main Page ---------- */

/* WHY: 50 slides per page keeps the browser stable — 736 slides with
   thumbnails was crashing the tab. Pagination lets you navigate and
   still bulk-manage the full set. */
const PAGE_SIZE = 50;

/* ---------- Top-level page — slideshow picker + editor ---------- */

export default function AdminSlideshowPage() {
  const { accounts } = useMsal();
  const userName = accounts[0]?.name || "Admin";
  const [selectedSlideshow, setSelectedSlideshow] = useState<(SlideshowRow & { slide_count?: number }) | null>(null);
  const [viewMode, setViewMode] = useState<"slides" | "gallery">("slides");

  if (selectedSlideshow) {
    if (viewMode === "gallery") {
      return (
        <GalleryEditor
          slideshow={selectedSlideshow}
          userName={userName}
          onBack={() => { setSelectedSlideshow(null); setViewMode("slides"); }}
          onSwitchToSlides={() => setViewMode("slides")}
        />
      );
    }
    return (
      <SlideshowEditor
        slideshow={selectedSlideshow}
        userName={userName}
        onBack={() => { setSelectedSlideshow(null); setViewMode("slides"); }}
        onSwitchToGallery={() => setViewMode("gallery")}
      />
    );
  }

  return (
    <SlideshowPicker
      userName={userName}
      onSelect={(s) => setSelectedSlideshow(s)}
      onSelectGallery={(s) => { setSelectedSlideshow(s); setViewMode("gallery"); }}
    />
  );
}

/* ---------- Slideshow Picker ---------- */

function SlideshowPicker({
  userName,
  onSelect,
  onSelectGallery,
}: {
  userName: string;
  onSelect: (s: SlideshowRow & { slide_count?: number }) => void;
  onSelectGallery: (s: SlideshowRow & { slide_count?: number }) => void;
}) {
  const [slideshows, setSlideshows] = useState<(SlideshowRow & { slide_count?: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [message, setMessage] = useState<{ text: string; type: "ok" | "err" } | null>(null);

  const flash = (text: string, type: "ok" | "err" = "ok") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const fetchSlideshows = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/slideshows");
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setSlideshows(data);
    } catch {
      flash("Failed to load slideshows", "err");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSlideshows(); }, [fetchSlideshows]);

  async function createSlideshow() {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/admin/slideshows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim() }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create");
      }
      const created = await res.json();
      setSlideshows((prev) => [{ ...created, slide_count: 0 }, ...prev]);
      setNewName("");
      flash("Slideshow created");
    } catch (err) {
      flash(err instanceof Error ? err.message : "Failed to create slideshow", "err");
    } finally {
      setCreating(false);
    }
  }

  async function deleteSlideshow(id: string, name: string) {
    if (!confirm(`Delete "${name}" and ALL its slides? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/admin/slideshows/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      setSlideshows((prev) => prev.filter((s) => s.id !== id));
      flash("Slideshow deleted");
    } catch {
      flash("Failed to delete slideshow", "err");
    }
  }

  return (
    <div className="min-h-screen" style={{ background: "#f8fafc" }}>
      <header className="sticky top-0 z-30 px-6 py-4 flex items-center justify-between" style={{ background: C.deepBlue }}>
        <div>
          <h1 className="text-lg font-bold text-white">Slideshow Manager</h1>
          <p className="text-xs text-white/60">{userName}</p>
        </div>
      </header>

      {message && (
        <div
          className="fixed top-20 right-6 z-50 px-4 py-2 rounded text-sm font-medium text-white shadow-lg"
          style={{ background: message.type === "ok" ? "#059669" : "#dc2626" }}
        >
          {message.text}
        </div>
      )}

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Create new slideshow */}
        <div className="flex gap-3 mb-8">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && createSlideshow()}
            placeholder="New slideshow name..."
            className="flex-1 px-4 py-3 text-sm border border-gray-200 rounded-lg"
          />
          <button
            onClick={createSlideshow}
            disabled={creating || !newName.trim()}
            className="px-6 py-3 text-sm font-semibold rounded-lg text-white transition-colors disabled:opacity-50"
            style={{ background: C.deepBlue }}
          >
            {creating ? "Creating..." : "Create Slideshow"}
          </button>
        </div>

        {/* Slideshow list */}
        {loading ? (
          <div className="text-center py-20 text-gray-400 text-sm">Loading...</div>
        ) : slideshows.length === 0 ? (
          <div className="text-center py-20 text-gray-400 text-sm">No slideshows yet. Create one above.</div>
        ) : (
          <div className="grid gap-4">
            {slideshows.map((show) => (
              <div
                key={show.id}
                className="flex items-center justify-between bg-white rounded-lg border border-gray-200 px-6 py-4 hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer"
                onClick={() => onSelect(show)}
              >
                <div>
                  <h2 className="text-base font-semibold text-gray-800">{show.name}</h2>
                  <p className="text-xs text-gray-400 mt-1">
                    {show.slide_count ?? 0} slide{(show.slide_count ?? 0) !== 1 ? "s" : ""}
                    {" · "}slug: {show.slug}
                    {" · "}created {new Date(show.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={(e) => { e.stopPropagation(); onSelect(show); }}
                    className="px-4 py-2 text-xs font-medium rounded border border-gray-200 text-gray-600 hover:bg-gray-50"
                  >
                    Edit Slides
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); onSelectGallery(show); }}
                    className="px-4 py-2 text-xs font-medium rounded border border-teal-200 text-teal-600 hover:bg-teal-50"
                  >
                    Gallery Photos
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteSlideshow(show.id, show.name); }}
                    className="px-3 py-2 text-xs font-medium rounded border border-red-200 text-red-500 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Slide Editor (scoped to one slideshow) ---------- */

function SlideshowEditor({
  slideshow,
  userName,
  onBack,
  onSwitchToGallery,
}: {
  slideshow: SlideshowRow;
  userName: string;
  onBack: () => void;
  onSwitchToGallery: () => void;
}) {
  const [slides, setSlides] = useState<SlideRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingSlide, setEditingSlide] = useState<SlideRow | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "ok" | "err" } | null>(null);
  const [page, setPage] = useState(0);

  const flash = (text: string, type: "ok" | "err" = "ok") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  /* ---------- Data fetching ---------- */

  const fetchSlides = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/slideshow?slideshow_id=${slideshow.id}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setSlides(data);
    } catch {
      flash("Failed to load slides", "err");
    } finally {
      setLoading(false);
    }
  }, [slideshow.id]);

  useEffect(() => { fetchSlides(); }, [fetchSlides]);

  /* ---------- CRUD helpers ---------- */

  async function createSlide(type: SlideType) {
    setSaving(true);
    setShowAddMenu(false);

    const defaults: Record<SlideType, Record<string, unknown>> = {
      title: { heading: "New Title Slide", subheading: "", label: "" },
      photo: { src: "", heading: "", subheading: "" },
      year: { year: "2026", caption: "", photos: [] },
      flyer: { src: "" },
      qr: { src: "", heading: "Scan to Donate", subheading: "" },
      collage: { photos: [] },
    };

    try {
      const res = await fetch("/api/admin/slideshow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slide_type: type, data: defaults[type], slideshow_id: slideshow.id }),
      });
      if (!res.ok) throw new Error("Failed to create");
      const created = await res.json();
      setSlides((prev) => [...prev, created]);
      setEditingSlide(created);
      flash(`${SLIDE_TYPE_LABELS[type]} slide created`);
    } catch {
      flash("Failed to create slide", "err");
    } finally {
      setSaving(false);
    }
  }

  async function updateSlide(id: string, updates: Partial<SlideRow>) {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/slideshow/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update");
      const updated = await res.json();
      setSlides((prev) => prev.map((s) => (s.id === id ? updated : s)));
      setEditingSlide(updated);
      flash("Saved");
    } catch {
      flash("Failed to save", "err");
    } finally {
      setSaving(false);
    }
  }

  async function deleteSlide(id: string) {
    if (!confirm("Delete this slide?")) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/slideshow/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      setSlides((prev) => prev.filter((s) => s.id !== id));
      if (editingSlide?.id === id) setEditingSlide(null);
      flash("Slide deleted");
    } catch {
      flash("Failed to delete", "err");
    } finally {
      setSaving(false);
    }
  }

  async function moveSlide(id: string, direction: "up" | "down") {
    const idx = slides.findIndex((s) => s.id === id);
    if (idx < 0) return;
    const newIdx = direction === "up" ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= slides.length) return;

    const reordered = [...slides];
    [reordered[idx], reordered[newIdx]] = [reordered[newIdx], reordered[idx]];
    setSlides(reordered);

    try {
      await fetch("/api/admin/slideshow/reorder", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: reordered.map((s) => s.id) }),
      });
    } catch {
      flash("Failed to save order", "err");
      fetchSlides();
    }
  }

  async function bulkDelete(ids: string[]) {
    if (ids.length === 0) return;
    if (!confirm(`Delete ${ids.length} slides? This cannot be undone.`)) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/slideshow/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) throw new Error("Failed to delete");
      const result = await res.json();
      setSlides((prev) => prev.filter((s) => !ids.includes(s.id)));
      if (editingSlide && ids.includes(editingSlide.id)) setEditingSlide(null);
      flash(`Deleted ${result.deleted} slides`);
      /* WHY: If we deleted all slides on the current page, go back a page */
      setPage((p) => Math.min(p, Math.max(0, Math.ceil((slides.length - ids.length) / PAGE_SIZE) - 1)));
    } catch {
      flash("Failed to delete slides", "err");
    } finally {
      setSaving(false);
    }
  }

  async function publishAll() {
    if (!confirm("Publish all slides? This makes them live on the public slideshow.")) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/slideshow/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slideshow_id: slideshow.id }),
      });
      if (!res.ok) throw new Error("Failed to publish");
      await fetchSlides();
      flash("All slides published");
    } catch {
      flash("Failed to publish", "err");
    } finally {
      setSaving(false);
    }
  }

  /* ---------- Image upload ---------- */

  async function uploadImage(file: File): Promise<string | null> {
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/admin/slideshow/upload", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      const { url } = await res.json();
      return url;
    } catch {
      flash("Image upload failed", "err");
      return null;
    }
  }

  /* ---------- Preview mode ---------- */

  if (previewMode) {
    return (
      <SlideshowPreview
        slides={slides.map(rowToSlide)}
        onClose={() => setPreviewMode(false)}
      />
    );
  }

  /* ---------- Render ---------- */

  return (
    <div className="min-h-screen" style={{ background: "#f8fafc" }}>
      {/* Header */}
      <header className="sticky top-0 z-30 px-6 py-4 flex items-center justify-between" style={{ background: C.deepBlue }}>
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="text-white/60 hover:text-white transition-colors text-sm"
          >
            ← Slideshows
          </button>
          <span className="text-white/30">/</span>
          <div>
            <h1 className="text-lg font-bold text-white">{slideshow.name}</h1>
            <p className="text-xs text-white/60">{userName}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <a
            href={`/gallery/${slideshow.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 text-sm font-medium rounded border border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/20 transition-colors"
          >
            View Gallery
          </a>
          <button
            onClick={onSwitchToGallery}
            className="px-4 py-2 text-sm font-medium rounded border border-teal-400/50 text-teal-200 hover:bg-teal-500/20 transition-colors"
          >
            Gallery Photos
          </button>
          <button
            onClick={() => setPreviewMode(true)}
            className="px-4 py-2 text-sm font-medium rounded border border-white/30 text-white hover:bg-white/10 transition-colors"
          >
            Preview
          </button>
          <button
            onClick={publishAll}
            disabled={saving}
            className="px-4 py-2 text-sm font-semibold rounded text-white transition-colors"
            style={{ background: "#059669" }}
          >
            Publish All
          </button>
        </div>
      </header>

      {/* Flash message */}
      {message && (
        <div
          className="fixed top-20 right-6 z-50 px-4 py-2 rounded text-sm font-medium text-white shadow-lg"
          style={{ background: message.type === "ok" ? "#059669" : "#dc2626" }}
        >
          {message.text}
        </div>
      )}

      {/* Full-height split pane layout */}
      <div className="flex" style={{ height: "calc(100vh - 64px)" }}>
        {/* Left: scrollable slide list */}
        <div className="w-[340px] shrink-0 border-r border-gray-200 flex flex-col bg-white">
          {/* Toolbar */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <p className="text-xs font-medium" style={{ color: "#64748b" }}>
              {slides.length} slide{slides.length !== 1 ? "s" : ""}
              {slides.some((s) => s.is_draft) && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold text-amber-700 bg-amber-100">
                  Drafts
                </span>
              )}
            </p>
            <div className="relative">
              <button
                onClick={() => setShowAddMenu(!showAddMenu)}
                className="px-3 py-1.5 text-xs font-semibold rounded text-white transition-colors"
                style={{ background: C.brightBlue }}
              >
                + Add
              </button>
              {showAddMenu && (
                <div className="absolute right-0 mt-2 w-44 bg-white rounded-lg shadow-xl border border-gray-200 py-1 z-20">
                  {(Object.keys(SLIDE_TYPE_LABELS) as SlideType[]).map((type) => (
                    <button
                      key={type}
                      onClick={() => createSlide(type)}
                      className="w-full text-left px-3 py-1.5 text-xs hover:bg-gray-50 flex items-center gap-2"
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: SLIDE_TYPE_COLORS[type] }}
                      />
                      {SLIDE_TYPE_LABELS[type]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Scrollable slide list — paginated to prevent browser crashes */}
          <div className="flex-1 overflow-y-auto py-1">
            {loading ? (
              <div className="text-center py-20 text-gray-400 text-sm">Loading...</div>
            ) : slides.length === 0 ? (
              <div className="text-center py-20 text-gray-400 text-sm">No slides yet.</div>
            ) : (
              slides.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((slide, pageIdx) => {
                const globalIdx = page * PAGE_SIZE + pageIdx;
                return (
                  <SlideListItem
                    key={slide.id}
                    slide={slide}
                    index={globalIdx}
                    total={slides.length}
                    isSelected={editingSlide?.id === slide.id}
                    onSelect={() => setEditingSlide(slide)}
                    onMove={(dir) => moveSlide(slide.id, dir)}
                    onDelete={() => deleteSlide(slide.id)}
                  />
                );
              })
            )}
          </div>

          {/* Pagination + bulk actions */}
          <div className="px-4 py-2 border-t border-gray-100 space-y-2">
            {slides.length > PAGE_SIZE && (
              <div className="flex items-center justify-between text-xs">
                <button
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="px-2 py-1 rounded border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30"
                >
                  &larr; Prev
                </button>
                <span className="text-gray-400">
                  {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, slides.length)} of {slides.length}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(Math.ceil(slides.length / PAGE_SIZE) - 1, p + 1))}
                  disabled={(page + 1) * PAGE_SIZE >= slides.length}
                  className="px-2 py-1 rounded border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30"
                >
                  Next &rarr;
                </button>
              </div>
            )}
            {slides.length > 0 && (
              <div className="flex gap-2 text-xs">
                <button
                  onClick={() => {
                    const pageIds = slides.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((s) => s.id);
                    bulkDelete(pageIds);
                  }}
                  disabled={saving}
                  className="px-2 py-1 rounded border border-red-200 text-red-500 hover:bg-red-50 disabled:opacity-30"
                >
                  Delete Page ({Math.min(PAGE_SIZE, slides.length - page * PAGE_SIZE)})
                </button>
                <button
                  onClick={() => {
                    const collageIds = slides.filter((s) => effectiveType(s) === "collage").map((s) => s.id);
                    bulkDelete(collageIds);
                  }}
                  disabled={saving || slides.filter((s) => effectiveType(s) === "collage").length === 0}
                  className="px-2 py-1 rounded border border-red-200 text-red-500 hover:bg-red-50 disabled:opacity-30"
                >
                  Delete All Collage ({slides.filter((s) => effectiveType(s) === "collage").length})
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: editor + preview */}
        <div className="flex-1 overflow-y-auto">
          {editingSlide ? (
            <SlideEditor
              slide={editingSlide}
              saving={saving}
              onSave={(updates) => updateSlide(editingSlide.id, updates)}
              onUpload={uploadImage}
              onClose={() => setEditingSlide(null)}
            />
          ) : (
            <div className="h-full flex items-center justify-center text-gray-300 text-sm">
              Select a slide to edit
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Slide list item ---------- */

/* WHY: Extract the first image URL from any slide type so we can show
   a thumbnail in the list. Returns empty string if no image exists. */
function getThumbUrl(data: Record<string, unknown>): string {
  if (typeof data.src === "string" && data.src) return data.src;
  if (Array.isArray(data.photos) && typeof data.photos[0] === "string") return data.photos[0];
  return "";
}

function SlideListItem({
  slide,
  index,
  total,
  isSelected,
  onSelect,
  onMove,
  onDelete,
}: {
  slide: SlideRow;
  index: number;
  total: number;
  isSelected: boolean;
  onSelect: () => void;
  onMove: (dir: "up" | "down") => void;
  onDelete: () => void;
}) {
  const data = slide.data as Record<string, unknown>;
  const label =
    (data.heading as string) ||
    (data.year as string) ||
    (data.src ? "Image" : "") ||
    "Untitled";
  const thumb = getThumbUrl(data);
  const eType = effectiveType(slide);

  return (
    <div
      onClick={onSelect}
      className="flex items-center gap-2 px-3 py-2 mx-1 rounded cursor-pointer transition-all"
      style={{
        background: isSelected ? "#e8eeff" : "transparent",
        borderLeft: isSelected ? `3px solid ${C.brightBlue}` : "3px solid transparent",
      }}
    >
      {/* Reorder buttons */}
      <div className="flex flex-col gap-0.5">
        <button
          onClick={(e) => { e.stopPropagation(); onMove("up"); }}
          disabled={index === 0}
          className="text-gray-400 hover:text-gray-700 disabled:opacity-20 text-xs leading-none"
        >
          &#9650;
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onMove("down"); }}
          disabled={index === total - 1}
          className="text-gray-400 hover:text-gray-700 disabled:opacity-20 text-xs leading-none"
        >
          &#9660;
        </button>
      </div>

      {/* Order number */}
      <span className="text-xs font-mono text-gray-400 w-6 text-center">{index + 1}</span>

      {/* Thumbnail — shows the first image for photo/flyer/qr/collage/year slides */}
      {thumb ? (
        <div className="w-12 h-9 rounded overflow-hidden shrink-0 border border-gray-200 relative bg-gray-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumb}
            alt=""
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        </div>
      ) : (
        <div
          className="w-12 h-9 rounded shrink-0 flex items-center justify-center"
          style={{ background: SLIDE_TYPE_COLORS[eType] + "20" }}
        >
          <span className="text-[10px] font-bold uppercase" style={{ color: SLIDE_TYPE_COLORS[eType] }}>
            {eType === "title" ? "Tt" : eType === "qr" ? "QR" : "—"}
          </span>
        </div>
      )}

      {/* Type badge */}
      <span
        className="px-2 py-0.5 rounded text-[10px] font-bold uppercase text-white shrink-0"
        style={{ background: SLIDE_TYPE_COLORS[eType] }}
      >
        {eType}
      </span>

      {/* Label */}
      <span className="text-sm font-medium text-gray-700 truncate flex-1">
        {typeof label === "string" ? label.split("\n")[0] : "Untitled"}
      </span>

      {/* Draft indicator */}
      {slide.is_draft && (
        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold text-amber-700 bg-amber-100">
          DRAFT
        </span>
      )}

      {/* Duration */}
      <span className="text-xs text-gray-400">
        {((data.durationMs as number) || DEFAULT_DURATION_MS) / 1000}s
      </span>

      {/* Delete */}
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(); }}
        className="text-gray-300 hover:text-red-500 transition-colors text-sm"
        title="Delete slide"
      >
        &times;
      </button>
    </div>
  );
}

/* ---------- Slide editor ---------- */

function SlideEditor({
  slide,
  saving,
  onSave,
  onUpload,
  onClose,
}: {
  slide: SlideRow;
  saving: boolean;
  onSave: (updates: Partial<SlideRow>) => void;
  onUpload: (file: File) => Promise<string | null>;
  onClose: () => void;
}) {
  const [data, setData] = useState<Record<string, unknown>>(slide.data as Record<string, unknown>);
  const [isDraft, setIsDraft] = useState(slide.is_draft);
  const [uploading, setUploading] = useState(false);

  // Reset form when slide changes
  useEffect(() => {
    setData(slide.data as Record<string, unknown>);
    setIsDraft(slide.is_draft);
  }, [slide.id, slide.data, slide.is_draft]);

  function updateField(key: string, value: unknown) {
    setData((prev) => ({ ...prev, [key]: value }));
  }

  function handleSave() {
    onSave({ data, is_draft: isDraft });
  }

  async function handleImageUpload(key: string) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp,image/gif";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      setUploading(true);
      const url = await onUpload(file);
      if (url) updateField(key, url);
      setUploading(false);
    };
    input.click();
  }

  async function handlePhotosUpload(index: number) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp,image/gif";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      setUploading(true);
      const url = await onUpload(file);
      if (url) {
        const photos = [...((data.photos as string[]) || [])];
        photos[index] = url;
        updateField("photos", photos);
      }
      setUploading(false);
    };
    input.click();
  }

  const type = effectiveType(slide);

  // Build a live preview Slide object from current editor state
  const previewSlide: Slide = { type: type, ...data } as Slide;

  return (
    <div className="h-full flex flex-col">
      {/* Live preview */}
      <div className="relative w-full overflow-hidden border-b border-gray-200 shrink-0" style={{ aspectRatio: "16/9" }}>
        <div className="absolute inset-0">
          {previewSlide.type === "title" && <TitleCard slide={previewSlide} />}
          {previewSlide.type === "photo" && <PhotoCard slide={previewSlide} />}
          {previewSlide.type === "year" && <YearCard slide={previewSlide} />}
          {previewSlide.type === "flyer" && <FlyerCard slide={previewSlide} />}
          {previewSlide.type === "qr" && <QrCard slide={previewSlide} />}
          {previewSlide.type === "collage" && <CollageCard slide={previewSlide} />}
        </div>
      </div>

      {/* Editor header */}
      <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className="px-2 py-0.5 rounded text-[10px] font-bold uppercase text-white"
            style={{ background: SLIDE_TYPE_COLORS[type] }}
          >
            {type}
          </span>
          <span className="text-sm font-semibold text-gray-700">Edit Slide</span>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg">&times;</button>
      </div>

      <div className="p-5 space-y-4 flex-1 overflow-y-auto">
        {/* Common: draft toggle */}
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={!isDraft}
            onChange={(e) => setIsDraft(!e.target.checked)}
            className="rounded"
          />
          <span className="text-gray-600">Published (visible in public slideshow)</span>
        </label>

        {/* Type-specific fields */}
        {(type === "title" || type === "photo" || type === "qr") && (
          <Field
            label="Heading"
            value={(data.heading as string) || ""}
            onChange={(v) => updateField("heading", v)}
            multiline
          />
        )}

        {(type === "title" || type === "photo" || type === "qr") && (
          <Field
            label="Subheading"
            value={(data.subheading as string) || ""}
            onChange={(v) => updateField("subheading", v)}
          />
        )}

        {type === "title" && (
          <Field
            label="Label (small text above heading)"
            value={(data.label as string) || ""}
            onChange={(v) => updateField("label", v)}
          />
        )}

        {type === "year" && (
          <>
            <Field
              label="Year"
              value={(data.year as string) || ""}
              onChange={(v) => updateField("year", v)}
            />
            <Field
              label="Caption"
              value={(data.caption as string) || ""}
              onChange={(v) => updateField("caption", v)}
            />
          </>
        )}

        {/* Image upload for photo/flyer/qr */}
        {(type === "photo" || type === "flyer" || type === "qr") && (
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
              Image
            </label>
            {typeof data.src === "string" && data.src && (
              <div className="mb-2 rounded overflow-hidden border border-gray-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={data.src} alt="" className="w-full h-32 object-cover" />
              </div>
            )}
            <button
              onClick={() => handleImageUpload("src")}
              disabled={uploading}
              className="px-3 py-1.5 text-xs font-medium rounded border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              {uploading ? "Uploading..." : data.src ? "Replace Image" : "Upload Image"}
            </button>
            <Field
              label="Or paste image URL"
              value={(data.src as string) || ""}
              onChange={(v) => updateField("src", v)}
            />
          </div>
        )}

        {/* Year photos (up to 3) */}
        {type === "year" && (
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Photos (up to 3)
            </label>
            {[0, 1, 2].map((i) => {
              const photos = (data.photos as string[]) || [];
              return (
                <div key={i} className="flex items-center gap-2 mb-2">
                  <span className="text-xs text-gray-400 w-4">{i + 1}.</span>
                  {photos[i] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photos[i]} alt="" className="w-12 h-12 object-cover rounded" />
                  )}
                  <input
                    type="text"
                    value={photos[i] || ""}
                    onChange={(e) => {
                      const updated = [...photos];
                      updated[i] = e.target.value;
                      updateField("photos", updated);
                    }}
                    placeholder="Image URL"
                    className="flex-1 px-2 py-1 text-xs border border-gray-200 rounded"
                  />
                  <button
                    onClick={() => handlePhotosUpload(i)}
                    disabled={uploading}
                    className="px-2 py-1 text-[10px] font-medium rounded border border-gray-300 text-gray-500 hover:bg-gray-50"
                  >
                    Upload
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Collage photos (up to 4) */}
        {type === "collage" && (
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Photos (up to 4)
            </label>
            {[0, 1, 2, 3].map((i) => {
              const photos = (data.photos as string[]) || [];
              return (
                <div key={i} className="flex items-center gap-2 mb-2">
                  <span className="text-xs text-gray-400 w-4">{i + 1}.</span>
                  {photos[i] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photos[i]}
                      alt=""
                      className="w-12 h-12 object-cover rounded border border-gray-200"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                    />
                  )}
                  <input
                    type="text"
                    value={photos[i] || ""}
                    onChange={(e) => {
                      const updated = [...photos];
                      updated[i] = e.target.value;
                      updateField("photos", updated);
                    }}
                    placeholder="Image URL"
                    className="flex-1 px-2 py-1 text-xs border border-gray-200 rounded"
                  />
                  <button
                    onClick={() => handlePhotosUpload(i)}
                    disabled={uploading}
                    className="px-2 py-1 text-[10px] font-medium rounded border border-gray-300 text-gray-500 hover:bg-gray-50"
                  >
                    Upload
                  </button>
                  {photos[i] && (
                    <button
                      onClick={() => {
                        const updated = photos.filter((_, idx) => idx !== i);
                        updateField("photos", updated);
                      }}
                      className="px-2 py-1 text-[10px] font-medium rounded border border-red-200 text-red-500 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Duration */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
            Duration (seconds)
          </label>
          <input
            type="number"
            min={1}
            max={120}
            value={((data.durationMs as number) || DEFAULT_DURATION_MS) / 1000}
            onChange={(e) => updateField("durationMs", Number(e.target.value) * 1000)}
            className="w-24 px-2 py-1.5 text-sm border border-gray-200 rounded"
          />
        </div>
      </div>

      {/* Save button */}
      <div className="px-5 py-3 border-t border-gray-100 flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-5 py-2 text-sm font-semibold rounded text-white transition-colors disabled:opacity-50"
          style={{ background: C.deepBlue }}
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}

/* ---------- Field component ---------- */

function Field({
  label,
  value,
  onChange,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
        {label}
      </label>
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg resize-none"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
        />
      )}
    </div>
  );
}

/* ---------- Slideshow preview ---------- */

function SlideshowPreview({ slides, onClose }: { slides: Slide[]; onClose: () => void }) {
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const next = useCallback(() => {
    setCurrent((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prev = useCallback(() => {
    setCurrent((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (isPaused || slides.length === 0) return;
    const duration = slides[current]?.durationMs || DEFAULT_DURATION_MS;
    const timer = setTimeout(next, duration);
    return () => clearTimeout(timer);
  }, [isPaused, current, next, slides]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { onClose(); return; }
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
      if (e.key === "p") setIsPaused((p) => !p);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [next, prev, onClose]);

  if (slides.length === 0) return null;

  const slide = slides[current];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" style={{ background: C.frostWhite }}>
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-50 w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center text-xl hover:bg-black/70"
        style={{ cursor: "pointer" }}
      >
        &times;
      </button>

      {/* Progress bar */}
      <div className="absolute top-0 left-0 right-0 h-1 z-50" style={{ background: C.iceSilver }}>
        <div
          className="h-full transition-all duration-500"
          style={{
            width: `${((current + 1) / slides.length) * 100}%`,
            background: `linear-gradient(90deg, ${C.deepBlue}, ${C.brightBlue})`,
          }}
        />
      </div>

      <div
        key={current}
        style={{ animation: "fadeIn 0.8s ease-out" }}
        className="absolute inset-0"
        onClick={next}
      >
        {slide.type === "title" && <TitleCard slide={slide} />}
        {slide.type === "photo" && <PhotoCard slide={slide} />}
        {slide.type === "year" && <YearCard slide={slide} />}
        {slide.type === "flyer" && <FlyerCard slide={slide} />}
        {slide.type === "qr" && <QrCard slide={slide} />}
        {slide.type === "collage" && <CollageCard slide={slide} />}
      </div>

      <div className="absolute bottom-6 right-8 z-50 text-sm font-medium tracking-wider" style={{ color: C.silverText }}>
        {current + 1} / {slides.length}
      </div>
      <div className="absolute bottom-6 left-8 z-50 text-sm font-medium tracking-wider" style={{ color: C.silverText }}>
        {isPaused ? "PAUSED" : "PREVIEW"} &bull; Press ESC to exit
      </div>
    </div>
  );
}

/* ---------- Gallery Photo Editor ---------- */

interface GalleryPhoto {
  id: string;
  slideshow_id: string;
  url: string;
  caption: string | null;
  sort_order: number;
  created_at: string;
}

function GalleryEditor({
  slideshow,
  userName,
  onBack,
  onSwitchToSlides,
}: {
  slideshow: SlideshowRow;
  userName: string;
  onBack: () => void;
  onSwitchToSlides: () => void;
}) {
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [message, setMessage] = useState<{ text: string; type: "ok" | "err" } | null>(null);

  const flash = (text: string, type: "ok" | "err" = "ok") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const fetchPhotos = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/gallery?slideshow_id=${slideshow.id}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setPhotos(data);
    } catch {
      flash("Failed to load gallery photos", "err");
    } finally {
      setLoading(false);
    }
  }, [slideshow.id]);

  useEffect(() => { fetchPhotos(); }, [fetchPhotos]);

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    if (selected.size === photos.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(photos.map((p) => p.id)));
    }
  }

  async function deleteSelected() {
    if (selected.size === 0) return;
    if (!confirm(`Delete ${selected.size} photo${selected.size > 1 ? "s" : ""}? This cannot be undone.`)) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/gallery", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selected) }),
      });
      if (!res.ok) throw new Error("Failed to delete");
      const result = await res.json();
      setPhotos((prev) => prev.filter((p) => !selected.has(p.id)));
      setSelected(new Set());
      flash(`Deleted ${result.deleted} photo${result.deleted > 1 ? "s" : ""}`);
    } catch {
      flash("Failed to delete photos", "err");
    } finally {
      setSaving(false);
    }
  }

  /* Keyboard navigation for lightbox */
  useEffect(() => {
    if (lightbox === null) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight") setLightbox((p) => p !== null ? (p + 1) % photos.length : null);
      if (e.key === "ArrowLeft") setLightbox((p) => p !== null ? (p - 1 + photos.length) % photos.length : null);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightbox, photos.length]);

  return (
    <div className="min-h-screen" style={{ background: "#f8fafc" }}>
      {/* Header */}
      <header className="sticky top-0 z-30 px-6 py-4 flex items-center justify-between" style={{ background: C.deepBlue }}>
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="text-white/60 hover:text-white transition-colors text-sm"
          >
            &larr; Slideshows
          </button>
          <span className="text-white/30">/</span>
          <div>
            <h1 className="text-lg font-bold text-white">Gallery Photos</h1>
            <p className="text-xs text-white/60">{slideshow.name} &middot; {userName}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onSwitchToSlides}
            className="px-4 py-2 text-sm font-medium rounded border border-white/30 text-white hover:bg-white/10 transition-colors"
          >
            Edit Slides
          </button>
          <a
            href={`/gallery/${slideshow.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 text-sm font-medium rounded border border-white/30 text-white hover:bg-white/10 transition-colors"
          >
            View Gallery
          </a>
        </div>
      </header>

      {/* Flash message */}
      {message && (
        <div
          className="fixed top-20 right-6 z-50 px-4 py-2 rounded text-sm font-medium text-white shadow-lg"
          style={{ background: message.type === "ok" ? "#059669" : "#dc2626" }}
        >
          {message.text}
        </div>
      )}

      {/* Toolbar */}
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <p className="text-sm font-medium text-gray-600">
            {photos.length} photo{photos.length !== 1 ? "s" : ""}
          </p>
          {photos.length > 0 && (
            <button
              onClick={selectAll}
              className="text-xs font-medium text-blue-600 hover:text-blue-800"
            >
              {selected.size === photos.length ? "Deselect All" : "Select All"}
            </button>
          )}
        </div>
        {selected.size > 0 && (
          <button
            onClick={deleteSelected}
            disabled={saving}
            className="px-4 py-2 text-xs font-semibold rounded border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            {saving ? "Deleting..." : `Delete ${selected.size} Selected`}
          </button>
        )}
      </div>

      {/* Photo Grid */}
      <div className="max-w-7xl mx-auto px-6 pb-12">
        {loading ? (
          <div className="text-center py-20 text-gray-400 text-sm">Loading...</div>
        ) : photos.length === 0 ? (
          <div className="text-center py-20 text-gray-400 text-sm">
            No gallery photos uploaded yet.
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {photos.map((photo, i) => (
              <div
                key={photo.id}
                className="group relative aspect-square overflow-hidden rounded cursor-pointer border-2 transition-all"
                style={{
                  borderColor: selected.has(photo.id) ? C.brightBlue : "transparent",
                  background: "#0a1628",
                  borderRadius: "4px",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={`Photo ${i + 1}`}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                  onClick={() => setLightbox(i)}
                />

                {/* Select checkbox */}
                <div
                  className="absolute top-2 left-2 z-10"
                  onClick={(e) => { e.stopPropagation(); toggleSelect(photo.id); }}
                >
                  <div
                    className="w-6 h-6 rounded border-2 flex items-center justify-center transition-colors cursor-pointer"
                    style={{
                      borderColor: selected.has(photo.id) ? C.brightBlue : "rgba(255,255,255,0.5)",
                      background: selected.has(photo.id) ? C.brightBlue : "rgba(0,0,0,0.3)",
                    }}
                  >
                    {selected.has(photo.id) && (
                      <span className="text-white text-xs font-bold">&#10003;</span>
                    )}
                  </div>
                </div>

                {/* Sort order badge */}
                <div className="absolute top-2 right-2 z-10 px-1.5 py-0.5 rounded text-[10px] font-bold text-white/70" style={{ background: "rgba(0,0,0,0.5)" }}>
                  {photo.sort_order}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightbox !== null && photos[lightbox] && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center"
          style={{ background: "rgba(8,15,48,0.95)" }}
          onClick={() => setLightbox(null)}
        >
          <button
            className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full flex items-center justify-center text-white/60 hover:text-white text-2xl"
            style={{ background: "rgba(255,255,255,0.1)" }}
            onClick={() => setLightbox(null)}
          >
            &times;
          </button>
          <button
            className="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full flex items-center justify-center text-white/60 hover:text-white text-xl"
            style={{ background: "rgba(255,255,255,0.1)" }}
            onClick={(e) => { e.stopPropagation(); setLightbox((lightbox - 1 + photos.length) % photos.length); }}
          >
            &#8249;
          </button>
          <button
            className="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full flex items-center justify-center text-white/60 hover:text-white text-xl"
            style={{ background: "rgba(255,255,255,0.1)" }}
            onClick={(e) => { e.stopPropagation(); setLightbox((lightbox + 1) % photos.length); }}
          >
            &#8250;
          </button>
          <div className="max-w-[90vw] max-h-[85vh]" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photos[lightbox].url}
              alt={`Photo ${lightbox + 1}`}
              className="max-w-full max-h-[85vh] object-contain"
            />
          </div>
          <div className="absolute bottom-6 left-0 right-0 flex items-center justify-center gap-6 z-10">
            <span className="text-sm font-medium tracking-wider" style={{ color: "rgba(255,255,255,0.4)" }}>
              {lightbox + 1} / {photos.length}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
