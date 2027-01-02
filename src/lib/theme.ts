import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, createElement, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { getPalette, type Colors, type Product } from './design-tokens';
export { fonts, space, radius, layout, foregroundOn } from './design-tokens';
export type { Colors } from './design-tokens';

type ThemeMode = 'dark' | 'light' | 'system';
const themeKey = 'studio8:appearance';
const AppearanceContext = createContext<{ mode: ThemeMode; setMode: (mode: ThemeMode) => void; product: Product }>({ mode: 'dark', setMode: () => {}, product:'studio' });

// UX Pilot establishes a dark-first visual identity; users can override it on this device.
export function AppearanceProvider({ children, product='studio' }: { children: ReactNode; product?: Product }) {
  const storageKey = product==='academy' ? 'studio8:academy:appearance' : themeKey;
  const [storedMode, update] = useState<ThemeMode | null>(null);
  const mode = storedMode ?? (product==='academy' ? 'light' : 'dark');
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey).then(value => {
      if (active && (value === 'dark' || value === 'light' || value === 'system')) update(previous => previous ?? value);
    }).catch(() => {});
    return () => { active = false; };
  }, [storageKey]);
  const value = useMemo(() => ({
    mode, product,
    setMode: (next: ThemeMode) => {
      update(next);
      AsyncStorage.setItem(storageKey, next).catch(() => {});
    },
  }), [mode, product, storageKey]);
  return createElement(AppearanceContext.Provider, { value }, children);
}

export function useAppearance() { return useContext(AppearanceContext); }

export function useIsDark() {
  const { mode } = useAppearance();
  const system = useColorScheme();
  return mode === 'system' ? system !== 'light' : mode === 'dark';
}

export function useColors(): Colors {
  const { product } = useAppearance();
  const isDark = useIsDark();
  return getPalette(product, isDark);
}

type Named<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

// Gaya yang mengikuti mode terang/gelap
export function makeStyles<const T extends Named<T>>(fn: (c: Colors) => T) {
  return () => {
    const c = useColors();
    return useMemo(() => StyleSheet.create(fn(c)), [c]);
  };
}

// Warna kategori untuk grafik dan label
export function palette(c: Colors) {
  return [c.indigo, c.accent, c.teal, c.plum, c.warning, c.income, c.muted];
}
