import { useEffect, useState } from 'react';
import { ThemeContext, SANCTUARY_THEMES } from './useTheme';

const THEME_KEY = 'silent_support_theme';
const VALID_IDS = new Set(SANCTUARY_THEMES.map((t) => t.id));

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return VALID_IDS.has(saved) ? saved : 'lavender';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const cycleTheme = () => {
    setTheme((prev) => {
      const idx = SANCTUARY_THEMES.findIndex((t) => t.id === prev);
      const next = SANCTUARY_THEMES[(idx + 1) % SANCTUARY_THEMES.length];
      return next.id;
    });
  };

  const activeTheme = SANCTUARY_THEMES.find((t) => t.id === theme) || SANCTUARY_THEMES[0];

  return (
    <ThemeContext.Provider value={{ theme, activeTheme, themes: SANCTUARY_THEMES, setTheme, cycleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
