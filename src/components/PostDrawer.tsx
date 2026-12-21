import { useEffect, useState } from "react";
import {
  X,
  Copy,
  Check,
  RefreshCw,
  Trash2,
  Clock,
  Camera,
  Calendar as CalendarIcon,
} from "lucide-react";
import {
  ALL_FORMATS,
  ALL_PILLARS,
  ALL_PLATFORMS,
  ALL_STATUSES,
  CalendarPost,
  ContentPillar,
  Platform,
  PostFormat,
  PostStatus,
  StudioBrief,
} from "../types.ts";
import { buildFullPostCopy } from "../utils/export.ts";

interface PostDrawerProps {
  post: CalendarPost | null;
  brief: StudioBrief;
  onClose: () => void;
  onUpdate: (updated: CalendarPost) => void;
  onDelete: (postId: string) => void;
}

const JS_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function PostDrawer({
  post,
  brief,
  onClose,
  onUpdate,
  onDelete,
}: PostDrawerProps) {
  const [draft, setDraft] = useState<CalendarPost | null>(post);
  const [hashtagInput, setHashtagInput] = useState("");
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [rewriteNote, setRewriteNote] = useState("");
  const [isRewriting, setIsRewriting] = useState(false);
  const [rewriteError, setRewriteError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setDraft(post);
    setHashtagInput(post ? post.hashtags.join(" ") : "");
    setRewriteNote("");
    setRewriteError(null);
    setConfirmDelete(false);
    setCopiedField(null);
  }, [post]);

  useEffect(() => {
    if (!post) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [post, onClose]);

  if (!post || !draft) return null;

  function patchDraft(partial: Partial<CalendarPost>) {
    if (!draft) return;
    const next: CalendarPost = { ...draft, ...partial };
    if (partial.date) {
      const parsed = new Date(`${partial.date}T12:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        next.dayOfWeek = JS_DAYS[parsed.getDay()];
      }
    }
    setDraft(next);
    onUpdate(next);
  }

  function handleHashtagChange(val: string) {
    setHashtagInput(val);
    const parsedTags = val
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith("#") ? t : `#${t}`));
    patchDraft({ hashtags: parsedTags });
  }

  async function copyText(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      setTimeout(() => {
        setCopiedField((curr) => (curr === label ? null : curr));
      }, 1800);
    } catch {
      // Fallback ignored quietly if clipboard permission blocked
    }
  }

  async function handleRegenerate() {
    if (!draft) return;
    setIsRewriting(true);
    setRewriteError(null);
    try {
      const res = await fetch("/api/regenerate-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          post: draft,
          instruction: rewriteNote.trim(),
          brandVoice: brief.brandVoice,
          bookingCta: brief.bookingCta,
          preferredFormats: brief.preferredFormats,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to rewrite this post right now.");
      }
      if (data.post) {
        setDraft(data.post);
        setHashtagInput((data.post.hashtags || []).join(" "));
        onUpdate(data.post);
        setRewriteNote("");
      }
    } catch (err) {
      setRewriteError(
        err instanceof Error ? err.message : "Could not rewrite this post."
      );
    } finally {
      setIsRewriting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end no-print"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit post: ${draft.title}`}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close post details"
        onClick={onClose}
        className="animate-overlay-in absolute inset-0 bg-[#2A111D]/30"
      />

      {/* Drawer */}
      <aside className="animate-drawer-in relative z-10 w-full max-w-[540px] h-full bg-white border-l border-[#F2D4E0] flex flex-col">
        {/* Top bar */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#F2D4E0]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B4857]">
              <span className="font-mono tabular-nums">
                {draft.dayOfWeek}, {draft.date}
              </span>
              <span aria-hidden="true">·</span>
              <span>{draft.platform}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.contentPillar}</span>
            </div>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => patchDraft({ title: e.target.value })}
              aria-label="Post title"
              className="mt-1.5 w-full font-serif text-[26px] font-semibold leading-tight text-[#2A111D] bg-transparent border-b border-transparent hover:border-[#F2D4E0] focus:border-[#D81B60] focus:outline-none pb-0.5"
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="p-2 text-[#6B4857] hover:text-[#2A111D] shrink-0"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Status segmented selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#6B4857]">Status</span>
            <div className="inline-flex items-center gap-1 p-1 bg-[#FDEFF5]">
              {ALL_STATUSES.map((status) => {
                const active = draft.status === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => patchDraft({ status: status as PostStatus })}
                    className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? "bg-white text-[#2A111D] shadow-xs"
                        : "text-[#6B4857] hover:text-[#2A111D]"
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Schedule & Pairing metadata row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F2D4E0]">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-[#6B4857] mb-1.5">
                <CalendarIcon className="w-3.5 h-3.5" strokeWidth={1.5} />
                Post Date
              </label>
              <input
                type="date"
                value={draft.date}
                onChange={(e) => patchDraft({ date: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-[#6B4857] mb-1.5">
                <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                Suggested Time ({brief.timezone || "Local"})
              </label>
              <input
                type="text"
                value={draft.suggestedTime}
                onChange={(e) => patchDraft({ suggestedTime: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6B4857] mb-1.5">
                Format
              </label>
              <select
                value={draft.format}
                onChange={(e) => patchDraft({ format: e.target.value as PostFormat })}
                className="w-full px-3 py-2 text-sm bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
              >
                {ALL_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6B4857] mb-1.5">
                Platform
              </label>
              <select
                value={draft.platform}
                onChange={(e) => patchDraft({ platform: e.target.value as Platform })}
                className="w-full px-3 py-2 text-sm bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
              >
                {ALL_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6B4857] mb-1.5">
                Featured Service
              </label>
              <input
                type="text"
                value={draft.service}
                onChange={(e) => patchDraft({ service: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6B4857] mb-1.5">
                Content Pillar
              </label>
              <select
                value={draft.contentPillar}
                onChange={(e) =>
                  patchDraft({ contentPillar: e.target.value as ContentPillar })
                }
                className="w-full px-3 py-2 text-sm bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
              >
                {ALL_PILLARS.map((pillar) => (
                  <option key={pillar} value={pillar}>
                    {pillar}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Seasonal theme + time rationale */}
          <div className="text-xs text-[#6B4857] space-y-1.5">
            <div>
              <span className="font-medium text-[#2A111D]">Theme: </span>
              <span>{draft.theme}</span>
            </div>
            <div>
              <span className="font-medium text-[#2A111D]">Why this time: </span>
              <span>{draft.timeRationale}</span>
            </div>
          </div>

          {/* Hook */}
          <div className="pt-4 border-t border-[#F2D4E0]">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-[#2A111D]">
                Opening Hook
              </label>
              <button
                type="button"
                onClick={() => copyText("hook", draft.hook)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D81B60] hover:text-[#B81450] whitespace-nowrap"
              >
                {copiedField === "hook" ? (
                  <>
                    <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Copy Hook
                  </>
                )}
              </button>
            </div>
            <textarea
              rows={2}
              value={draft.hook}
              onChange={(e) => patchDraft({ hook: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none resize-none"
            />
          </div>

          {/* Ready-to-use Caption */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-[#2A111D]">
                Ready-to-Use Caption
              </label>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono tabular-nums text-[#866071]">
                  {draft.caption.length} chars
                </span>
                <button
                  type="button"
                  onClick={() => copyText("caption", draft.caption)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D81B60] hover:text-[#B81450] whitespace-nowrap"
                >
                  {copiedField === "caption" ? (
                    <>
                      <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Copy Caption
                    </>
                  )}
                </button>
              </div>
            </div>
            <textarea
              rows={6}
              value={draft.caption}
              onChange={(e) => patchDraft({ caption: e.target.value })}
              className="w-full px-3.5 py-3 text-sm leading-relaxed bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none resize-y"
            />
          </div>

          {/* Call to Action */}
          <div>
            <label className="block text-xs font-medium text-[#2A111D] mb-2">
              Call to Action
            </label>
            <input
              type="text"
              value={draft.cta}
              onChange={(e) => patchDraft({ cta: e.target.value })}
              className="w-full px-3.5 py-2 text-sm bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
            />
          </div>

          {/* Hashtags */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-[#2A111D]">
                Hashtags
              </label>
              <button
                type="button"
                onClick={() => copyText("hashtags", draft.hashtags.join(" "))}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D81B60] hover:text-[#B81450] whitespace-nowrap"
              >
                {copiedField === "hashtags" ? (
                  <>
                    <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Copy Tags
                  </>
                )}
              </button>
            </div>
            <input
              type="text"
              value={hashtagInput}
              onChange={(e) => handleHashtagChange(e.target.value)}
              placeholder="#biabnails #cleanmanicure"
              className="w-full px-3.5 py-2 text-sm text-[#6B4857] bg-[#FFF7FA] border border-[#F2D4E0] focus:border-[#D81B60] focus:outline-none"
            />
          </div>

          {/* Visual Direction */}
          <div className="pt-4 border-t border-[#F2D4E0]">
            <label className="flex items-center gap-1.5 text-xs font-medium text-[#2A111D] mb-2">
              <Camera className="w-3.5 h-3.5" strokeWidth={1.5} />
              What to Film or Shoot
            </label>
            <textarea
              rows={2}
              value={draft.visualDirection}
              onChange={(e) => patchDraft({ visualDirection: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-[#FFF7FA] border border-[#F2D4E0] text-[#6B4857] focus:border-[#D81B60] focus:outline-none resize-none"
            />
          </div>

          {/* Rewrite single post with AI */}
          <div className="pt-5 border-t border-[#F2D4E0]">
            <label className="block text-xs font-medium text-[#2A111D] mb-1.5">
              Rewrite This Post
            </label>
            <p className="text-xs text-[#866071] mb-3">
              Request a different format, shorter caption, or fresh angle without changing the rest of your month.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={rewriteNote}
                onChange={(e) => setRewriteNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !isRewriting) {
                    e.preventDefault();
                    handleRegenerate();
                  }
                }}
                placeholder="e.g., Turn into a Reel with weekend urgency"
                className="flex-1 px-3.5 py-2 text-sm bg-white border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
              />
              <button
                type="button"
                disabled={isRewriting}
                onClick={handleRegenerate}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium bg-[#2A111D] text-white hover:bg-[#451C30] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRewriting ? "animate-spin" : ""}`}
                  strokeWidth={1.75}
                />
                {isRewriting ? "Rewriting..." : "Rewrite Post"}
              </button>
            </div>
            {rewriteError && (
              <p className="mt-2 text-xs text-[#8C1D18]" role="alert">
                {rewriteError}
              </p>
            )}
          </div>
        </div>

        {/* Sticky footer actions */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-[#F2D4E0] bg-[#FFF7FA]">
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#8C1D18]">Delete this post?</span>
              <button
                type="button"
                onClick={() => onDelete(draft.id)}
                className="px-3 py-1.5 text-xs font-medium bg-[#8C1D18] text-white hover:bg-[#6E1612]"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-1.5 text-xs text-[#6B4857] hover:text-[#2A111D]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#866071] hover:text-[#8C1D18] whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              Delete Post
            </button>
          )}

          <button
            type="button"
            onClick={() => copyText("full", buildFullPostCopy(draft))}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#D81B60] text-white hover:bg-[#B81450] transition-colors whitespace-nowrap shrink-0"
          >
            {copiedField === "full" ? (
              <>
                <Check className="w-4 h-4" strokeWidth={1.75} />
                Copied Full Post
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" strokeWidth={1.75} />
                Copy Caption & Tags
              </>
            )}
          </button>
        </div>
      </aside>
    </div>
  );
}
