import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import platformService, { DEFAULT_PUBLIC_SETTINGS, type PublicSettings } from "../services/platform/platformService";
import { onAppEvent } from "../lib/appEvents";

interface PlatformSettingsValue {
  settings: PublicSettings;
  loaded: boolean;
  refresh: () => Promise<void>;
}

const PlatformSettingsContext = createContext<PlatformSettingsValue>({
  settings: DEFAULT_PUBLIC_SETTINGS,
  loaded: false,
  refresh: async () => undefined,
});

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

/** Loads admin-managed settings once and keeps them fresh; pages read them via usePlatformSettings(). */
export function PlatformSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<PublicSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setSettings(await platformService.getSettings());
    } catch {
      // Keep the last known settings; the app still works with defaults.
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), REFRESH_INTERVAL_MS);
    const stop = onAppEvent("settings:changed", () => void refresh());
    return () => {
      window.clearInterval(timer);
      stop();
    };
  }, [refresh]);

  useEffect(() => {
    document.title = settings.general.siteName;
  }, [settings.general.siteName]);

  const value = useMemo(() => ({ settings, loaded, refresh }), [settings, loaded, refresh]);
  return <PlatformSettingsContext.Provider value={value}>{children}</PlatformSettingsContext.Provider>;
}

export const usePlatformSettings = () => useContext(PlatformSettingsContext);
