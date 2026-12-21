import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-helium";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const MONTH_NAMES = [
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

const JS_DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_NAME_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function computePostDates(
  year: number,
  monthIndex: number,
  postsPerWeek: number,
  preferredDays: string[]
): Array<{ date: string; dayOfWeek: string }> {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const clampedPerWeek = Math.max(1, Math.min(7, Math.round(postsPerWeek)));

  const defaultOrder =
    clampedPerWeek === 1
      ? [3] // Wed
      : clampedPerWeek === 2
        ? [2, 5] // Tue, Fri
        : clampedPerWeek === 3
          ? [1, 3, 5] // Mon, Wed, Fri
          : clampedPerWeek === 4
            ? [1, 2, 4, 6] // Mon, Tue, Thu, Sat
            : clampedPerWeek === 5
              ? [1, 2, 3, 4, 5] // Mon-Fri
              : clampedPerWeek === 6
                ? [1, 2, 3, 4, 5, 6] // Mon-Sat
                : [0, 1, 2, 3, 4, 5, 6]; // Every day

  let targetDayNums: number[] = [];
  if (Array.isArray(preferredDays) && preferredDays.length > 0) {
    const mapped = preferredDays
      .map((d) => DAY_NAME_MAP[d])
      .filter((n): n is number => typeof n === "number");
    const unique = Array.from(new Set(mapped));
    if (unique.length >= clampedPerWeek) {
      targetDayNums = unique.slice(0, clampedPerWeek);
    } else if (unique.length > 0) {
      targetDayNums = [...unique];
      for (const fallback of defaultOrder) {
        if (targetDayNums.length >= clampedPerWeek) break;
        if (!targetDayNums.includes(fallback)) targetDayNums.push(fallback);
      }
    } else {
      targetDayNums = defaultOrder;
    }
  } else {
    targetDayNums = defaultOrder;
  }

  const targetSet = new Set(targetDayNums);
  const results: Array<{ date: string; dayOfWeek: string }> = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, monthIndex, day);
    const dowNum = d.getDay();
    if (targetSet.has(dowNum)) {
      const mm = String(monthIndex + 1).padStart(2, "0");
      const dd = String(day).padStart(2, "0");
      results.push({
        date: `${year}-${mm}-${dd}`,
        dayOfWeek: JS_DAY_LABELS[dowNum],
      });
    }
  }

  return results;
}

function getApiErrorDetails(err: unknown): { status: number; message: string } {
  const anyErr = err as { status?: number; message?: string; code?: number } | null;
  const rawMessage =
    typeof anyErr?.message === "string"
      ? anyErr.message
      : "An unexpected error occurred while generating the content calendar.";

  if (
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("PERMISSION_DENIED") ||
    anyErr?.status === 403
  ) {
    return {
      status: 403,
      message:
        "Please check your GEMINI_API_KEY configuration in Settings > Secrets and try again.",
    };
  }
  if (rawMessage.includes("RESOURCE_EXHAUSTED") || anyErr?.status === 429) {
    return {
      status: 429,
      message:
        "Rate limit reached on the AI service. Please wait a moment and try again.",
    };
  }
  return {
    status: typeof anyErr?.status === "number" && anyErr.status >= 400 ? anyErr.status : 500,
    message: rawMessage,
  };
}

function parseJsonResponse(text: string | undefined): unknown {
  if (!text) return null;
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const clean = fenced ? fenced[1] : trimmed;
  return JSON.parse(clean);
}

