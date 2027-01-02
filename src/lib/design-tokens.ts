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
// Plus Jakarta Sans untuk teks dan angka
export const fonts = {
  text: 'PlusJakartaSans_600SemiBold',
  num: 'PlusJakartaSans_600SemiBold',
  numBold: 'PlusJakartaSans_700Bold',
  numHeavy: 'PlusJakartaSans_800ExtraBold',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 10, md: 13, lg: 17, pill: 999 };

// Shared layout and interaction dimensions; preserve product-specific composition.
export const layout = { desktopMinWidth: 1000, touchTarget: 44, controlHeight: 48 } as const;

export type Product = 'studio' | 'academy';
export function getPalette(product: Product, isDark: boolean): Colors {
  return product === 'academy' ? (isDark ? academyDark : academyLight) : (isDark ? dark : light);
}

// WCAG relative luminance for the solid six-digit palette colors.
function luminance(hex: string): number {
  const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}
export function contrastRatio(a: string, b: string): number {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// Choose legible ink for saturated action and avatar surfaces in either theme.
export function foregroundOn(background: string): string {
  return contrastRatio(background, '#121915') >= contrastRatio(background, '#FFFFFF') ? '#121915' : '#FFFFFF';
}
