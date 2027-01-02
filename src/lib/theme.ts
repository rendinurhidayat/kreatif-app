import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, createElement, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

const light = {
  bg: '#F5F5F0',
  surface: '#FFFFFF',
  field: '#EBEDE7',
  text: '#121915',
  muted: '#606961',
  border: '#DFE3DA',
  primary: '#121915',
  onPrimary: '#FAF9F5',
  accent: '#B63908',
  indigo: '#245847',
  teal: '#106C73',
  plum: '#824322',
  pastelBlue: '#FFE3D3',
  pastelIndigo: '#DBEBDE',
  pastelTeal: '#D7EAE9',
  pastelPlum: '#F3E6CE',
  income: '#14734A',
  incomeSoft: '#DDF5E8',
  expense: '#B82528',
  expenseSoft: '#FDE4E4',
  warning: '#C27803',
  tabBar: '#101614',
  tabInactive: '#B3BDB6',
};

export type Colors = typeof light;

const dark: Colors = {
  bg: '#0A0E0E',
  surface: '#171D1B',
  field: '#202725',
  text: '#FAF8F2',
  muted: '#A7B1AA',
  border: '#2C3530',
  primary: '#FAF8F2',
  onPrimary: '#0A0E0E',
  accent: '#FF5E23',
  indigo: '#94D6AD',
  teal: '#3CCFE0',
  plum: '#FFC28D',
  pastelBlue: '#3F2016',
  pastelIndigo: '#193627',
  pastelTeal: '#0E363B',
  pastelPlum: '#38291F',
  income: '#63E6BE',
  incomeSoft: '#0F2E20',
  expense: '#FF6369',
  expenseSoft: '#3A1517',
  warning: '#F5B544',
  tabBar: '#101614',
  tabInactive: '#B3BDB6',
};

// Academy has its own visual language; Studio's palette is unchanged.
const academyLight: Colors = {
  ...light, bg:'#F8F6F2', surface:'#FFFFFF', field:'#EEEBF3', text:'#211E2A', muted:'#645F70',
  border:'#E3DFE9', primary:'#2B2536', onPrimary:'#FFFFFF', accent:'#6B4EB0', indigo:'#6752A8',
  teal:'#216D71', plum:'#9D532E', pastelBlue:'#F2E8FF', pastelIndigo:'#E8E1FF',
  pastelTeal:'#E1EFEB', pastelPlum:'#FFE6D0', tabBar:'#282632', tabInactive:'#D5CDE3',
};
const academyDark: Colors = {
  ...dark, bg:'#191822', surface:'#252431', field:'#332F40', text:'#FFF9F7', muted:'#C5BDD1',
  border:'#403A50', primary:'#C8BBFA', onPrimary:'#211E2A', accent:'#CCB9FF', indigo:'#C8BBFA',
  teal:'#7ED5CE', plum:'#FFC28F', pastelBlue:'#42375E', pastelIndigo:'#36304B',
  pastelTeal:'#294546', pastelPlum:'#4A352E', tabBar:'#282632', tabInactive:'#D5CDE3',
};
type ThemeMode = 'dark' | 'light' | 'system';
type Product = 'studio' | 'academy';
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
  return product==='academy' ? (isDark ? academyDark : academyLight) : (isDark ? dark : light);
}

type Named<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

// Gaya yang mengikuti mode terang/gelap
export function makeStyles<const T extends Named<T>>(fn: (c: Colors) => T) {
  return () => {
    const c = useColors();
    return useMemo(() => StyleSheet.create(fn(c)), [c]);
  };
}

// Plus Jakarta Sans untuk teks dan angka
export const fonts = {
  text: 'PlusJakartaSans_600SemiBold',
  num: 'PlusJakartaSans_600SemiBold',
  numBold: 'PlusJakartaSans_700Bold',
  numHeavy: 'PlusJakartaSans_800ExtraBold',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 10, md: 13, lg: 17, pill: 999 };

// Warna kategori untuk grafik dan label
export function palette(c: Colors) {
  return [c.indigo, c.accent, c.teal, c.plum, c.warning, c.income, c.muted];
}
