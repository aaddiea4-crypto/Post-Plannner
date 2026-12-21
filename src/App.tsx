import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Copy,
  Check,
  Search,
  Printer,
  Plus,
} from "lucide-react";
import {
  ALL_FORMATS,
  ALL_STATUSES,
  CalendarPost,
  MONTH_NAMES,
  MonthCalendar,
  PostFormat,
  PostStatus,
  StudioBrief,
  formatMonthKey,
  getSeasonalThemeSuggestions,
} from "./types.ts";
import {
  DEFAULT_STUDIO_BRIEF,
  SEED_JANUARY_2027,
  STUDIO_IMAGES,
} from "./data/seedCalendar.ts";
import {
  estimateMonthlyPosts,
  exportCalendarToCSV,
  formatCalendarAsText,
} from "./utils/export.ts";
import { CalendarGrid } from "./components/CalendarGrid.tsx";
import { PostDrawer } from "./components/PostDrawer.tsx";
import { StudioBriefPanel } from "./components/StudioBriefPanel.tsx";
import { ContentPlanView } from "./components/ContentPlanView.tsx";
import { PostListView } from "./components/PostListView.tsx";
import { StudioMedia } from "./components/StudioMedia.tsx";

type ViewTab = "calendar" | "plan" | "list" | "brief";

const STORAGE_BRIEF_KEY = "glossplan.brief.v1";
const STORAGE_CALENDARS_KEY = "glossplan.calendars.v1";
const JS_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function loadInitialBrief(): StudioBrief {
  try {
    const raw = localStorage.getItem(STORAGE_BRIEF_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StudioBrief>;
      if (parsed && Array.isArray(parsed.services)) {
        return { ...DEFAULT_STUDIO_BRIEF, ...parsed };
      }
    }
  } catch {
    // Fall back to default
  }
  return DEFAULT_STUDIO_BRIEF;
}

