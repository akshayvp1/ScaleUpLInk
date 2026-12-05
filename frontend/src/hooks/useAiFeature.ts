import { usePlatformSettings } from "../context/PlatformSettingsContext";
import type { AiFeature } from "../services/ai/aiService";

/** True when the admin has AI on, this feature on, and a provider key is configured. */
export function useAiFeature(feature: AiFeature): boolean {
  const { settings } = usePlatformSettings();
  return Boolean(settings.ai.available && settings.ai.enabled && settings.ai[feature]);
}
