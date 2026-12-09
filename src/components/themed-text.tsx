import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextVariant = keyof typeof styles;

export type ThemedTextProps = TextProps & {
  type?: TextVariant;
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return <Text style={[{ color: theme[themeColor ?? 'text'] }, styles[type], style]} {...rest} />;
}

const styles = StyleSheet.create({
  /** Large money figures. Rounded, tabular digits. */
  display: {
    fontFamily: Fonts.rounded,
    fontSize: 44,
    lineHeight: 52,
    fontWeight: 700,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  /** Screen titles. */
  title: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: 700,
    letterSpacing: -0.6,
  },
  /** Card and section headings. */
  headline: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: 600,
    letterSpacing: -0.2,
  },
  /** Medium money figures (stats, rows). */
  amount: {
    fontFamily: Fonts.rounded,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: 600,
    fontVariant: ['tabular-nums'],
  },
  default: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: 400,
  },
  defaultMedium: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: 500,
  },
  small: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: 400,
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: 600,
  },
  /** Uppercase section labels. */
  overline: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: 600,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: 500,
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 12,
  },
});
