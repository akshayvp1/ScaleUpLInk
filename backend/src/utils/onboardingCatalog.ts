/** Onboarding catalog (professions + interests). Implementation lives in ./onboarding/*. */
export { DEFAULT_PROFESSIONS, DEFAULT_INTERESTS } from "./onboarding/catalogDefinitions";
export {
  seedOnboardingCatalogs,
  resolveProfession,
  resolveInterests,
} from "./onboarding/catalogResolvers";
export { migrateLegacyOnboardingData } from "./onboarding/legacyMigration";
