import { sampleNews } from "./sampleNews";

/** A news article in the newsdata.io response format. */
export interface NewsArticle {
  title: string;
  description: string;
  link: string;
  image_url: string;
  pubDate: string;
  source_id: string;
  content?: string;
  creator?: string[];
  category?: string[];
}

interface NewsDataResponse {
  status: string;
  totalResults?: number;
  results?: NewsArticle[];
  message?: string;
  code?: string;
  nextPage?: string;
}

export const NEWS_CATEGORIES = ["business", "technology", "finance", "economy"] as const;

/** Public newsdata.io key, from frontend/.env. Without it the feed shows sample articles. */
const NEWSDATA_API_KEY = import.meta.env.VITE_NEWSDATA_API_KEY as string | undefined;
const REQUEST_TIMEOUT_MS = 8000;

// UI categories mapped to the API's category and keyword search.
const CATEGORY_MAP: Record<string, string> = { business: "business", technology: "technology", finance: "business", economy: "business" };
const CATEGORY_QUERY: Record<string, string> = {
  finance: "finance OR investment OR banking",
  economy: "economy OR economic OR gdp OR inflation",
  business: "business",
};

/** Thrown when the API answered but gave nothing usable; the UI falls back to sample data. */
export class NewsUnavailableError extends Error {}

export async function fetchNews(category: string): Promise<NewsArticle[]> {
  if (!NEWSDATA_API_KEY) throw new NewsUnavailableError("News API key is not configured");
  const params = new URLSearchParams({ apikey: NEWSDATA_API_KEY, language: "en", country: "in" });
  params.append("category", CATEGORY_MAP[category] || "business");
  if (CATEGORY_QUERY[category]) params.append("q", CATEGORY_QUERY[category]);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`https://newsdata.io/api/1/news?${params.toString()}`, {
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      signal: controller.signal,
      cache: "no-cache",
    });
    if (!response.ok) throw new NewsUnavailableError(`Error ${response.status}: ${response.statusText}`);
    const data: NewsDataResponse = await response.json();
    if (data.status !== "success") throw new NewsUnavailableError(data.message || "API returned an error");
    if (!data.results?.length) throw new NewsUnavailableError("No articles found");
    return data.results;
  } finally {
    clearTimeout(timeoutId);
  }
}

/** Sample articles filtered to roughly match a category. */
export function getSampleNewsForCategory(category: string): NewsArticle[] {
  const has = (text: string, word: string) => text.toLowerCase().includes(word);
  switch (category) {
    case "business":
      return sampleNews.slice(0, 4);
    case "technology":
      return sampleNews.filter((article) => article.category?.includes("technology"));
    case "finance":
      return sampleNews.filter(
        (a) => has(a.title, "financial") || has(a.title, "market") || has(a.description, "funding")
      );
    case "economy":
      return sampleNews.filter(
        (a) => has(a.title, "economic") || has(a.description, "growth") || has(a.title, "forecast")
      );
    default:
      return sampleNews;
  }
}

export const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export function formatNewsDate(dateString: string): string {
  try {
    return new Date(dateString).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  } catch {
    return dateString || "Unknown date";
  }
}
