import { createContext, useContext } from 'react';

export const SANCTUARY_THEMES = [
  { id: 'lavender', label: 'Lavender', swatch: '#5b5bd6', accent: '#c96a7a' },
  { id: 'dawn', label: 'Eucalyptus', swatch: '#1f6f5f', accent: '#d47a55' },
  { id: 'ocean', label: 'Ocean Mist', swatch: '#0f766e', accent: '#0284c7' },
  { id: 'amber', label: 'Warm Honey', swatch: '#b45309', accent: '#2d6a4f' },
  { id: 'sakura', label: 'Cherry Blossom', swatch: '#be4d73', accent: '#7e5bef' },
  { id: 'night', label: 'Moonlight', swatch: '#818cf8', accent: '#34d399' },
];

export const ThemeContext = createContext(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
