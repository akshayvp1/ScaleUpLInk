import { useEffect, useState } from "react";

import { fetchNews, getSampleNewsForCategory, NewsUnavailableError, type NewsArticle } from "./newsApi";

/** Loads news for a category, falling back to sample articles when the API fails. */
export function useNews(category: string) {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchNews(category)
      .then((articles) => {
        if (cancelled) return;
        setNews(articles);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.warn("News API error, using sample data:", err);
        setNews(getSampleNewsForCategory(category));
        setError(
          err instanceof NewsUnavailableError
            ? "Using sample data - Could not connect to newsdata.io API"
            : err instanceof Error
              ? err.message
              : "Failed to fetch news"
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    // Ignore a slower response for a category the user already left.
    return () => {
      cancelled = true;
    };
  }, [category, retryCount]);

  return { news, loading, error, retry: () => setRetryCount((count) => count + 1) };
}
