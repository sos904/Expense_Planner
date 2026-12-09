/**
 * Design tokens. Every color, radius and text style used by the app lives here.
 * Colors come in light/dark pairs; read them through `useTheme()`.
 */

import '@/global.css';

import { Platform } from 'react-native';

/**
 * Palette: warm paper + ink, with a lime brand accent.
 * Lime is too light for text on white, so light mode uses a deep olive for accent text/icons
 * and keeps pure lime for the ink hero card and primary buttons in dark mode.
 */
export const Colors = {
  light: {
    /** Screen background: warm off-white so white cards lift off it. */
    background: '#F4F3EE',
    /** Cards and grouped sections. */
    surface: '#FFFFFF',
    /** Inputs, chips, inactive controls. */
    backgroundElement: '#ECEBE4',
    backgroundSelected: '#E0DFD6',
    text: '#14151A',
    textSecondary: '#686A70',
    textTertiary: '#A2A39F',
    border: '#E5E4DC',
    /** Accent for text, icons and selection on light surfaces. */
    accent: '#4A7A0C',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(132, 196, 32, 0.18)',
    /** Primary buttons: ink with lime label. */
    primary: '#14151A',
    primaryText: '#D4F56A',
    /** Bars and marks in charts. */
    chart: '#7DB52A',
    danger: '#D93636',
    dangerSoft: 'rgba(217, 54, 54, 0.10)',
    warning: '#B97C06',
    warningSoft: 'rgba(214, 150, 20, 0.14)',
    /** The ink summary card on the Expenses tab. */
    hero: '#16181D',
    heroText: '#FFFFFF',
    heroTextSecondary: 'rgba(255, 255, 255, 0.6)',
    heroTrack: 'rgba(255, 255, 255, 0.12)',
    heroAccent: '#D4F56A',
    overlay: '#16181D',
    overlayText: '#FFFFFF',
  },
  dark: {
    background: '#0B0C0E',
    surface: '#16171B',
    backgroundElement: '#202126',
    backgroundSelected: '#2B2C32',
    text: '#F3F3EF',
    textSecondary: '#9B9CA2',
    textTertiary: '#5E6067',
    border: '#25262B',
    accent: '#C8EE5A',
    accentText: '#141A04',
    accentSoft: 'rgba(200, 238, 90, 0.14)',
    primary: '#D4F56A',
    primaryText: '#141A04',
    chart: '#B6DE4A',
    danger: '#FF6B6B',
    dangerSoft: 'rgba(255, 107, 107, 0.14)',
    warning: '#F2B33D',
    warningSoft: 'rgba(242, 179, 61, 0.14)',
    hero: '#1C1E23',
    heroText: '#FFFFFF',
    heroTextSecondary: 'rgba(255, 255, 255, 0.58)',
    heroTrack: 'rgba(255, 255, 255, 0.1)',
    heroAccent: '#D4F56A',
    overlay: '#F3F3EF',
    overlayText: '#14151A',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export type ThemeColors = { [K in ThemeColor]: string };

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  /** 12 recurs for compact row padding. */
  twoHalf: 12,
  three: 16,
  /** 20 is the card inset. */
  threeHalf: 20,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  full: 9999,
} as const;

/** Box shadows (only used in light mode; dark mode relies on surface contrast). */
export const Shadows = {
  card: '0 1px 2px rgba(20, 21, 26, 0.04), 0 6px 18px rgba(20, 21, 26, 0.05)',
  raised: '0 8px 24px rgba(20, 21, 26, 0.18)',
  /** The floating Add button; used in both schemes. */
  fab: '0 10px 28px rgba(0, 0, 0, 0.28)',
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 720;
