import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { ALL_STATUSES, CalendarPost, PostStatus } from "../types.ts";
import { buildFullPostCopy } from "../utils/export.ts";

interface PostListViewProps {
  posts: CalendarPost[];
  onSelectPost: (post: CalendarPost) => void;
  onUpdateStatus: (postId: string, status: PostStatus) => void;
}

export function PostListView({
  posts,
  onSelectPost,
  onUpdateStatus,
}: PostListViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const sorted = [...posts].sort((a, b) => a.date.localeCompare(b.date));

  async function handleCopy(e: React.MouseEvent, post: CalendarPost) {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(buildFullPostCopy(post));
      setCopiedId(post.id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === post.id ? null : curr));
      }, 1600);
    } catch {
      // Ignore if clipboard blocked
    }
  }

  function cycleStatus(e: React.MouseEvent, post: CalendarPost) {
    e.stopPropagation();
    const idx = ALL_STATUSES.indexOf(post.status);
    const next = ALL_STATUSES[(idx + 1) % ALL_STATUSES.length];
    onUpdateStatus(post.id, next);
  }

  return (
    <div className="bg-white border border-[#F2D4E0] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-[#F2D4E0] bg-[#FFF7FA] text-xs font-medium text-[#6B4857]">
              <th className="py-3 px-4 w-[132px]">Date &amp; Time</th>
              <th className="py-3 px-4 w-[140px]">Format &amp; Pillar</th>
              <th className="py-3 px-4 w-[180px]">Service &amp; Theme</th>
              <th className="py-3 px-4">Post &amp; Opening Hook</th>
              <th className="py-3 px-4 w-[110px]">Status</th>
              <th className="py-3 px-4 w-[96px] text-right no-print">Caption</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2D4E0] text-sm">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 px-4 text-center text-[#6B4857]">
                  No posts match your current filters.
                </td>
              </tr>
            ) : (
              sorted.map((post) => {
                const statusColor =
                  post.status === "Posted"
                    ? "text-[#047857] border-[#047857]/40"
                    : post.status === "Scheduled"
                      ? "text-[#B45309] border-[#B45309]/40"
                      : "text-[#6B4857] border-[#F2D4E0]";

                return (
                  <tr
                    key={post.id}
                    onClick={() => onSelectPost(post)}
                    className="cursor-pointer hover:bg-[#FFF7FA] transition-colors align-top"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono text-xs font-medium tabular-nums text-[#2A111D]">
                        {post.date}
                      </div>
                      <div className="font-mono text-[11px] tabular-nums text-[#866071] mt-0.5">
                        {post.dayOfWeek} · {post.suggestedTime}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="text-xs font-medium text-[#2A111D]">
                        {post.format}
                      </div>
                      <div className="text-[11px] text-[#866071] mt-0.5">
                        {post.contentPillar} · {post.platform}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="text-xs font-medium text-[#2A111D]">
                        {post.service}
                      </div>
                      <div className="text-[11px] text-[#866071] mt-0.5 line-clamp-1">
                        {post.theme}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#2A111D] text-[13.5px]">
                        {post.title}
                      </div>
                      <p className="text-xs text-[#6B4857] mt-1 line-clamp-2 max-w-md">
                        {post.hook}
                      </p>
                    </td>

                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={(e) => cycleStatus(e, post)}
                        title="Click to advance status"
                        className={`px-2.5 py-1 text-xs font-medium border bg-white hover:bg-[#FDEFF5] transition-colors whitespace-nowrap ${statusColor}`}
                      >
                        {post.status}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right no-print">
                      <button
                        type="button"
                        onClick={(e) => handleCopy(e, post)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#D81B60] hover:text-[#B81450] whitespace-nowrap"
                      >
                        {copiedId === post.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                            Copy
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
