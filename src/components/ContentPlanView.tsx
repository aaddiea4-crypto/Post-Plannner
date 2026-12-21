import { CalendarPost, MonthCalendar, MONTH_NAMES, WEEKDAYS } from "../types.ts";
import { STUDIO_IMAGES } from "../data/seedCalendar.ts";
import { StudioMedia } from "./StudioMedia.tsx";

interface ContentPlanViewProps {
  calendar: MonthCalendar;
  onSelectPost: (post: CalendarPost) => void;
  onEditBrief: () => void;
}

function buildDistribution(items: string[]): Array<{ label: string; count: number; pct: number }> {
  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  const total = items.length || 1;
  return Array.from(counts.entries())
    .map(([label, count]) => ({
      label,
      count,
      pct: Math.round((count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count);
}

export function ContentPlanView({
  calendar,
  onSelectPost,
  onEditBrief,
}: ContentPlanViewProps) {
  const monthLabel = `${MONTH_NAMES[calendar.monthIndex]} ${calendar.year}`;
  const totalPosts = calendar.posts.length;

  const byService = buildDistribution(calendar.posts.map((p) => p.service));
  const byFormat = buildDistribution(calendar.posts.map((p) => p.format));
  const byPillar = buildDistribution(calendar.posts.map((p) => p.contentPillar));
  const byTheme = buildDistribution(calendar.posts.map((p) => p.theme));

  // Real day-of-week posting time schedule derived from active posts
  const timesByDay = WEEKDAYS.map((day) => {
    const dayPosts = calendar.posts.filter((p) => p.dayOfWeek === day);
    const uniqueTimes = Array.from(new Set(dayPosts.map((p) => p.suggestedTime)));
    return {
      day,
      count: dayPosts.length,
      times: uniqueTimes.slice(0, 3),
    };
  }).filter((row) => row.count > 0);

  const lookbook = [
    {
      title: "Sheer Pearl & Glazed Chrome",
      formatNote: "Reel · Natural window light",
      desc: "Slow 8-second tilt beside morning window light captures chrome sheen without harsh ring-light glare.",
      image: STUDIO_IMAGES.chromeAlmond,
      alt: "Manicured hands with sheer milky pearl glazed chrome almond nails on pale linen",
    },
    {
      title: "Micro Oxblood French",
      formatNote: "Static Post · Editorial close-up",
      desc: "Crisp neutral backdrop with hands holding a frosted glass bottle highlights short square tip proportions.",
      image: STUDIO_IMAGES.cherryFrench,
      alt: "Short square manicured nails with fine dark cherry oxblood French tips holding a frosted bottle",
    },
    {
      title: "BIAB Swatch & Prep Station",
      formatNote: "Carousel · Flat-lay tutorial",
      desc: "Pair your neutral swatch fan with fine liner brushes and clean ceramic dishes for high-save booking guides.",
      image: STUDIO_IMAGES.biabStation,
      alt: "Overhead view of a nail technician station with builder gel bottle, swatch fan, and fine brush",
    },
  ];

  return (
    <div className="space-y-10">
      {/* Strategy summary header */}
      <section className="bg-white border border-[#F2D4E0] p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <div className="text-xs text-[#6B4857] mb-2">
            <span>{monthLabel} Content Mix</span>
            <span aria-hidden="true" className="mx-2">·</span>
            <span className="font-mono tabular-nums">{totalPosts} scheduled posts</span>
          </div>
          <h2 className="font-serif text-3xl font-semibold leading-tight text-[#2A111D]">
            How this month balances reach, education, and bookings
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#6B4857]">
            {calendar.strategySummary}
          </p>
        </div>

        <button
          type="button"
          onClick={onEditBrief}
          className="px-4 py-2.5 text-sm font-medium border border-[#F2D4E0] text-[#2A111D] hover:border-[#D81B60] hover:text-[#D81B60] transition-colors whitespace-nowrap shrink-0"
        >
          Adjust Services &amp; Themes
        </button>
      </section>

      {/* Distribution breakdowns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <DistributionCard title="By Nail Service" rows={byService} />
        <DistributionCard title="By Content Format" rows={byFormat} />
        <DistributionCard title="By Content Pillar" rows={byPillar} />
        <DistributionCard title="By Seasonal Theme" rows={byTheme} />
      </div>

      {/* Optimal posting time rhythm */}
      <section className="bg-white border border-[#F2D4E0] p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <h3 className="font-serif text-2xl font-semibold text-[#2A111D]">
            Posting Rhythm by Day
          </h3>
          <span className="text-xs text-[#866071]">
            Derived from your {monthLabel} calendar schedule
          </span>
        </div>

        {timesByDay.length === 0 ? (
          <p className="text-sm text-[#6B4857]">
            Generate or add posts to see your day-by-day posting schedule.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F2D4E0] text-xs font-medium text-[#6B4857]">
                  <th className="py-2.5 pr-4">Day</th>
                  <th className="py-2.5 pr-4 text-right">Posts</th>
                  <th className="py-2.5 pr-4">Suggested Times</th>
                  <th className="py-2.5">Sample Hook</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2D4E0] text-sm">
                {timesByDay.map((row) => {
                  const samplePost = calendar.posts.find((p) => p.dayOfWeek === row.day);
                  return (
                    <tr key={row.day} className="hover:bg-[#FFF7FA]">
                      <td className="py-3 pr-4 font-medium text-[#2A111D] whitespace-nowrap">
                        {row.day}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#6B4857]">
                        {row.count}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs tabular-nums text-[#D81B60] whitespace-nowrap">
                        {row.times.join(" · ")}
                      </td>
                      <td className="py-3 text-[#6B4857]">
                        {samplePost ? (
                          <button
                            type="button"
                            onClick={() => onSelectPost(samplePost)}
                            className="text-left hover:text-[#2A111D] hover:underline underline-offset-4 line-clamp-1"
                          >
                            {samplePost.hook}
                          </button>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Editorial shot list inspiration */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-serif text-2xl font-semibold text-[#2A111D]">
            Easy Desk Shot Reference
          </h3>
          <span className="text-xs text-[#866071]">
            Quick lighting &amp; framing angles between clients
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {lookbook.map((item) => (
            <article key={item.title} className="bg-white border border-[#F2D4E0] flex flex-col">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#FDEFF5]">
                <StudioMedia
                  src={item.image}
                  alt={item.alt}
                  fallbackLabel={item.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="text-xs text-[#866071] mb-1.5">{item.formatNote}</div>
                <h4 className="text-[15px] font-semibold text-[#2A111D]">
                  {item.title}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[#6B4857]">
                  {item.desc}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function DistributionCard({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ label: string; count: number; pct: number }>;
}) {
  return (
    <div className="bg-white border border-[#F2D4E0] p-6">
      <h3 className="text-sm font-semibold text-[#2A111D] mb-4">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-[#866071]">No posts scheduled yet.</p>
      ) : (
        <div className="space-y-3.5">
          {rows.map((row) => (
            <div key={row.label}>
              <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
                <span className="text-[#2A111D] truncate">{row.label}</span>
                <span className="font-mono tabular-nums text-[#6B4857] shrink-0">
                  {row.count} ({row.pct}%)
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#FDEFF5] overflow-hidden">
                <div
                  className="h-full bg-[#D81B60]"
                  style={{ width: `${Math.max(row.pct, 4)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