function loadInitialCalendars(): Record<string, MonthCalendar> {
  try {
    const raw = localStorage.getItem(STORAGE_CALENDARS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, MonthCalendar>;
      if (parsed && typeof parsed === "object" && Object.keys(parsed).length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to seed
  }
  return { [SEED_JANUARY_2027.monthKey]: SEED_JANUARY_2027 };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ViewTab>("calendar");
  const [brief, setBrief] = useState<StudioBrief>(loadInitialBrief);
  const [calendars, setCalendars] =
    useState<Record<string, MonthCalendar>>(loadInitialCalendars);

  const [year, setYear] = useState<number>(2027);
  const [monthIndex, setMonthIndex] = useState<number>(0); // January 2027

  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [formatFilter, setFormatFilter] = useState<"All" | PostFormat>("All");
  const [statusFilter, setStatusFilter] = useState<"All" | PostStatus>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [planningStage, setPlanningStage] = useState<number>(0);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [copiedMonth, setCopiedMonth] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const monthKey = formatMonthKey(year, monthIndex);
  const monthName = MONTH_NAMES[monthIndex];
  const currentCalendar = calendars[monthKey] ?? null;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BRIEF_KEY, JSON.stringify(brief));
    } catch {
      // Ignore quota errors
    }
  }, [brief]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CALENDARS_KEY, JSON.stringify(calendars));
    } catch {
      // Ignore quota errors
    }
  }, [calendars]);

  useEffect(() => {
    if (!isGenerating) {
      setPlanningStage(0);
      return;
    }
    const t1 = window.setTimeout(() => setPlanningStage(1), 900);
    const t2 = window.setTimeout(() => setPlanningStage(2), 2100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isGenerating]);

  function showToast(message: string) {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === message ? null : curr));
    }, 2600);
  }

  function handleChangeMonth(nextYear: number, nextMonthIndex: number) {
    setYear(nextYear);
    setMonthIndex(nextMonthIndex);
    setSelectedPostId(null);
    setGenerationError(null);
  }

  function shiftMonth(delta: number) {
    const d = new Date(year, monthIndex + delta, 1);
    handleChangeMonth(d.getFullYear(), d.getMonth());
  }

  const filteredPosts = useMemo(() => {
    if (!currentCalendar) return [];
    const q = searchQuery.trim().toLowerCase();
    return currentCalendar.posts.filter((post) => {
      if (formatFilter !== "All" && post.format !== formatFilter) return false;
      if (statusFilter !== "All" && post.status !== statusFilter) return false;
      if (q) {
        const hay =
          `${post.title} ${post.service} ${post.theme} ${post.hook} ${post.caption} ${post.format}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [currentCalendar, formatFilter, statusFilter, searchQuery]);

  const counts = useMemo(() => {
    const all = currentCalendar?.posts ?? [];
    return {
      total: all.length,
      planned: all.filter((p) => p.status === "Planned").length,
      scheduled: all.filter((p) => p.status === "Scheduled").length,
      posted: all.filter((p) => p.status === "Posted").length,
    };
  }, [currentCalendar]);

  const selectedPost = useMemo(() => {
    if (!selectedPostId || !currentCalendar) return null;
    return currentCalendar.posts.find((p) => p.id === selectedPostId) ?? null;
  }, [selectedPostId, currentCalendar]);

  async function handleGenerateCalendar() {
    if (brief.services.length === 0) {
      setActiveTab("brief");
      setGenerationError("Please add at least one nail service before generating.");
      return;
    }

    setIsGenerating(true);
    setGenerationError(null);

    try {
      const response = await fetch("/api/generate-calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year,
          monthIndex,
          ...brief,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate your content calendar.");
      }

      const generated = data as MonthCalendar;
      setCalendars((prev) => ({
        ...prev,
        [generated.monthKey]: generated,
      }));
      setFormatFilter("All");
      setStatusFilter("All");
      setSearchQuery("");
      setActiveTab("calendar");
      showToast(`Created ${generated.posts.length} posts for ${monthName} ${year}.`);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong while generating the calendar.";
      setGenerationError(message);
    } finally {
      setIsGenerating(false);
    }
  }

  function handleUpdatePost(updated: CalendarPost) {
    setCalendars((prev) => {
      const cal = prev[monthKey];
      if (!cal) return prev;
      return {
        ...prev,
        [monthKey]: {
          ...cal,
          posts: cal.posts
            .map((p) => (p.id === updated.id ? updated : p))
            .sort((a, b) => a.date.localeCompare(b.date)),
        },
      };
    });
  }

  function handleUpdateStatus(postId: string, status: PostStatus) {
    const cal = calendars[monthKey];
    if (!cal) return;
    const existing = cal.posts.find((p) => p.id === postId);
    if (!existing) return;
    handleUpdatePost({ ...existing, status });
  }

  function handleMovePost(postId: string, newDate: string) {
    const cal = calendars[monthKey];
    if (!cal) return;
    const existing = cal.posts.find((p) => p.id === postId);
    if (!existing || existing.date === newDate) return;

    const parsed = new Date(`${newDate}T12:00:00`);
    const dayOfWeek = Number.isNaN(parsed.getTime())
      ? existing.dayOfWeek
      : JS_DAYS[parsed.getDay()];

    handleUpdatePost({ ...existing, date: newDate, dayOfWeek });
    showToast(`Moved "${existing.title}" to ${newDate}.`);
  }

  function handleDeletePost(postId: string) {
    setCalendars((prev) => {
      const cal = prev[monthKey];
      if (!cal) return prev;
      return {
        ...prev,
        [monthKey]: {
          ...cal,
          posts: cal.posts.filter((p) => p.id !== postId),
        },
      };
    });
    setSelectedPostId(null);
    showToast("Post removed from calendar.");
  }

  function handleQuickAddPost(dateStr: string) {
    const parsed = new Date(`${dateStr}T12:00:00`);
    const dayOfWeek = Number.isNaN(parsed.getTime()) ? "Mon" : JS_DAYS[parsed.getDay()];
    const newPost: CalendarPost = {
      id: `manual-${dateStr}-${Math.random().toString(36).slice(2, 7)}`,
      date: dateStr,
      dayOfWeek,
      service: brief.services[0] ?? "Signature Manicure",
      theme: brief.themes[0] ?? `${monthName} Spotlight`,
      contentPillar: "Showcase",
      format: brief.preferredFormats[0] ?? "Reel",
      title: "New Studio Post",
      hook: "Open with a clean close-up hook that speaks to your client's nail goal.",
      caption: "",
      cta: brief.bookingCta,
      hashtags: ["#nailstudio", "#manicureinspo", "#nailart"],
      suggestedTime: "6:00 PM",
      timeRationale: "Early evening browsing window.",
      visualDirection: "Capture a crisp shot of your finished set in soft natural light.",
      platform: brief.platforms[0] ?? "Instagram",
      status: "Planned",
    };

    setCalendars((prev) => {
      const existing = prev[monthKey];
      if (existing) {
        return {
          ...prev,
          [monthKey]: {
            ...existing,
            posts: [...existing.posts, newPost].sort((a, b) =>
              a.date.localeCompare(b.date)
            ),
          },
        };
      }
      return {
        ...prev,
        [monthKey]: {
          monthKey,
          year,
          monthIndex,
          generatedAt: new Date().toISOString(),
          isSample: false,
          strategySummary: `Custom monthly calendar for ${monthName} ${year}.`,
          posts: [newPost],
        },
      };
    });
    setSelectedPostId(newPost.id);
  }

  async function handleCopyMonth() {
    if (!currentCalendar) return;
    try {
      await navigator.clipboard.writeText(
        formatCalendarAsText(currentCalendar, brief.studioName)
      );
      setCopiedMonth(true);
      showToast("Full month plan copied to clipboard.");
      window.setTimeout(() => setCopiedMonth(false), 2000);
    } catch {
      showToast("Unable to access clipboard in this browser.");
    }
  }

  function handleExportCsv() {
    if (!currentCalendar) return;
    exportCalendarToCSV(currentCalendar);
    showToast(`Downloaded glossplan-${currentCalendar.monthKey}.csv.`);
  }

  const navItems: Array<{ id: ViewTab; label: string }> = [
    { id: "calendar", label: "Calendar" },
    { id: "plan", label: "Content Plan" },
    { id: "list", label: "List View" },
    { id: "brief", label: "Studio Brief" },
  ];

  const estimatedThisMonth = estimateMonthlyPosts(
    year,
    monthIndex,
    brief.postsPerWeek,
    brief.preferredDays
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF7FA] text-[#2A111D]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#F2D4E0]">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab("calendar")}
            className="font-serif text-[26px] font-semibold tracking-tight text-[#D81B60] whitespace-nowrap shrink-0"
          >
            GlossPlan
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 text-sm whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? "text-[#2A111D] font-semibold"
                      : "text-[#6B4857] hover:text-[#2A111D]"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-[#D81B60]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => {
                if (activeTab === "brief") {
                  handleGenerateCalendar();
                } else {
                  setActiveTab("brief");
                }
              }}
              className="px-4 py-2 text-sm font-medium bg-[#D81B60] text-white hover:bg-[#B81450] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {isGenerating
                ? "Planning..."
                : activeTab === "brief"
                  ? "Generate Month"
                  : "Plan Month"}
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden flex items-center gap-5 px-5 border-t border-[#F2D4E0] overflow-x-auto h-11 bg-[#FFF7FA]"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`text-xs font-medium whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors ${
                  active
                    ? "text-[#D81B60] border-[#D81B60]"
                    : "text-[#6B4857] border-transparent"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-5 sm:px-8 py-8 print-full">
        {/* Live Generation Progress Banner */}
        {isGenerating && (
          <section
            aria-live="polite"
            className="mb-8 bg-white border border-[#F2D4E0] p-6 sm:p-8"
          >
            <h2 className="font-serif text-2xl font-semibold text-[#2A111D]">
              Planning {monthName} {year} for {brief.studioName}
            </h2>
            <p className="mt-1 text-sm text-[#6B4857]">
              Building {estimatedThisMonth} ready-to-use posts across your services and seasonal themes.
            </p>
            <ol className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#F2D4E0] pt-5 text-sm">
              {[
                {
                  step: "01. Mapping schedule dates",
                  detail: `Assigning ${brief.postsPerWeek}×/week across ${monthName}`,
                },
                {
                  step: "02. Pairing services & themes",
                  detail: `Balancing ${brief.services.length} services with seasonal moments`,
                },
                {
                  step: "03. Writing hooks & captions",
                  detail: "Matching formats, filming notes, and posting times",
                },
              ].map((s, idx) => {
                const active = planningStage === idx;
                const done = planningStage > idx;
                return (
                  <li
                    key={s.step}
                    className={`transition-opacity ${
                      active ? "opacity-100 animate-step-pulse" : done ? "opacity-100" : "opacity-45"
                    }`}
                  >
                    <div
                      className={`font-medium ${
                        done || active ? "text-[#D81B60]" : "text-[#2A111D]"
                      }`}
                    >
                      {s.step}
                    </div>
                    <div className="text-xs text-[#6B4857] mt-0.5">{s.detail}</div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {/* Inline error banner outside brief tab */}
        {generationError && activeTab !== "brief" && (
          <div
            role="alert"
            className="mb-6 bg-white border border-[#8C1D18]/40 px-5 py-3.5 flex items-center justify-between gap-4 text-sm text-[#8C1D18]"
          >
            <span>{generationError}</span>
            <button
              type="button"
              onClick={() => setGenerationError(null)}
              className="text-xs font-medium underline underline-offset-4 shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Studio Brief Tab */}
        {activeTab === "brief" && (
          <StudioBriefPanel
            brief={brief}
            year={year}
            monthIndex={monthIndex}
            isGenerating={isGenerating}
            generationError={generationError}
            onChangeBrief={setBrief}
            onChangeMonth={handleChangeMonth}
            onGenerate={handleGenerateCalendar}
          />
        )}

        {/* Calendar / Content Plan / List View Shared Month Header */}
        {activeTab !== "brief" && (
          <div className="space-y-6">
            {/* Month Heading + Switcher + Key Counts */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#F2D4E0]">
              <div>
                <div className="flex items-center gap-3 text-xs text-[#6B4857] mb-2">
                  <span>{brief.studioName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {brief.postsPerWeek}×/week cadence
                  </span>
                  {currentCalendar?.isSample && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#D81B60] font-medium">
                        Starter preview
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Previous month"
                    className="no-print p-1.5 border border-[#F2D4E0] bg-white text-[#6B4857] hover:text-[#2A111D] hover:border-[#D81B60]/50 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                  <h1 className="font-serif text-[clamp(2rem,3.4vw,2.75rem)] font-semibold leading-none text-[#2A111D] min-w-[230px] text-center sm:text-left">
                    {monthName} {year}
                  </h1>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Next month"
                    className="no-print p-1.5 border border-[#F2D4E0] bg-white text-[#6B4857] hover:text-[#2A111D] hover:border-[#D81B60]/50 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              {/* Clean unboxed tabular summary + export actions */}
              <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
                <div className="flex items-center gap-6 text-sm">
                  <div>
                    <div className="font-mono text-lg font-medium tabular-nums text-[#2A111D] leading-tight">
                      {counts.total}
                    </div>
                    <div className="text-[11px] text-[#866071]">Total</div>
                  </div>
                  <div>
                    <div className="font-mono text-lg font-medium tabular-nums text-[#6B4857] leading-tight">
                      {counts.planned}
                    </div>
                    <div className="text-[11px] text-[#866071]">Planned</div>
                  </div>
                  <div>
                    <div className="font-mono text-lg font-medium tabular-nums text-[#B45309] leading-tight">
                      {counts.scheduled}
                    </div>
                    <div className="text-[11px] text-[#866071]">Scheduled</div>
                  </div>
                  <div>
                    <div className="font-mono text-lg font-medium tabular-nums text-[#047857] leading-tight">
                      {counts.posted}
                    </div>
                    <div className="text-[11px] text-[#866071]">Posted</div>
                  </div>
                </div>

                {currentCalendar && (
                  <div className="no-print flex items-center gap-2 border-l border-[#F2D4E0] pl-5">
                    <button
                      type="button"
                      onClick={handleCopyMonth}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-[#F2D4E0] text-[#2A111D] hover:border-[#D81B60]/50 transition-colors whitespace-nowrap shrink-0"
                    >
                      {copiedMonth ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#047857]" strokeWidth={1.75} />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Copy Plan
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-[#F2D4E0] text-[#2A111D] hover:border-[#D81B60]/50 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Export CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      title="Print calendar"
                      aria-label="Print calendar"
                      className="p-2 bg-white border border-[#F2D4E0] text-[#6B4857] hover:text-[#2A111D] hover:border-[#D81B60]/50 transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Quiet sample notice when previewing starter calendar */}
            {currentCalendar?.isSample && (
              <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FCE8F0]/70 border border-[#F5B8CF] px-5 py-3 text-sm">
                <p className="text-[#5E1F3A]">
                  Previewing a sample {monthName} calendar for Studio Verre. Customize your own services and seasonal themes to generate a bespoke plan.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("brief")}
                  className="text-xs font-semibold text-[#D81B60] hover:text-[#B81450] underline underline-offset-4 whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  Customize Studio Brief
                </button>
              </div>
            )}

            {/* Empty state when viewing a month without a calendar yet */}
            {!currentCalendar ? (
              <section className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#F2D4E0] items-stretch">
                <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center gap-6">
                  <div>
                    <div className="text-xs text-[#D81B60] font-medium mb-2">
                      No plan saved yet for {monthName} {year}
                    </div>
                    <h2 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight text-[#2A111D]">
                      Ready to map out {monthName}?
                    </h2>
                    <p className="mt-3 text-[15px] leading-relaxed text-[#6B4857] max-w-lg">
                      We will pair your {brief.services.length} nail services with upcoming {monthName} themes at {brief.postsPerWeek}×/week ({estimatedThisMonth} ready-to-use posts with hooks, captions, formats, and posting times).
                    </p>
                  </div>

                  <div className="text-xs text-[#6B4857] leading-relaxed">
                    <span className="font-medium text-[#2A111D]">
                      Suggested {monthName} themes:{" "}
                    </span>
                    {getSeasonalThemeSuggestions(monthIndex).join(" · ")}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={handleGenerateCalendar}
                      className="px-5 py-2.5 text-sm font-medium bg-[#D81B60] text-white hover:bg-[#B81450] disabled:opacity-50 transition-colors"
                    >
                      {isGenerating
                        ? `Planning ${monthName}...`
                        : `Generate ${monthName} Calendar`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("brief")}
                      className="px-5 py-2.5 text-sm font-medium border border-[#F2D4E0] text-[#2A111D] hover:border-[#D81B60] transition-colors"
                    >
                      Edit Services &amp; Themes First
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 min-h-[240px] lg:min-h-0 overflow-hidden bg-[#FDEFF5]">
                  <StudioMedia
                    src={STUDIO_IMAGES.chromeAlmond}
                    alt="Editorial macro photograph of glazed pearl chrome almond nails"
                    fallbackLabel={`${monthName} Inspiration`}
                    className="w-full h-full lg:h-full object-cover"
                  />
                </div>
              </section>
            ) : (
              <>
                {/* Filter bar for Calendar & List Views */}
                {(activeTab === "calendar" || activeTab === "list") && (
                  <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Segmented format filter */}
                    <div className="flex items-center gap-1 p-1 bg-[#FDEFF5] overflow-x-auto max-w-full">
                      {(["All", ...ALL_FORMATS] as Array<"All" | PostFormat>).map(
                        (fmt) => {
                          const active = formatFilter === fmt;
                          return (
                            <button
                              key={fmt}
                              type="button"
                              onClick={() => setFormatFilter(fmt)}
                              className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                                active
                                  ? "bg-white text-[#2A111D] shadow-xs"
                                  : "text-[#6B4857] hover:text-[#2A111D]"
                              }`}
                            >
                              {fmt}
                            </button>
                          );
                        }
                      )}
                    </div>

                    {/* Search, Status filter, Add Post */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                      <div className="relative flex-1 sm:w-56">
                        <Search
                          className="w-3.5 h-3.5 text-[#866071] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          strokeWidth={1.75}
                        />
                        <input
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search service, theme, hook..."
                          aria-label="Search posts"
                          className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
                        />
                      </div>

                      <select
                        aria-label="Filter by status"
                        value={statusFilter}
                        onChange={(e) =>
                          setStatusFilter(e.target.value as "All" | PostStatus)
                        }
                        className="px-3 py-2 text-xs bg-white border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
                      >
                        <option value="All">All statuses</option>
                        {ALL_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          handleQuickAddPost(
                            `${year}-${String(monthIndex + 1).padStart(2, "0")}-15`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-[#F2D4E0] text-[#2A111D] hover:border-[#D81B60] transition-colors whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Add Post
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === "calendar" && (
                  <CalendarGrid
                    year={year}
                    monthIndex={monthIndex}
                    posts={filteredPosts}
                    selectedPostId={selectedPostId}
                    onSelectPost={(post) => setSelectedPostId(post.id)}
                    onMovePost={handleMovePost}
                    onQuickAddPost={handleQuickAddPost}
                  />
                )}

                {activeTab === "list" && (
                  <PostListView
                    posts={filteredPosts}
                    onSelectPost={(post) => setSelectedPostId(post.id)}
                    onUpdateStatus={handleUpdateStatus}
                  />
                )}

                {activeTab === "plan" && (
                  <ContentPlanView
                    calendar={currentCalendar}
                    onSelectPost={(post) => setSelectedPostId(post.id)}
                    onEditBrief={() => setActiveTab("brief")}
                  />
                )}
              </>
            )}
          </div>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="no-print border-t border-[#F2D4E0] bg-white mt-auto">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#866071]">
          <span>GlossPlan · Social media planning for nail artists and salons</span>
          <span>Calendars save automatically in your browser</span>
        </div>
      </footer>

      {/* Post Editor Slide-Over Drawer */}
      <PostDrawer
        post={selectedPost}
        brief={brief}
        onClose={() => setSelectedPostId(null)}
        onUpdate={handleUpdatePost}
        onDelete={handleDeletePost}
      />

      {/* Quiet Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 text-xs font-medium bg-[#2A111D] text-white shadow-sm whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
