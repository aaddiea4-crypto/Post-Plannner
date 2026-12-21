export type PostFormat =
  | "Reel"
  | "Carousel"
  | "Static Post"
  | "Story Sequence"
  | "Before & After";

export type ContentPillar =
  | "Showcase"
  | "Education"
  | "Trend"
  | "Behind the Scenes"
  | "Client Love"
  | "Promo";

export type PostStatus = "Planned" | "Scheduled" | "Posted";

export type Platform = "Instagram" | "TikTok" | "Facebook";

export interface CalendarPost {
  id: string;
  date: string; // YYYY-MM-DD
  dayOfWeek: string;
  service: string;
  theme: string;
  contentPillar: ContentPillar;
  format: PostFormat;
  title: string;
  hook: string;
  caption: string;
  cta: string;
  hashtags: string[];
  suggestedTime: string;
  timeRationale: string;
  visualDirection: string;
  platform: Platform;
  status: PostStatus;
}

export interface StudioBrief {
  studioName: string;
  handle: string;
  services: string[];
  themes: string[];
  postsPerWeek: number;
  preferredFormats: PostFormat[];
  platforms: Platform[];
  brandVoice: string;
  primaryGoal: string;
  bookingCta: string;
  timezone: string;
  preferredDays: string[];
}

export interface MonthCalendar {
  monthKey: string; // YYYY-MM
  year: number;
  monthIndex: number; // 0-11
  generatedAt: string;
  isSample?: boolean;
  strategySummary: string;
  posts: CalendarPost[];
}

export const ALL_FORMATS: PostFormat[] = [
  "Reel",
  "Carousel",
  "Static Post",
  "Story Sequence",
  "Before & After",
];

export const ALL_PILLARS: ContentPillar[] = [
  "Showcase",
  "Education",
  "Trend",
  "Behind the Scenes",
  "Client Love",
  "Promo",
];

export const ALL_PLATFORMS: Platform[] = ["Instagram", "TikTok", "Facebook"];

export const ALL_STATUSES: PostStatus[] = ["Planned", "Scheduled", "Posted"];

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const BRAND_VOICES = [
  "Warm & Friendly",
  "Minimal & Editorial",
  "Playful & Bold",
  "Educational Expert",
];

export const PRIMARY_GOALS = [
  "Fill open booking slots",
  "Grow saves and shares",
  "Build local trust and repeat clients",
  "Highlight signature nail art",
];

export function formatMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
}

export function getSeasonalThemeSuggestions(monthIndex: number): string[] {
  const byMonth: Record<number, string[]> = {
    0: [
      "New Year Clean-Girl Reset",
      "Winter Velvet & Cat-Eye",
      "Deep Cherry & Espresso Shades",
      "Cuticle Rehab & Nail Health",
      "Early Valentine's Preview",
    ],
    1: [
      "Valentine's Micro-Hearts",
      "Galentine's Appointments",
      "Sheer Blush & Red French",
      "Self-Love Spa Add-Ons",
      "Late Winter Glossy Neutrals",
    ],
    2: [
      "Early Spring Pastels",
      "Cherry Blossom & Floral Art",
      "St. Patrick's Subtle Sage",
      "Spring Break Vacation Sets",
      "Builder Gel Fresh Fill Season",
    ],
    3: [
      "Bridal Trial Season",
      "Butter Yellow & Sheer Lilac",
      "Earth Day Clean Nail Care",
      "Aura & Watercolor Nails",
      "Mother's Day Gift Booking",
    ],
    4: [
      "Mother's Day Manicures",
      "Memorial Day Long Weekend",
      "Graduation & Prom Sets",
      "Pearl & Glazed Chrome",
      "Pedicure Season Kickoff",
    ],
    5: [
      "Wedding Guest Elegance",
      "Summer Brights & Jelly Gel",
      "Vacation-Proof Gel-X",
      "Coastal Blue & Shell Textures",
      "Mid-Year Appointment Reminders",
    ],
    6: [
      "Fourth of July Subtle Spark",
      "Tropical & Citrus Accents",
      "Sun-Kissed Shimmer & Chrome",
      "High-Heat Retention Tips",
      "Mid-Summer Pedi Refresh",
    ],
    7: [
      "Late Summer Sunset Tones",
      "Back-to-School Short Sets",
      "Elevated Tortoiseshell Preview",
      "Transition Neutrals & Olive",
      "Labor Day Weekend Glow",
    ],
    8: [
      "Early Fall Espresso & Plum",
      "NYFW Inspired Minimalist Art",
      "Autumn Chrome Overlays",
      "Cozy Sweater-Weather Neutrals",
      "Nail Strengthening After Summer",
    ],
    9: [
      "Spooky Chic Halloween Sets",
      "Black Cherry & Oxblood",
      "Classic Tortoiseshell & Gold Foil",
      "Fall Wedding Nails",
      "Holiday Pre-Booking Tease",
    ],
    10: [
      "Thanksgiving Warm Neutrals",
      "Small Business Saturday",
      "December Slot Release Alert",
      "Velvet & Champagne Shimmer",
      "Cuticle Oil Gift Ideas",
    ],
    11: [
      "Holiday Party Sparkle & Chrome",
      "New Year's Eve Glam Sets",
      "Winter Wonderland Minimal Art",
      "Last-Minute Gift Cards",
      "Year-in-Review Client Favorites",
    ],
  };
  return byMonth[monthIndex] ?? byMonth[0];
}
