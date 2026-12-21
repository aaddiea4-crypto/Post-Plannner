import { useState, DragEvent } from "react";
import { Plus, Clock } from "lucide-react";
import { CalendarPost, WEEKDAYS } from "../types.ts";
import { buildMonthGrid } from "../utils/export.ts";

interface CalendarGridProps {
  year: number;
  monthIndex: number;
  posts: CalendarPost[];
  selectedPostId: string | null;
  onSelectPost: (post: CalendarPost) => void;
  onMovePost: (postId: string, newDate: string) => void;
  onQuickAddPost: (dateStr: string) => void;
}

function getStatusTextClass(status: CalendarPost["status"]): string {
  if (status === "Posted") return "text-[#047857] font-medium";
  if (status === "Scheduled") return "text-[#B45309] font-medium";
  return "text-[#866071]";
}

export function CalendarGrid({
  year,
  monthIndex,
  posts,
  selectedPostId,
  onSelectPost,
  onMovePost,
  onQuickAddPost,
}: CalendarGridProps) {
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const cells = buildMonthGrid(year, monthIndex);

  const postsByDate = new Map<string, CalendarPost[]>();
  for (const post of posts) {
    const bucket = postsByDate.get(post.date) ?? [];
    bucket.push(post);
    postsByDate.set(post.date, bucket);
  }

  function handleDragStart(e: DragEvent<HTMLButtonElement>, postId: string) {
    e.dataTransfer.setData("text/plain", postId);
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>, dateStr: string) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverDate !== dateStr) {
      setDragOverDate(dateStr);
    }
  }

  function handleDragLeave(dateStr: string) {
    if (dragOverDate === dateStr) {
      setDragOverDate(null);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>, dateStr: string) {
    e.preventDefault();
    setDragOverDate(null);
    const postId = e.dataTransfer.getData("text/plain");
    if (postId) {
      onMovePost(postId, dateStr);
    }
  }

  // Mobile chronological agenda fallback for small screens
  const sortedMonthPosts = [...posts].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div>
      {/* Desktop / Tablet 7-column calendar grid */}
      <div className="hidden md:block bg-white border border-[#F2D4E0]">
        {/* Weekday header */}
        <div className="grid grid-cols-7 border-b border-[#F2D4E0] bg-[#FFF7FA]">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="px-3 py-2.5 text-xs font-medium text-[#6B4857] border-r last:border-r-0 border-[#F2D4E0]"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Date cells */}
        <div className="grid grid-cols-7">
          {cells.map((cell, idx) => {
            const cellPosts = postsByDate.get(cell.dateStr) ?? [];
            const isDropTarget = dragOverDate === cell.dateStr;
            const isRightEdge = (idx + 1) % 7 === 0;
            const isBottomRow = idx >= cells.length - 7;

            return (
              <div
                key={cell.dateStr}
                onDragOver={(e) => handleDragOver(e, cell.dateStr)}
                onDragLeave={() => handleDragLeave(cell.dateStr)}
                onDrop={(e) => handleDrop(e, cell.dateStr)}
                className={`group min-h-[140px] p-2.5 flex flex-col transition-colors duration-150 ${
                  !isRightEdge ? "border-r border-[#F2D4E0]" : ""
                } ${!isBottomRow ? "border-b border-[#F2D4E0]" : ""} ${
                  !cell.inCurrentMonth ? "bg-[#FFF7FA]" : "bg-white"
                } ${isDropTarget ? "bg-[#FCE8F0]" : ""}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      cell.isToday
                        ? "text-[#D81B60] font-semibold underline underline-offset-4"
                        : cell.inCurrentMonth
                          ? "text-[#2A111D] font-medium"
                          : "text-[#B38E9E]"
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  {cell.inCurrentMonth && (
                    <button
                      type="button"
                      onClick={() => onQuickAddPost(cell.dateStr)}
                      title={`Add post on ${cell.dateStr}`}
                      aria-label={`Add post on ${cell.dateStr}`}
                      className="no-print opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-1 text-[#866071] hover:text-[#D81B60] transition-opacity duration-150"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  )}
                </div>

                <div className="flex flex-col gap-1.5 flex-1">
                  {cellPosts.map((post) => {
                    const isSelected = post.id === selectedPostId;
                    return (
                      <button
                        key={post.id}
                        type="button"
                        draggable
                        onDragStart={(e) => handleDragStart(e, post.id)}
                        onClick={() => onSelectPost(post)}
                        className={`w-full text-left px-2 py-2 border transition-colors duration-150 ${
                          isSelected
                            ? "bg-[#FCE8F0] border-[#D81B60]"
                            : "bg-[#FFF7FA] border-[#F2D4E0] hover:border-[#D81B60]/50 hover:bg-[#FFFFFF]"
                        }`}
                      >
                        <div className="flex items-center gap-1 text-[11px] leading-tight text-[#6B4857] font-mono tabular-nums truncate">
                          <span>{post.suggestedTime}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans truncate">{post.format}</span>
                        </div>
                        <div className="mt-1 text-[12.5px] font-medium leading-snug text-[#2A111D] line-clamp-2">
                          {post.title}
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-1 text-[11px] leading-tight">
                          <span className="text-[#866071] truncate">{post.service}</span>
                          {post.status !== "Planned" && (
                            <span className={`shrink-0 ${getStatusTextClass(post.status)}`}>
                              {post.status}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile stacked agenda view */}
      <div className="md:hidden divide-y divide-[#F2D4E0] bg-white border border-[#F2D4E0]">
        {sortedMonthPosts.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#6B4857]">
            No posts match your current filters this month.
          </div>
        ) : (
          sortedMonthPosts.map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => onSelectPost(post)}
              className="w-full text-left p-4 hover:bg-[#FFF7FA] transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#6B4857]">
                <span className="font-mono tabular-nums font-medium text-[#2A111D]">
                  {post.date} ({post.dayOfWeek})
                </span>
                <span className={getStatusTextClass(post.status)}>{post.status}</span>
              </div>
              <div className="mt-1.5 text-[15px] font-medium text-[#2A111D]">
                {post.title}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B4857]">
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Clock className="w-3 h-3" strokeWidth={1.75} />
                  {post.suggestedTime}
                </span>
                <span aria-hidden="true">·</span>
                <span>{post.format}</span>
                <span aria-hidden="true">·</span>
                <span>{post.service}</span>
              </div>
              <p className="mt-2 text-xs text-[#866071] line-clamp-2">{post.hook}</p>
            </button>
          ))
        )}
      </div>

      <p className="no-print hidden md:block mt-2.5 text-xs text-[#866071]">
        Drag any post card onto another date to reschedule, or hover a day cell to add a post manually.
      </p>
    </div>
  );
}