const calendarPostSchema = {
  type: "object",
  properties: {
    date: { type: "string", description: "Exact YYYY-MM-DD date from the provided schedule." },
    service: { type: "string", description: "One of the user's listed nail services." },
    theme: { type: "string", description: "Matched seasonal/holiday theme or evergreen angle." },
    contentPillar: {
      type: "string",
      enum: ["Showcase", "Education", "Trend", "Behind the Scenes", "Client Love", "Promo"],
    },
    format: {
      type: "string",
      enum: ["Reel", "Carousel", "Static Post", "Story Sequence", "Before & After"],
    },
    title: {
      type: "string",
      description: "Concise calendar card label, 3 to 6 words, title case.",
    },
    hook: {
      type: "string",
      description: "Scroll-stopping opening line or on-screen text hook (under 18 words).",
    },
    caption: {
      type: "string",
      description:
        "Ready-to-post social media caption with natural spacing/line breaks, warm human tone, no hashtag block inside.",
    },
    cta: {
      type: "string",
      description: "Short natural call-to-action tailored to the post goal.",
    },
    hashtags: {
      type: "array",
      items: { type: "string" },
      description: "5 to 8 relevant nail studio hashtags starting with #.",
    },
    suggestedTime: {
      type: "string",
      description: "Specific recommended posting time like '11:30 AM' or '6:45 PM'.",
    },
    timeRationale: {
      type: "string",
      description: "Brief 1-sentence reason why this time works for that day and nail audience.",
    },
    visualDirection: {
      type: "string",
      description: "1 to 2 practical sentences describing what to photograph or film at the nail desk.",
    },
    platform: {
      type: "string",
      enum: ["Instagram", "TikTok", "Facebook"],
    },
  },
  required: [
    "date",
    "service",
    "theme",
    "contentPillar",
    "format",
    "title",
    "hook",
    "caption",
    "cta",
    "hashtags",
    "suggestedTime",
    "timeRationale",
    "visualDirection",
    "platform",
  ],
};

const app = express();
app.use(express.json({ limit: "1mb" }));

