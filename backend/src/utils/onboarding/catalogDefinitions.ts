/** Built-in professions and interests offered during onboarding, plus lookup helpers. */

export interface CatalogDefinition {
  key: string;
  label: string;
  aliases?: string[];
}

export const DEFAULT_PROFESSIONS: CatalogDefinition[] = [
  { key: "investor", label: "Investor" },
  { key: "angel_investor", label: "Angel Investor" },
  { key: "venture_capitalist", label: "Venture Capitalist" },
  { key: "entrepreneur", label: "Entrepreneur" },
  { key: "startup_founder", label: "Startup Founder" },
  { key: "business_owner", label: "Business Owner" },
  { key: "co_founder", label: "Co-founder", aliases: ["cofounder", "co founder"] },
  { key: "business_executive", label: "Business Executive" },
  { key: "other", label: "Other" },
];

export const DEFAULT_INTERESTS: CatalogDefinition[] = [
  { key: "startup_investments", label: "Startup Investments" },
  { key: "funding_fundraising", label: "Funding and Fundraising", aliases: ["funding & fundraising"] },
  { key: "business_networking", label: "Business Networking" },
  { key: "startup_growth", label: "Startup Growth" },
  { key: "venture_capital", label: "Venture Capital" },
  { key: "mentorship", label: "Mentorship" },
  { key: "technology_innovation", label: "Technology and Innovation", aliases: ["technology & innovation"] },
  { key: "business_strategy", label: "Business Strategy" },
  { key: "market_research", label: "Market Research" },
  { key: "business_partnerships", label: "Business Partnerships" },
];

/** "Funding & Fundraising" -> "funding_fundraising". */
export const normalizeKey = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[\s&/]+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");

/** Matches free text against a definition's key, label or aliases. */
export const findDefinition = (
  definitions: CatalogDefinition[],
  input: string
): CatalogDefinition | undefined => {
  const key = normalizeKey(input);
  const label = input.trim().toLowerCase();

  return definitions.find(
    (definition) =>
      definition.key === key ||
      definition.label.toLowerCase() === label ||
      definition.aliases?.some((alias) => normalizeKey(alias) === key)
  );
};
