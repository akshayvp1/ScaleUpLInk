import { useState } from 'react';
import { AlertCircle, RefreshCw, Newspaper } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { capitalize, NEWS_CATEGORIES } from './news/newsApi';
import { NewsCard } from './news/NewsCard';
import { useNews } from './news/useNews';

const BusinessNewsComponent = () => {
  const [category, setCategory] = useState('business');
  const { news, loading, error, retry: handleRetry } = useNews(category);

  return (
    <div className="bg-background">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
          <div className="flex items-start gap-4 p-6">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
              <Newspaper className="size-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl [font-family:var(--font-display)]">
                Business &amp; Professional News
              </h1>
              <p className="mt-1 text-muted-foreground">
                Stay updated with the latest developments in the business world.
              </p>
            </div>
          </div>
        </header>

        {/* Category filter */}
        <div className="mb-6 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            News categories
          </h2>
          <div className="flex flex-wrap gap-2">
            {NEWS_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                  category === cat
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                }`}
              >
                {capitalize(cat)}
              </button>
            ))}
          </div>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="flex flex-col items-center justify-center gap-4 py-16">
            <Spinner size="lg" />
            <p className="text-sm text-muted-foreground">Loading latest news...</p>
          </div>
        )}

        {/* Error state with retry button */}
        {error && (
          <div className="mb-6 rounded-xl border border-destructive/30 bg-destructive/5 p-5 shadow-sm sm:p-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
              <div className="min-w-0">
                <h3 className="font-semibold text-destructive">Error loading news</h3>
                <p className="mt-1 text-sm text-destructive/90">{error}</p>
                <p className="mt-2 text-sm text-muted-foreground">Showing sample data instead</p>
                <Button
                  onClick={handleRetry}
                  variant="outline"
                  size="sm"
                  className="mt-4 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <RefreshCw className="mr-2 size-4" />
                  Retry
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* News grid */}
        {!loading && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {news.map((article, index) => (
              <NewsCard key={index} article={article} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && news.length === 0 && !error && (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center shadow-soft">
            <Newspaper className="mb-4 size-14 text-muted-foreground/50" />
            <h3 className="text-lg font-semibold text-foreground">No news articles found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Try changing the category or check back later.
            </p>
            <Button onClick={handleRetry} variant="outline" className="mt-6">
              <RefreshCw className="mr-2 size-4" />
              Refresh
            </Button>
          </div>
        )}

        {/* Footer with API attribution */}
        <footer className="mt-8 border-t border-border pt-6 text-center">
          <p className="text-sm text-muted-foreground">
            Showing {news.length} articles in the{" "}
            {capitalize(category)} category
          </p>
          <p className="mt-1 text-xs text-muted-foreground/70">Powered by newsdata.io</p>
        </footer>
      </div>
    </div>
  );
};

export default BusinessNewsComponent;