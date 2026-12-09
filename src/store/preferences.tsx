import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { Appearance, Platform } from 'react-native';

import { DEFAULT_CURRENCY } from '@/constants/currencies';
import { useColorScheme } from '@/hooks/use-color-scheme';

export type ThemeMode = 'system' | 'light' | 'dark';

type Preferences = {
  themeMode: ThemeMode;
  currency: string;
  /** Most recently chosen currencies, newest first. */
  recentCurrencies: string[];
};

type PreferencesContextValue = Preferences & {
  loaded: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  setCurrency: (code: string) => void;
};

const STORAGE_KEY = 'preferences:v1';
const DEFAULTS: Preferences = { themeMode: 'system', currency: DEFAULT_CURRENCY, recentCurrencies: [] };
const MAX_RECENT_CURRENCIES = 5;

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setPrefs({ ...DEFAULTS, ...JSON.parse(raw) });
      })
      .catch((error) => console.warn('Failed to load preferences', error))
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(prefs)).catch((error) =>
      console.warn('Failed to save preferences', error)
    );
  }, [prefs, loaded]);

  // Apply the override natively so system UI (alerts, keyboard, pickers, tab bar) matches.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    Appearance.setColorScheme(prefs.themeMode === 'system' ? 'unspecified' : prefs.themeMode);
  }, [prefs.themeMode]);

  const value: PreferencesContextValue = {
    ...prefs,
    loaded,
    setThemeMode: (themeMode) => setPrefs((p) => ({ ...p, themeMode })),
    setCurrency: (currency) =>
      setPrefs((p) => ({
        ...p,
        currency,
        recentCurrencies: [currency, ...p.recentCurrencies.filter((c) => c !== currency)].slice(
          0,
          MAX_RECENT_CURRENCIES
        ),
      })),
  };

  return <PreferencesContext value={value}>{children}</PreferencesContext>;
}

export function usePreferences() {
  const ctx = use(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider');
  return ctx;
}

/** The color scheme actually in effect: the user's choice, or the system's. */
export function useResolvedColorScheme(): 'light' | 'dark' {
  const system = useColorScheme();
  const ctx = use(PreferencesContext);
  const mode = ctx?.themeMode ?? 'system';
  if (mode !== 'system') return mode;
  return system === 'dark' ? 'dark' : 'light';
}
