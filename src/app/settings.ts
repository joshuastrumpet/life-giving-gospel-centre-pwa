import { useEffect, useState } from 'preact/hooks';

export type ThemeMode = 'light' | 'dark' | 'sepia' | 'system';
export type TextSize = 'small' | 'default' | 'large';
export interface Settings {
  theme: ThemeMode;
  textSize: TextSize;
}

export const TEXT_SCALE: Record<TextSize, number> = { small: 0.875, default: 1, large: 1.15 };
/** Must match --bg in tokens.css; it colours the browser's own bars. */
const BAR_COLOUR = { light: '#FBF9F5', dark: '#101116', sepia: '#F4ECD8' };
const THEMES: readonly string[] = ['light', 'dark', 'sepia', 'system'];
const KEY = 'lggc.settings';

export function parseSettings(raw: string | null): Settings {
  let v: Partial<Settings> | null = null;
  try {
    v = JSON.parse(raw ?? 'null');
  } catch {
    // Damaged value: use the defaults.
  }
  return {
    theme: v?.theme && THEMES.includes(v.theme) ? v.theme : 'system',
    textSize: v?.textSize && Object.hasOwn(TEXT_SCALE, v.textSize) ? v.textSize : 'default',
  };
}

export function resolveTheme(mode: ThemeMode, systemDark: boolean): 'light' | 'dark' | 'sepia' {
  return mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;
}

function load(): Settings {
  try {
    return parseSettings(localStorage.getItem(KEY));
  } catch {
    return parseSettings(null); // Storage blocked, e.g. private browsing.
  }
}

export function useSettings() {
  const [settings, setSettings] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      // Still applies for this visit.
    }
    const system = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const theme = resolveTheme(settings.theme, system.matches);
      const root = document.documentElement;
      root.dataset.theme = theme;
      root.style.setProperty('--text-scale', String(TEXT_SCALE[settings.textSize]));
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOUR[theme]);
    };
    apply();
    system.addEventListener('change', apply);
    return () => system.removeEventListener('change', apply);
  }, [settings]);

  return [settings, setSettings] as const;
}