app.post("/api/generate-calendar", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          "GEMINI_API_KEY is not configured yet. Please check Settings > Secrets to enable AI calendar planning.",
      });
      return;
    }

    const body = req.body ?? {};
    const year = Number(body.year);
    const monthIndex = Number(body.monthIndex);
    const services: string[] = Array.isArray(body.services)
      ? body.services.map((s: unknown) => String(s).trim()).filter(Boolean)
      : [];
    const themes: string[] = Array.isArray(body.themes)
      ? body.themes.map((t: unknown) => String(t).trim()).filter(Boolean)
      : [];
    const postsPerWeek = Number(body.postsPerWeek) || 3;
    const preferredFormats: string[] = Array.isArray(body.preferredFormats)
      ? body.preferredFormats.map((f: unknown) => String(f).trim()).filter(Boolean)
      : ["Reel", "Carousel", "Static Post", "Story Sequence", "Before & After"];
    const platforms: string[] = Array.isArray(body.platforms)
      ? body.platforms.map((p: unknown) => String(p).trim()).filter(Boolean)
      : ["Instagram"];
    const preferredDays: string[] = Array.isArray(body.preferredDays)
      ? body.preferredDays.map((d: unknown) => String(d).trim()).filter(Boolean)
      : [];

    const studioName = String(body.studioName || "Your Nail Studio").trim();
    const handle = String(body.handle || "").trim();
    const brandVoice = String(body.brandVoice || "Warm & Friendly").trim();
    const primaryGoal = String(body.primaryGoal || "Fill open booking slots").trim();
    const bookingCta = String(
      body.bookingCta || "Tap the link in bio to reserve your spot"
    ).trim();
    const timezone = String(body.timezone || "Local time").trim();

    if (!Number.isInteger(year) || year < 2024 || year > 2035) {
      res.status(400).json({ error: "Please select a valid year." });
      return;
    }
    if (!Number.isInteger(monthIndex) || monthIndex < 0 || monthIndex > 11) {
      res.status(400).json({ error: "Please select a valid month." });
      return;
    }
    if (services.length === 0) {
      res.status(400).json({
        error: "Please add at least one nail service before generating a calendar.",
      });
      return;
    }

    const scheduleSlots = computePostDates(year, monthIndex, postsPerWeek, preferredDays);
    const monthName = MONTH_NAMES[monthIndex];
    const effectiveThemes =
      themes.length > 0 ? themes : [`${monthName} Seasonal Manicures`, "Clean Nail Care"];

    const systemInstruction = [
      "You are an experienced social media strategist for independent nail technicians and boutique nail salons.",
      "Your job is to execute a thoughtful content-planning step that creates a cohesive, stress-free monthly social media calendar.",
      "Rules:",
      "- Return EXACTLY one post for every date listed in the schedule slots, matching each date string verbatim.",
      "- Rotate through ALL provided nail services evenly so every service gets visibility across the month.",
      "- Weave in the upcoming holiday and seasonal themes naturally (placing holiday promos slightly before the actual holiday so clients can book ahead).",
      "- Vary formats across consecutive posts using only the user's preferred formats (do not repeat the exact same format three times in a row).",
      "- Vary content pillars (Showcase, Education, Trend, Behind the Scenes, Client Love, Promo) to avoid sounding salesy or repetitive; aim for ~20% Promo max.",
      "- Write hooks that sound like a real nail artist talking to clients—specific, relatable, visual, never robotic corporate marketing jargon or clichés like 'elevate your vibe' or 'unlock your glow'.",
      "- Captions should be concise (2–4 short lines/paragraphs), ready to copy-paste, using restrained natural tone (0–2 tasteful emojis max per caption, never spam).",
      "- Do NOT include hashtags inside the caption field; put them strictly in the hashtags array (5–8 niche, realistic nail tags).",
      "- Vary suggested posting times thoughtfully based on day of week (e.g., commute, lunch break, post-dinner scrolling) and explain briefly in timeRationale.",
      "- Give practical, easy-to-shoot visualDirection that a busy nail tech can capture in 30 seconds at their desk with a phone.",
      "- Provide a concise 2-sentence strategySummary explaining how the month balances services, themes, and formats.",
    ].join("\n");

    const userPrompt = [
      `Plan a complete ${monthName} ${year} social media calendar for "${studioName}"${handle ? ` (${handle})` : ""}.`,
      `Brand voice: ${brandVoice}`,
      `Primary goal: ${primaryGoal}`,
      `Preferred booking CTA: ${bookingCta}`,
      `Audience timezone: ${timezone}`,
      `Posting frequency: ${postsPerWeek} posts per week (${scheduleSlots.length} total scheduled posts).`,
      `Active nail services (cover all of these evenly): ${services.join(", ")}`,
      `Upcoming holiday / seasonal themes: ${effectiveThemes.join(", ")}`,
      `Preferred content formats: ${preferredFormats.join(", ")}`,
      `Target platforms: ${platforms.join(", ")}`,
      "",
      "Schedule slots to populate (generate EXACTLY one post per slot in chronological order):",
      scheduleSlots.map((s) => `- ${s.date} (${s.dayOfWeek})`).join("\n"),
    ].join("\n");

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: systemInstruction,
      input: userPrompt,
      store: false,
      generation_config: {
        thinking_level: "low",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            strategySummary: {
              type: "string",
              description: "2 concise sentences explaining how the month's content mix was planned.",
            },
            posts: {
              type: "array",
              items: calendarPostSchema,
            },
          },
          required: ["strategySummary", "posts"],
        },
      },
    });

    const parsed = parseJsonResponse(interaction.output_text) as {
      strategySummary?: string;
      posts?: Array<Record<string, unknown>>;
    } | null;

    if (!parsed || !Array.isArray(parsed.posts) || parsed.posts.length === 0) {
      res.status(502).json({
        error: "The content planner returned an incomplete schedule. Please try again.",
      });
      return;
    }

    const dayLookup = new Map(scheduleSlots.map((s) => [s.date, s.dayOfWeek]));

    const normalizedPosts = parsed.posts.map((raw, idx) => {
      const slotDate =
        typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)
          ? raw.date
          : scheduleSlots[idx]?.date ?? scheduleSlots[0].date;
      const dateObj = new Date(`${slotDate}T12:00:00`);
      const computedDay =
        dayLookup.get(slotDate) ??
        (Number.isNaN(dateObj.getTime()) ? "Mon" : JS_DAY_LABELS[dateObj.getDay()]);

      const rawHashtags = Array.isArray(raw.hashtags) ? raw.hashtags : [];
      const hashtags = rawHashtags
        .map((h) => String(h).trim())
        .filter(Boolean)
        .map((h) => (h.startsWith("#") ? h : `#${h.replace(/\s+/g, "")}`));

      return {
        id: `post-${slotDate}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        date: slotDate,
        dayOfWeek: computedDay,
        service: String(raw.service || services[idx % services.length]),
        theme: String(raw.theme || effectiveThemes[idx % effectiveThemes.length]),
        contentPillar: String(raw.contentPillar || "Showcase"),
        format: String(raw.format || preferredFormats[idx % preferredFormats.length]),
        title: String(raw.title || `${services[idx % services.length]} Feature`),
        hook: String(raw.hook || ""),
        caption: String(raw.caption || ""),
        cta: String(raw.cta || bookingCta),
        hashtags,
        suggestedTime: String(raw.suggestedTime || "6:00 PM"),
        timeRationale: String(
          raw.timeRationale || "Peak evening browsing window for beauty clients."
        ),
        visualDirection: String(
          raw.visualDirection || "Shoot a clean close-up of the finished set in soft window light."
        ),
        platform: String(raw.platform || platforms[0] || "Instagram"),
        status: "Planned",
      };
    });

    normalizedPosts.sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      monthKey: `${year}-${String(monthIndex + 1).padStart(2, "0")}`,
      year,
      monthIndex,
      generatedAt: new Date().toISOString(),
      isSample: false,
      strategySummary: String(
        parsed.strategySummary ||
          `Balanced ${normalizedPosts.length} posts across your nail services, ${monthName} seasonal themes, and varied formats to keep your page active without burnout.`
      ),
      posts: normalizedPosts,
    });
  } catch (err) {
    console.error("generate-calendar error:", err);
    const { status, message } = getApiErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

app.post("/api/regenerate-post", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          "GEMINI_API_KEY is not configured yet. Please check Settings > Secrets to enable AI rewrites.",
      });
      return;
    }

    const body = req.body ?? {};
    const post = body.post ?? {};
    const instruction = String(body.instruction || "").trim();
    const brandVoice = String(body.brandVoice || "Warm & Friendly").trim();
    const bookingCta = String(
      body.bookingCta || "Tap the link in bio to book your next set"
    ).trim();
    const preferredFormats: string[] = Array.isArray(body.preferredFormats)
      ? body.preferredFormats.map((f: unknown) => String(f).trim()).filter(Boolean)
      : ["Reel", "Carousel", "Static Post", "Story Sequence", "Before & After"];

    const systemInstruction = [
      "You are an experienced social media strategist for independent nail technicians and boutique nail salons.",
      "Rewrite the provided single social media post with a fresh, engaging angle, scroll-stopping hook, natural ready-to-copy caption, clear CTA, 5–8 niche nail hashtags (no hashtags inside caption text), practical desk-level visualDirection, and optimal posting time.",
      "Sound human, crisp, and specific to nail artistry—never robotic or cliché. Use 0–2 tasteful emojis max.",
      `Keep the exact date (${String(post.date || "")}).`,
    ].join("\n");

    const prompt = [
      "Original post details:",
      `- Date: ${String(post.date || "")} (${String(post.dayOfWeek || "")})`,
      `- Service: ${String(post.service || "Signature Nail Service")}`,
      `- Theme: ${String(post.theme || "Seasonal Feature")}`,
      `- Current Format: ${String(post.format || "Reel")}`,
      `- Current Hook: ${String(post.hook || "")}`,
      `- Current Caption: ${String(post.caption || "")}`,
      `- Platform: ${String(post.platform || "Instagram")}`,
      `Allowed formats: ${preferredFormats.join(", ")}`,
      `Brand voice: ${brandVoice}`,
      `Booking CTA preference: ${bookingCta}`,
      instruction
        ? `User rewrite instruction: ${instruction}`
        : "Give this post a noticeably fresher hook, stronger engagement angle, and cleaner caption.",
    ].join("\n");

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: systemInstruction,
      input: prompt,
      store: false,
      generation_config: {
        thinking_level: "low",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: calendarPostSchema,
      },
    });

    const raw = parseJsonResponse(interaction.output_text) as Record<string, unknown> | null;
    if (!raw) {
      res.status(502).json({ error: "Could not rewrite this post. Please try again." });
      return;
    }

    const rawHashtags = Array.isArray(raw.hashtags) ? raw.hashtags : [];
    const hashtags = rawHashtags
      .map((h) => String(h).trim())
      .filter(Boolean)
      .map((h) => (h.startsWith("#") ? h : `#${h.replace(/\s+/g, "")}`));

    res.json({
      post: {
        ...post,
        service: String(raw.service || post.service),
        theme: String(raw.theme || post.theme),
        contentPillar: String(raw.contentPillar || post.contentPillar),
        format: String(raw.format || post.format),
        title: String(raw.title || post.title),
        hook: String(raw.hook || post.hook),
        caption: String(raw.caption || post.caption),
        cta: String(raw.cta || bookingCta),
        hashtags,
        suggestedTime: String(raw.suggestedTime || post.suggestedTime),
        timeRationale: String(raw.timeRationale || post.timeRationale),
        visualDirection: String(raw.visualDirection || post.visualDirection),
        platform: String(raw.platform || post.platform),
      },
    });
  } catch (err) {
    console.error("regenerate-post error:", err);
    const { status, message } = getApiErrorDetails(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GlossPlan server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
