import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { getSettings, updateSettings as apiUpdateSettings } from "./apiClient";

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await getSettings();
      setSettings(data);
      applyTheme(data?.theme);
    } catch (e) {
      console.error("Failed to load settings", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = async (next) => {
    const data = await apiUpdateSettings(next);
    setSettings(data);
    applyTheme(data?.theme);
    return data;
  };

  return (
    <SettingsContext.Provider value={{ settings, setSettings, loading, refresh, save }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);

function applyTheme(theme) {
  if (!theme) return;
  const root = document.documentElement;
  if (theme.primary) {
    root.style.setProperty("--color-primary", theme.primary);
    root.style.setProperty("--color-primary-hover", shadeColor(theme.primary, -10));
  }
  if (theme.secondary) root.style.setProperty("--color-secondary", theme.secondary);
  if (theme.accent) {
    root.style.setProperty("--color-accent", theme.accent);
    root.style.setProperty("--color-accent-hover", shadeColor(theme.accent, -10));
  }
}

function shadeColor(hex, percent) {
  const f = parseInt(hex.slice(1), 16);
  const t = percent < 0 ? 0 : 255;
  const p = Math.abs(percent) / 100;
  const R = f >> 16;
  const G = (f >> 8) & 0x00ff;
  const B = f & 0x0000ff;
  const newR = Math.round((t - R) * p) + R;
  const newG = Math.round((t - G) * p) + G;
  const newB = Math.round((t - B) * p) + B;
  return (
    "#" +
    (0x1000000 + (newR << 16) + (newG << 8) + newB).toString(16).slice(1)
  );
}
