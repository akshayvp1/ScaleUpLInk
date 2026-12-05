import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import { platformAdminService, type AdminSettingsResponse, type PlatformSettings } from "../../../services/admin/adminService";
import { getErrorMessage } from "../../../lib/apiError";
import { emitAppEvent } from "../../../lib/appEvents";

export type SettingsSection = keyof PlatformSettings;

/** Loads platform settings into an editable draft and saves it back. */
export function useSettingsDraft() {
  const [response, setResponse] = useState<AdminSettingsResponse | null>(null);
  const [draft, setDraft] = useState<PlatformSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await platformAdminService.getSettings();
      setResponse(result);
      setDraft(structuredClone(result.data));
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't load settings."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(response?.data), [draft, response]);

  const update = <S extends SettingsSection, K extends keyof PlatformSettings[S]>(section: S, key: K, value: PlatformSettings[S][K]) =>
    setDraft((prev) => (prev ? { ...prev, [section]: { ...prev[section], [key]: value } } : prev));

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const saved = await platformAdminService.updateSettings(draft);
      setResponse((prev) => (prev ? { ...prev, data: saved } : prev));
      setDraft(structuredClone(saved));
      emitAppEvent("settings:changed", undefined);
      toast.success("Settings saved");
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't save settings."));
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    if (response) setDraft(structuredClone(response.data));
  };

  return { response, draft, loading, error, saving, dirty, load, update, save, discard };
}
