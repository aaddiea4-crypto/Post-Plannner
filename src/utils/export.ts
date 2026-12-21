import { CalendarPost, MonthCalendar, MONTH_NAMES } from "../types.ts";

export interface CalendarCell {
  dateStr: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
}

/**
 * Generates a Monday-first calendar grid (35 or 42 cells) for the given month.
 */
export function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  // Convert JS Sun=0..Sat=6 to Mon=0..Sun=6
  const startOffset = (firstDay.getDay() + 6) % 7;

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(today.getDate()).padStart(2, "0")}`;

  const cells: CalendarCell[] = [];

  // Leading days from previous month
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();
  for (let i = startOffset - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const prevDate = new Date(year, monthIndex - 1, d);
    const dateStr = `${prevDate.getFullYear()}-${String(
      prevDate.getMonth() + 1
    ).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({
      dateStr,
      dayNumber: d,
      inCurrentMonth: false,
      isToday: dateStr === todayStr,
    });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(
      d
    ).padStart(2, "0")}`;
    cells.push({
      dateStr,
      dayNumber: d,
      inCurrentMonth: true,
      isToday: dateStr === todayStr,
    });
  }

  // Trailing days to complete 7-column rows
  const remainder = cells.length % 7;
  const trailingCount = remainder === 0 ? 0 : 7 - remainder;
  for (let d = 1; d <= trailingCount; d++) {
    const nextDate = new Date(year, monthIndex + 1, d);
    const dateStr = `${nextDate.getFullYear()}-${String(
      nextDate.getMonth() + 1
    ).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({
      dateStr,
      dayNumber: d,
      inCurrentMonth: false,
      isToday: dateStr === todayStr,
    });
  }

  return cells;
}

export function estimateMonthlyPosts(
  year: number,
  monthIndex: number,
  postsPerWeek: number,
  preferredDays: string[]
): number {
  const dayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const clamped = Math.max(1, Math.min(7, Math.round(postsPerWeek)));
  const defaultOrder =
    clamped === 1
      ? [3]
      : clamped === 2
        ? [2, 5]
        : clamped === 3
          ? [1, 3, 5]
          : clamped === 4
            ? [1, 2, 4, 6]
            : clamped === 5
              ? [1, 2, 3, 4, 5]
              : clamped === 6
                ? [1, 2, 3, 4, 5, 6]
                : [0, 1, 2, 3, 4, 5, 6];

  let targetNums: number[] = [];
  if (preferredDays.length > 0) {
    const unique = Array.from(
      new Set(preferredDays.map((d) => dayMap[d]).filter((n) => typeof n === "number"))
    );
    if (unique.length >= clamped) {
      targetNums = unique.slice(0, clamped);
    } else if (unique.length > 0) {
      targetNums = [...unique];
      for (const f of defaultOrder) {
        if (targetNums.length >= clamped) break;
        if (!targetNums.includes(f)) targetNums.push(f);
      }
    } else {
      targetNums = defaultOrder;
    }
  } else {
    targetNums = defaultOrder;
  }

  const targetSet = new Set(targetNums);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  let count = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    if (targetSet.has(new Date(year, monthIndex, d).getDay())) count++;
  }
  return count;
}

export function formatReadableDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function csvEscape(value: string): string {
  const safe = value.replace(/\r?\n/g, " ").replace(/"/g, '""');
  return `"${safe}"`;
}

export function exportCalendarToCSV(calendar: MonthCalendar): void {
  const headers = [
    "Date",
    "Day",
    "Suggested Time",
    "Platform",
    "Format",
    "Pillar",
    "Status",
    "Nail Service",
    "Seasonal Theme",
    "Title",
    "Hook",
    "Caption",
    "CTA",
    "Hashtags",
    "What to Film / Shoot",
  ];

  const rows = [...calendar.posts]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((post) =>
      [
        post.date,
        post.dayOfWeek,
        post.suggestedTime,
        post.platform,
        post.format,
        post.contentPillar,
        post.status,
        post.service,
        post.theme,
        post.title,
        post.hook,
        post.caption,
        post.cta,
        post.hashtags.join(" "),
        post.visualDirection,
      ]
        .map((cell) => csvEscape(String(cell ?? "")))
        .join(",")
    );

  const csvContent = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `glossplan-${calendar.monthKey}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatCalendarAsText(calendar: MonthCalendar, studioName: string): string {
  const monthLabel = `${MONTH_NAMES[calendar.monthIndex]} ${calendar.year}`;
  const header = `${studioName} — ${monthLabel} Social Media Calendar (${calendar.posts.length} posts)\n${calendar.strategySummary}\n`;
  const entries = [...calendar.posts]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((p) => {
      return [
        `----------------------------------------`,
        `${p.date} (${p.dayOfWeek}) at ${p.suggestedTime} · ${p.platform} · ${p.format} · ${p.status}`,
        `Service: ${p.service} | Theme: ${p.theme} | Pillar: ${p.contentPillar}`,
        `Title: ${p.title}`,
        `Hook: ${p.hook}`,
        `Caption:\n${p.caption}`,
        `CTA: ${p.cta}`,
        `Hashtags: ${p.hashtags.join(" ")}`,
        `Visual direction: ${p.visualDirection}`,
      ].join("\n");
    })
    .join("\n\n");

  return `${header}\n${entries}`;
}

export function buildFullPostCopy(post: CalendarPost): string {
  const parts = [post.caption.trim()];
  if (post.cta.trim() && !post.caption.toLowerCase().includes(post.cta.trim().toLowerCase())) {
    parts.push(post.cta.trim());
  }
  if (post.hashtags.length > 0) {
    parts.push(post.hashtags.join(" "));
  }
  return parts.filter(Boolean).join("\n\n");
}
