import type { NewsArticle } from "./newsApi";

/** Offline fallback articles in the newsdata.io shape. */
export const sampleNews: NewsArticle[] = [
  {
    title: "Tech Giant Announces New Business Intelligence Platform",
    description: "The new platform aims to revolutionize how businesses analyze and visualize their data with AI-powered insights and real-time dashboards.",
    link: "#",
    image_url: "/api/placeholder/400/200",
    pubDate: "2025-04-03T09:30:00Z",
    source_id: "business_tech_today",
    category: ["business", "technology"]
  },
  {
    title: "Global Markets React to Federal Reserve Interest Rate Decision",
    description: "Stock markets worldwide showed mixed reactions to the latest Federal Reserve policy announcement as investors weigh inflation concerns against growth prospects.",
    link: "#",
    image_url: "/api/placeholder/400/200",
    pubDate: "2025-04-02T16:45:00Z",
    source_id: "financial_times",
    category: ["business", "finance"]
  },
  {
    title: "Major Merger Announced Between Two Leading Industry Players",
    description: "The $50 billion merger is expected to reshape the competitive landscape in the sector and create one of the largest companies in the industry.",
    link: "#",
    image_url: "/api/placeholder/400/200",
    pubDate: "2025-04-02T11:20:00Z",
    source_id: "business_insider",
    category: ["business"]
  },
  {
    title: "Startup Secures Record Funding for Sustainable Business Solution",
    description: "The innovative company raised $200 million in Series C funding to expand its eco-friendly business operations platform to new markets.",
    link: "#",
    image_url: "/api/placeholder/400/200",
    pubDate: "2025-04-01T14:15:00Z",
    source_id: "techcrunch",
    category: ["business", "startup"]
  },
  {
    title: "New AI Technology Transforms Supply Chain Management",
    description: "Companies implementing the new AI-driven logistics platform report 30% reduction in inventory costs and 25% faster delivery times.",
    link: "#",
    image_url: "/api/placeholder/400/200",
    pubDate: "2025-03-30T10:20:00Z",
    source_id: "tech_insights",
    category: ["technology", "business"]
  },
  {
    title: "Economic Outlook: Analysts Predict Steady Growth in Q2",
    description: "Leading economists forecast continued expansion with inflation rates stabilizing and consumer confidence reaching a three-year high.",
    link: "#",
    image_url: "/api/placeholder/400/200",
    pubDate: "2025-03-29T08:45:00Z",
    source_id: "financial_review",
    category: ["economy", "business"]
  },
  {
    title: "Renewable Energy Investments Hit Record High in Q1",
    description: "Global investments in clean energy projects exceeded $120 billion in the first quarter, marking a 15% increase year-over-year.",
    link: "#",
    image_url: "/api/placeholder/400/200",
    pubDate: "2025-03-28T14:30:00Z",
    source_id: "energy_journal",
    category: ["business", "energy"]
  }
];
