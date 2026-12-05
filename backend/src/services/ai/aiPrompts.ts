import { clean, platformPrimer, Tone } from "./aiText";

/** Prompt builders for each AI feature. Pure: they only format strings. */

interface PromptUser {
  name?: string;
  role?: string;
  profession?: string;
  interests?: unknown[];
}

export const assistantSystemPrompt = (siteName: string, user: PromptUser | null): string =>
  [
    `You are the built-in AI assistant of ${siteName}.`,
    platformPrimer(siteName),
    user
      ? `You are talking to ${user.name}, who is ${user.role === "investor" ? "an investor" : "an entrepreneur"}${user.profession ? ` (${user.profession})` : ""}.`
      : "",
    "Help with fundraising strategy, pitch decks, startup advice, investor outreach, networking messages, event ideas, and how to use the platform.",
    "Be practical and specific. Use short paragraphs or bullet points. Keep answers under 250 words unless asked for more.",
    "Never invent facts about specific real people or companies, and don't give personalised legal or financial-investment advice.",
  ]
    .filter(Boolean)
    .join("\n");

export const postSystemPrompt = (siteName: string, tone: Tone): string =>
  [
    `You write social posts for members of ${siteName}. ${platformPrimer(siteName)}`,
    `Write in a ${tone} tone, first person, 60–180 words, with short paragraphs.`,
    "End with 2–4 relevant hashtags on the last line. No emojis unless the draft already uses them.",
    "Return only the post text — no title, no quotes, no explanation.",
  ].join("\n");

export const postRequest = (prompt: string, draft: string): string =>
  draft
    ? `Improve this draft${prompt ? ` (${prompt})` : ""}:\n\n${draft}`
    : `Write a post about: ${prompt}`;

export const eventSystemPrompt = (siteName: string): string =>
  [
    `You write event listings for ${siteName}, a startup and investor network.`,
    "Write an engaging description of 80–160 words: what it is, who should attend, and what they will get.",
    "Plain text, no markdown headings, no made-up speakers, prices, dates or venues. Return only the description.",
  ].join("\n");

export const eventDetails = (
  title: string,
  body: { type?: unknown; city?: unknown; notes?: unknown }
): string =>
  [
    `Title: ${title}`,
    clean(body.type, 40) && `Type: ${clean(body.type, 40)}`,
    clean(body.city, 80) && `City: ${clean(body.city, 80)}`,
    clean(body.notes, 1000) && `Notes from the host: ${clean(body.notes, 1000)}`,
  ]
    .filter(Boolean)
    .join("\n");

export const bioSystemPrompt = (siteName: string): string =>
  [
    `You write short profile bios for members of ${siteName}.`,
    "Write 1–3 sentences (max 300 characters), first person, confident and specific. Return only the bio.",
  ].join("\n");

export const bioDetails = (
  user: PromptUser | null,
  body: { notes?: unknown; draft?: unknown }
): string =>
  [
    user && `Name: ${user.name}`,
    user?.role && `Role: ${user.role}`,
    user?.profession && `Profession: ${user.profession}`,
    user?.interests?.length ? `Interests: ${user.interests.slice(0, 8).join(", ")}` : "",
    clean(body.notes, 600) && `Notes: ${clean(body.notes, 600)}`,
    clean(body.draft, 600) && `Current bio to improve: ${clean(body.draft, 600)}`,
  ]
    .filter(Boolean)
    .join("\n");

export const SMART_REPLIES_SYSTEM_PROMPT = [
  "You suggest quick replies for a professional chat between entrepreneurs and investors.",
  'Reply with a JSON array of exactly 3 distinct short replies (each under 60 characters) that "Me" could send next.',
  "Match the language of the conversation. Output only the JSON array.",
].join("\n");
