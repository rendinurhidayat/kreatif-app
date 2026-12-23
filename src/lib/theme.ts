import { useMemo } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

const light = {
  bg: '#FAF9F5',
  surface: '#F0EFE9',
  field: '#F0EFE9',
  text: '#121915',
  muted: '#606961',
  border: '#DDDED5',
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
  surface: '#191F1C',
  field: '#202523',
  text: '#FAF8F2',
  muted: '#A7B1AA',
  border: '#303A35',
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

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

export function useIsDark() {
  return useColorScheme() === 'dark';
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
export const radius = { sm: 10, md: 16, lg: 22, pill: 999 };

// Warna kategori untuk grafik dan label
export function palette(c: Colors) {
  return [c.indigo, c.accent, c.teal, c.plum, c.warning, c.income, c.muted];
}
