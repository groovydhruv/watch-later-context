"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabaseClient";

type Category = "Learning" | "Entertainment" | "Research";
type WatchedFilter = "all" | "watched" | "unwatched";
type CategoryFilter = "all" | Category;

type SavedVideo = {
  id: string;
  url: string;
  note: string;
  category: Category;
  watched: boolean;
  created_at: string;
};

const CATEGORIES: Category[] = ["Learning", "Entertainment", "Research"];

function extractVideoId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) return u.pathname.slice(1);
    return u.searchParams.get("v");
  } catch {
    return null;
  }
}

function thumbnailUrl(url: string): string | null {
  const id = extractVideoId(url);
  return id ? `https://img.youtube.com/vi/${id}/mqdefault.jpg` : null;
}

export default function HomePage() {
  const [videos, setVideos] = useState<SavedVideo[]>([]);
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState<Category>("Learning");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [watchedFilter, setWatchedFilter] = useState<WatchedFilter>("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadVideos = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from("watch_later_items")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setVideos((data as SavedVideo[]) ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadVideos();
  }, [loadVideos]);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return;

    setSaving(true);
    setError(null);
    const { error } = await supabase.from("watch_later_items").insert({
      url: trimmedUrl,
      note: note.trim(),
      category,
      watched: false,
    });

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    await loadVideos();
    setUrl("");
    setNote("");
    setCategory("Learning");
    setSaving(false);
  };

  const handleToggleWatched = async (id: string, currentWatched: boolean) => {
    setVideos((prev) =>
      prev.map((v) => (v.id === id ? { ...v, watched: !v.watched } : v))
    );

    const { error } = await supabase
      .from("watch_later_items")
      .update({ watched: !currentWatched })
      .eq("id", id);

    if (error) {
      setError(error.message);
      await loadVideos();
    }
  };

  const filteredVideos = useMemo(() => {
    return videos
      .filter((v) =>
        categoryFilter === "all" ? true : v.category === categoryFilter
      )
      .filter((v) => {
        if (watchedFilter === "all") return true;
        return watchedFilter === "watched" ? v.watched : !v.watched;
      });
  }, [videos, categoryFilter, watchedFilter]);

  const counts = useMemo(() => {
    const total = videos.length;
    const watched = videos.filter((v) => v.watched).length;
    return { total, watched, unwatched: total - watched };
  }, [videos]);

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white">
      {/* Top bar */}
      <nav className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/10 bg-[#0f0f0f]/95 px-4 py-3 backdrop-blur-md sm:px-6">
        <WatchLaterIcon />
        <h1 className="text-base font-medium tracking-tight sm:text-lg">
          Watch Later
        </h1>
        <span className="hidden text-xs text-neutral-500 sm:inline">
          with Context
        </span>
      </nav>

      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        {/* Stats row */}
        <div className="mb-6 flex gap-3">
          <StatPill label="Total" value={counts.total} />
          <StatPill label="Unwatched" value={counts.unwatched} accent />
          <StatPill label="Watched" value={counts.watched} />
        </div>

        {/* Add form */}
        <section className="mb-8 overflow-hidden rounded-xl border border-white/[0.06] bg-[#1a1a1a]">
          <div className="border-b border-white/[0.06] px-5 py-3">
            <h2 className="text-[13px] font-medium text-neutral-300">
              Save a video
            </h2>
          </div>
          <form className="space-y-4 p-5" onSubmit={handleAdd}>
            <div>
              <input
                type="url"
                required
                placeholder="Paste YouTube URL"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="h-10 w-full rounded-lg border border-white/[0.08] bg-[#121212] px-3 text-sm text-white placeholder-neutral-500 outline-none transition focus:border-red-500/60 focus:ring-1 focus:ring-red-500/30"
              />
            </div>
            <div>
              <textarea
                rows={2}
                placeholder="Why are you saving this? (optional)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full resize-none rounded-lg border border-white/[0.08] bg-[#121212] px-3 py-2.5 text-sm text-white placeholder-neutral-500 outline-none transition focus:border-red-500/60 focus:ring-1 focus:ring-red-500/30"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex gap-1.5">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      category === c
                        ? "bg-white text-black"
                        : "bg-white/[0.06] text-neutral-400 hover:bg-white/[0.1] hover:text-neutral-200"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-red-600 px-4 text-xs font-semibold text-white shadow-lg shadow-red-600/20 transition hover:bg-red-500 disabled:opacity-50"
              >
                {saving ? (
                  <Spinner />
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-3.5 w-3.5"
                  >
                    <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                  </svg>
                )}
                Save
              </button>
            </div>
          </form>
        </section>

        {/* Filters */}
        <section className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex items-center gap-1.5">
            {(["all", ...CATEGORIES] as const).map((c) => (
              <FilterChip
                key={c}
                label={c === "all" ? "All" : c}
                active={categoryFilter === c}
                onClick={() => setCategoryFilter(c)}
              />
            ))}
          </div>
          <div className="h-4 w-px bg-white/10" />
          <div className="flex items-center gap-1.5">
            {(
              [
                ["all", "All"],
                ["unwatched", "Unwatched"],
                ["watched", "Watched"],
              ] as const
            ).map(([val, label]) => (
              <FilterChip
                key={val}
                label={label}
                active={watchedFilter === val}
                onClick={() => setWatchedFilter(val)}
              />
            ))}
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="mb-4 rounded-lg bg-red-500/10 px-4 py-2.5 text-xs text-red-400">
            {error}
          </div>
        )}

        {/* List */}
        <section>
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Spinner size="lg" />
            </div>
          ) : filteredVideos.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-20 text-center">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-10 w-10 text-neutral-700"
              >
                <rect
                  x="3"
                  y="6"
                  width="18"
                  height="12"
                  rx="2"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M10 9.5l5 2.5-5 2.5v-5z"
                  fill="currentColor"
                  opacity="0.5"
                />
              </svg>
              <p className="text-sm text-neutral-500">
                No videos here yet
              </p>
              <p className="text-xs text-neutral-600">
                Paste a YouTube link above to get started
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {filteredVideos.map((video) => (
                <VideoCard
                  key={video.id}
                  video={video}
                  onToggle={() =>
                    handleToggleWatched(video.id, video.watched)
                  }
                />
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

/* ─── Sub-components ────────────────────────────────────────── */

function VideoCard({
  video,
  onToggle,
}: {
  video: SavedVideo;
  onToggle: () => void;
}) {
  const thumb = thumbnailUrl(video.url);
  const timeAgo = formatRelative(video.created_at);

  return (
    <li className="group flex gap-4 rounded-xl border border-white/[0.04] bg-[#181818] p-3 transition hover:border-white/[0.08] hover:bg-[#1f1f1f]">
      {/* Thumbnail */}
      <a
        href={video.url}
        target="_blank"
        rel="noreferrer"
        className="relative block h-20 w-36 shrink-0 overflow-hidden rounded-lg bg-neutral-800 sm:h-[88px] sm:w-40"
      >
        {thumb ? (
          <img
            src={thumb}
            alt=""
            className={`h-full w-full object-cover transition ${
              video.watched ? "opacity-50 grayscale-[40%]" : ""
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-neutral-600">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-8 w-8">
              <path d="M10 9.5l5 2.5-5 2.5v-5z" />
            </svg>
          </div>
        )}
        {video.watched && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5 text-white"
            >
              <path
                d="M5 12l5 5L20 7"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
      </a>

      {/* Info */}
      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div>
          <a
            href={video.url}
            target="_blank"
            rel="noreferrer"
            className={`line-clamp-1 text-sm font-medium leading-snug transition ${
              video.watched
                ? "text-neutral-500"
                : "text-white group-hover:text-red-400"
            }`}
          >
            {video.url}
          </a>
          {video.note && (
            <p
              className={`mt-0.5 line-clamp-2 text-xs leading-relaxed ${
                video.watched ? "text-neutral-600" : "text-neutral-400"
              }`}
            >
              {video.note}
            </p>
          )}
        </div>

        <div className="mt-2 flex items-center gap-2">
          <CategoryBadge category={video.category} />
          <span className="text-[11px] text-neutral-600">{timeAgo}</span>
          <div className="flex-1" />
          <button
            type="button"
            onClick={onToggle}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
              video.watched
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                : "border-white/10 bg-white/[0.04] text-neutral-400 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            {video.watched ? (
              <svg viewBox="0 0 24 24" fill="none" className="h-3 w-3">
                <path
                  d="M5 12l5 5L20 7"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <span className="h-2 w-2 rounded-full border border-neutral-500" />
            )}
            {video.watched ? "Watched" : "Mark watched"}
          </button>
        </div>
      </div>
    </li>
  );
}

function CategoryBadge({ category }: { category: Category }) {
  const cls =
    category === "Learning"
      ? "bg-blue-500/10 text-blue-400 border-blue-500/20"
      : category === "Entertainment"
      ? "bg-purple-500/10 text-purple-400 border-purple-500/20"
      : "bg-amber-500/10 text-amber-400 border-amber-500/20";

  return (
    <span
      className={`inline-flex rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${cls}`}
    >
      {category}
    </span>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
        active
          ? "bg-white text-black"
          : "bg-white/[0.06] text-neutral-400 hover:bg-white/[0.1]"
      }`}
    >
      {label}
    </button>
  );
}

function StatPill({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-white/[0.04] px-3 py-2">
      <span
        className={`text-lg font-semibold tabular-nums ${
          accent ? "text-red-500" : "text-white"
        }`}
      >
        {value}
      </span>
      <span className="text-xs text-neutral-500">{label}</span>
    </div>
  );
}

function Spinner({ size = "sm" }: { size?: "sm" | "lg" }) {
  const dim = size === "lg" ? "h-5 w-5" : "h-3.5 w-3.5";
  return (
    <svg className={`${dim} animate-spin`} viewBox="0 0 24 24" fill="none">
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
        className="opacity-20"
      />
      <path
        d="M12 2a10 10 0 019.95 9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function WatchLaterIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6 text-red-500">
      <rect
        x="2"
        y="4"
        width="20"
        height="16"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M10 8.5l6 3.5-6 3.5v-7z" fill="currentColor" />
    </svg>
  );
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
