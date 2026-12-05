import { formatNewsDate, type NewsArticle } from "./newsApi";

/** A single news article tile. */
export function NewsCard({ article }: { article: NewsArticle }) {
  return (
    <article
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-float"
    >
      {article.image_url && (
        <div className="relative h-48 overflow-hidden bg-muted">
          <img
            src={article.image_url}
            alt={article.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => {
              e.currentTarget.src = "/api/placeholder/400/200";
            }}
          />
          <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white shadow-sm backdrop-blur">
            {article.source_id || "News"}
          </span>
        </div>
      )}
      <div className="flex flex-grow flex-col p-5">
        <div className="mb-2 text-xs font-medium text-muted-foreground">
          {formatNewsDate(article.pubDate)}
        </div>
        <h2 className="mb-3 line-clamp-2 text-lg font-semibold text-foreground">
          {article.title}
        </h2>
        <p className="mb-4 line-clamp-3 flex-grow text-sm text-muted-foreground">
          {article.description}
        </p>
        <a
          href={article.link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto inline-flex items-center text-sm font-medium text-primary transition-colors hover:text-primary/80"
        >
          Read full article
          <svg
            className="ml-1 size-3 transition-transform group-hover:translate-x-1"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L12.586 11H5a1 1 0 110-2h7.586l-2.293-2.293a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </a>
      </div>
    </article>
  );
}
