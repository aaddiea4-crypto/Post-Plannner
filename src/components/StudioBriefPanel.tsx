import { useState } from "react";
import { Plus, X, ArrowRight } from "lucide-react";
import {
  ALL_FORMATS,
  ALL_PLATFORMS,
  BRAND_VOICES,
  MONTH_NAMES,
  PRIMARY_GOALS,
  Platform,
  PostFormat,
  StudioBrief,
  WEEKDAYS,
  getSeasonalThemeSuggestions,
} from "../types.ts";
import { STUDIO_IMAGES } from "../data/seedCalendar.ts";
import { estimateMonthlyPosts } from "../utils/export.ts";
import { StudioMedia } from "./StudioMedia.tsx";

interface StudioBriefPanelProps {
  brief: StudioBrief;
  year: number;
  monthIndex: number;
  isGenerating: boolean;
  generationError: string | null;
  onChangeBrief: (next: StudioBrief) => void;
  onChangeMonth: (year: number, monthIndex: number) => void;
  onGenerate: () => void;
}

export function StudioBriefPanel({
  brief,
  year,
  monthIndex,
  isGenerating,
  generationError,
  onChangeBrief,
  onChangeMonth,
  onGenerate,
}: StudioBriefPanelProps) {
  const [newService, setNewService] = useState("");
  const [newTheme, setNewTheme] = useState("");

  const monthName = MONTH_NAMES[monthIndex];
  const themeSuggestions = getSeasonalThemeSuggestions(monthIndex).filter(
    (s) => !brief.themes.some((t) => t.toLowerCase() === s.toLowerCase())
  );
  const estimatedCount = estimateMonthlyPosts(
    year,
    monthIndex,
    brief.postsPerWeek,
    brief.preferredDays
  );

  function addService(value?: string) {
    const clean = (value ?? newService).trim();
    if (!clean) return;
    if (!brief.services.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      onChangeBrief({ ...brief, services: [...brief.services, clean] });
    }
    setNewService("");
  }

  function removeService(name: string) {
    onChangeBrief({
      ...brief,
      services: brief.services.filter((s) => s !== name),
    });
  }

  function addTheme(value?: string) {
    const clean = (value ?? newTheme).trim();
    if (!clean) return;
    if (!brief.themes.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      onChangeBrief({ ...brief, themes: [...brief.themes, clean] });
    }
    setNewTheme("");
  }

  function removeTheme(name: string) {
    onChangeBrief({
      ...brief,
      themes: brief.themes.filter((t) => t !== name),
    });
  }

  function toggleFormat(format: PostFormat) {
    const exists = brief.preferredFormats.includes(format);
    if (exists && brief.preferredFormats.length === 1) return;
    onChangeBrief({
      ...brief,
      preferredFormats: exists
        ? brief.preferredFormats.filter((f) => f !== format)
        : [...brief.preferredFormats, format],
    });
  }

  function togglePlatform(platform: Platform) {
    const exists = brief.platforms.includes(platform);
    if (exists && brief.platforms.length === 1) return;
    onChangeBrief({
      ...brief,
      platforms: exists
        ? brief.platforms.filter((p) => p !== platform)
        : [...brief.platforms, platform],
    });
  }

  function togglePreferredDay(day: string) {
    const exists = brief.preferredDays.includes(day);
    onChangeBrief({
      ...brief,
      preferredDays: exists
        ? brief.preferredDays.filter((d) => d !== day)
        : [...brief.preferredDays, day],
    });
  }

  function loadMonthThemes() {
    const suggestions = getSeasonalThemeSuggestions(monthIndex);
    onChangeBrief({ ...brief, themes: suggestions });
  }

  return (
    <div className="space-y-10">
      {/* Split Editorial Brief Intro */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#F2D4E0]">
        <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#D81B60] mb-3">
              Monthly Content Planning
            </p>
            <h1 className="font-serif text-[clamp(2rem,3.4vw,3rem)] font-semibold leading-[1.1] text-[#2A111D]">
              Plan a full month of nail posts in one calm sitting.
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-[#6B4857] max-w-xl">
              List your current services, choose upcoming seasonal or holiday themes, and set your weekly cadence. GlossPlan pairs every date with a varied format, scroll-stopping hook, ready-to-copy caption, and optimal posting time.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6 pt-6 border-t border-[#F2D4E0]">
            <div>
              <div className="font-mono text-2xl font-medium tabular-nums text-[#2A111D]">
                {brief.services.length}
              </div>
              <div className="text-xs text-[#6B4857] mt-0.5">Active services</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-medium tabular-nums text-[#2A111D]">
                {brief.themes.length}
              </div>
              <div className="text-xs text-[#6B4857] mt-0.5">Seasonal themes</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-medium tabular-nums text-[#D81B60]">
                {estimatedCount}
              </div>
              <div className="text-xs text-[#6B4857] mt-0.5">
                Posts in {monthName}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[240px] lg:min-h-0 relative overflow-hidden">
          <StudioMedia
            src={STUDIO_IMAGES.heroDesk}
            alt="Minimalist nail studio desk with cherry lacquer polish bottle and cuticle oil dropper in morning light"
            fallbackLabel="Editorial Nail Desk"
            className="w-full h-full lg:h-full object-cover"
          />
        </div>
      </section>

      {/* Brief Form Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column: Core Inputs (Services, Themes, Cadence) */}
        <div className="lg:col-span-8 space-y-8">
          {/* 01. Target Month & Cadence */}
          <section className="bg-white border border-[#F2D4E0] p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#2A111D]">
                01. Month &amp; Posting Cadence
              </h2>
              <p className="text-sm text-[#6B4857] mt-1">
                Pick the month you want to plan and how often you realistically want to show up.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#6B4857] mb-1.5">
                  Calendar Month
                </label>
                <select
                  value={monthIndex}
                  onChange={(e) => onChangeMonth(year, Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
                >
                  {MONTH_NAMES.map((m, i) => (
                    <option key={m} value={i}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B4857] mb-1.5">
                  Year
                </label>
                <select
                  value={year}
                  onChange={(e) => onChangeMonth(Number(e.target.value), monthIndex)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
                >
                  {[2026, 2027, 2028].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2.5">
                <label
                  htmlFor="cadence-slider"
                  className="text-xs font-medium text-[#6B4857]"
                >
                  Posts per week
                </label>
                <span className="text-sm font-medium font-mono tabular-nums text-[#2A111D]">
                  {brief.postsPerWeek}× / week · {estimatedCount} total in {monthName}
                </span>
              </div>
              <input
                id="cadence-slider"
                type="range"
                min={1}
                max={7}
                step={1}
                value={brief.postsPerWeek}
                onChange={(e) =>
                  onChangeBrief({ ...brief, postsPerWeek: Number(e.target.value) })
                }
                className="w-full accent-[#D81B60]"
              />
              <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#866071] mt-1">
                <span>1</span>
                <span>2</span>
                <span>3</span>
                <span>4</span>
                <span>5</span>
                <span>6</span>
                <span>7</span>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#6B4857] mb-2">
                Preferred posting days
              </span>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((day) => {
                  const active = brief.preferredDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => togglePreferredDay(day)}
                      className={`px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? "bg-[#D81B60] text-white border-[#D81B60]"
                          : "bg-white text-[#6B4857] border-[#F2D4E0] hover:border-[#D81B60]/50 hover:text-[#2A111D]"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 02. Current Nail Services */}
          <section className="bg-white border border-[#F2D4E0] p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#2A111D]">
                02. Your Current Nail Services
              </h2>
              <p className="text-sm text-[#6B4857] mt-1">
                Every service you list here will be rotated evenly through the monthly calendar.
              </p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newService}
                onChange={(e) => setNewService(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addService();
                  }
                }}
                placeholder="e.g., Soft Gel Overlay, Structured Manicure, Nail Removal"
                className="flex-1 px-3.5 py-2.5 text-sm bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addService()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium bg-[#2A111D] text-white hover:bg-[#451C30] whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} />
                Add
              </button>
            </div>

            {brief.services.length > 0 ? (
              <div className="divide-y divide-[#F2D4E0] border-t border-b border-[#F2D4E0]">
                {brief.services.map((service) => (
                  <div
                    key={service}
                    className="flex items-center justify-between py-2.5 text-sm text-[#2A111D]"
                  >
                    <span>{service}</span>
                    <button
                      type="button"
                      onClick={() => removeService(service)}
                      aria-label={`Remove ${service}`}
                      className="p-1 text-[#866071] hover:text-[#8C1D18]"
                    >
                      <X className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#8C1D18]">
                Add at least one nail service to generate your calendar.
              </p>
            )}
          </section>

          {/* 03. Upcoming Holiday & Seasonal Themes */}
          <section className="bg-white border border-[#F2D4E0] p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#2A111D]">
                  03. Upcoming Holiday &amp; Seasonal Themes
                </h2>
                <p className="text-sm text-[#6B4857] mt-1">
                  Add seasonal trends, local events, or holiday booking reminders you want featured.
                </p>
              </div>
              <button
                type="button"
                onClick={loadMonthThemes}
                className="text-xs font-medium text-[#D81B60] hover:text-[#B81450] underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Use {monthName} suggestions
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newTheme}
                onChange={(e) => setNewTheme(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTheme();
                  }
                }}
                placeholder="e.g., Bridal Trial Week, Mother's Day Gift Cards"
                className="flex-1 px-3.5 py-2.5 text-sm bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addTheme()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium bg-[#2A111D] text-white hover:bg-[#451C30] whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} />
                Add
              </button>
            </div>

            {brief.themes.length > 0 && (
              <div className="divide-y divide-[#F2D4E0] border-t border-b border-[#F2D4E0]">
                {brief.themes.map((theme) => (
                  <div
                    key={theme}
                    className="flex items-center justify-between py-2.5 text-sm text-[#2A111D]"
                  >
                    <span>{theme}</span>
                    <button
                      type="button"
                      onClick={() => removeTheme(theme)}
                      aria-label={`Remove ${theme}`}
                      className="p-1 text-[#866071] hover:text-[#8C1D18]"
                    >
                      <X className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {themeSuggestions.length > 0 && (
              <div>
                <span className="block text-xs text-[#866071] mb-2">
                  Quick add for {monthName}:
                </span>
                <div className="flex flex-wrap gap-2">
                  {themeSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addTheme(s)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-[#6B4857] bg-[#FFF7FA] border border-[#F2D4E0] hover:border-[#D81B60]/50 hover:text-[#2A111D] transition-colors"
                    >
                      <Plus className="w-3 h-3" strokeWidth={1.75} />
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right column: Voice, Formats & Generate Action */}
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-white border border-[#F2D4E0] p-6 space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-[#2A111D]">
              Studio Profile &amp; Mix
            </h2>

            <div>
              <label className="block text-xs font-medium text-[#6B4857] mb-1.5">
                Studio Name
              </label>
              <input
                type="text"
                value={brief.studioName}
                onChange={(e) => onChangeBrief({ ...brief, studioName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#6B4857] mb-1.5">
                  Handle
                </label>
                <input
                  type="text"
                  value={brief.handle}
                  onChange={(e) => onChangeBrief({ ...brief, handle: e.target.value })}
                  placeholder="@yourstudio"
                  className="w-full px-3 py-2 text-sm bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B4857] mb-1.5">
                  Timezone
                </label>
                <input
                  type="text"
                  value={brief.timezone}
                  onChange={(e) => onChangeBrief({ ...brief, timezone: e.target.value })}
                  placeholder="EST / PST"
                  className="w-full px-3 py-2 text-sm bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6B4857] mb-1.5">
                Brand Voice
              </label>
              <select
                value={brief.brandVoice}
                onChange={(e) => onChangeBrief({ ...brief, brandVoice: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
              >
                {BRAND_VOICES.map((voice) => (
                  <option key={voice} value={voice}>
                    {voice}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6B4857] mb-1.5">
                Primary Goal
              </label>
              <select
                value={brief.primaryGoal}
                onChange={(e) => onChangeBrief({ ...brief, primaryGoal: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
              >
                {PRIMARY_GOALS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6B4857] mb-1.5">
                Booking Call to Action
              </label>
              <input
                type="text"
                value={brief.bookingCta}
                onChange={(e) => onChangeBrief({ ...brief, bookingCta: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#FFF7FA] border border-[#F2D4E0] text-[#2A111D] focus:border-[#D81B60] focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-[#6B4857] mb-2">
                Platforms
              </span>
              <div className="flex flex-wrap gap-2">
                {ALL_PLATFORMS.map((p) => {
                  const active = brief.platforms.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => togglePlatform(p)}
                      className={`px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? "bg-[#2A111D] text-white border-[#2A111D]"
                          : "bg-white text-[#6B4857] border-[#F2D4E0] hover:text-[#2A111D]"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#6B4857] mb-2">
                Content Formats
              </span>
              <div className="flex flex-wrap gap-2">
                {ALL_FORMATS.map((fmt) => {
                  const active = brief.preferredFormats.includes(fmt);
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => toggleFormat(fmt)}
                      className={`px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? "bg-[#FCE8F0] text-[#D81B60] border-[#D81B60]"
                          : "bg-white text-[#6B4857] border-[#F2D4E0] hover:text-[#2A111D]"
                      }`}
                    >
                      {fmt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[#F2D4E0]">
              <button
                type="button"
                disabled={isGenerating || brief.services.length === 0}
                onClick={onGenerate}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-[#D81B60] text-white hover:bg-[#B81450] disabled:opacity-50 transition-colors"
              >
                {isGenerating ? (
                  "Planning your calendar..."
                ) : (
                  <>
                    Generate {monthName} Calendar
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </>
                )}
              </button>
              <p className="mt-2.5 text-xs text-[#866071] leading-relaxed">
                Generates {estimatedCount} ready-to-use posts with formats, hooks, captions, hashtags, filming notes, and optimal posting times.
              </p>
              {generationError && (
                <p className="mt-3 text-xs text-[#8C1D18]" role="alert">
                  {generationError}
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
