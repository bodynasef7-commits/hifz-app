import { useColorScheme } from 'react-native';
import { useSettings } from './settings';

export type Theme = {
  dark: boolean;
  bg: string;
  surface: string;
  surface2: string;
  page: string;
  pageEdge: string;
  ink: string;
  ink2: string;
  muted: string;
  line: string;
  primary: string;
  primaryInk: string;
  primarySoft: string;
  gold: string;
  goldSoft: string;
  wrong: string;
  wrongSoft: string;
  missed: string;
  missedSoft: string;
  harakah: string;
  harakahSoft: string;
  heat: { red: string; orange: string; yellow: string; green: string };
  hero: [string, string];
  shadow: string;
};

export const LIGHT: Theme = {
  dark: false,
  bg: '#F6F2E9',
  surface: '#FFFFFF',
  surface2: '#F0EBDF',
  page: '#FFFCF4',
  pageEdge: '#E9DFC7',
  ink: '#1B2420',
  ink2: '#33403A',
  muted: '#738078',
  line: '#E7DFCE',
  primary: '#127556',
  primaryInk: '#FFFFFF',
  primarySoft: '#DFF0E8',
  gold: '#AF8131',
  goldSoft: '#F4E9D2',
  wrong: '#C8372D',
  wrongSoft: '#FBE1DD',
  missed: '#C9650E',
  missedSoft: '#FCE8D4',
  harakah: '#9A7A07',
  harakahSoft: '#FBF0C4',
  heat: { red: '#F6CFC9', orange: '#F9DDBF', yellow: '#F6EDBE', green: 'transparent' },
  hero: ['#0F6B4E', '#1C8F69'],
  shadow: '#2B2414',
};

export const DARK: Theme = {
  dark: true,
  bg: '#0C1210',
  surface: '#141C19',
  surface2: '#1B2521',
  page: '#111916',
  pageEdge: '#263129',
  ink: '#E8EEEA',
  ink2: '#C9D3CE',
  muted: '#8E9D96',
  line: '#24302B',
  primary: '#3DBE8F',
  primaryInk: '#07140F',
  primarySoft: '#16352A',
  gold: '#D5AA5C',
  goldSoft: '#30281A',
  wrong: '#FF6E62',
  wrongSoft: '#3D1C19',
  missed: '#F2A14E',
  missedSoft: '#3A2914',
  harakah: '#E8C750',
  harakahSoft: '#352F16',
  heat: { red: '#4A231F', orange: '#43301A', yellow: '#3B3619', green: 'transparent' },
  hero: ['#0E4F3B', '#16765A'],
  shadow: '#000000',
};

export function useTheme(): Theme {
  const pref = useSettings((s) => s.theme);
  const system = useColorScheme();
  const dark = pref === 'dark' || (pref === 'system' && system === 'dark');
  return dark ? DARK : LIGHT;
}

export const F = {
  quran: 'AmiriQuran',
  regular: 'Plex',
  medium: 'PlexMedium',
  semibold: 'PlexSemiBold',
  bold: 'PlexBold',
};

export const DISCLAIMER = 'التصحيح الآلي ممكن يغلط، ومايغنيش عن شيخ متقن.';
