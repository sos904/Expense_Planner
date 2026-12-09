import { StyleSheet, View, type ViewProps } from 'react-native';

import { Radius, Shadows, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useResolvedColorScheme } from '@/store/preferences';

type CardProps = ViewProps & {
  /** Remove inner padding, e.g. for lists of rows that pad themselves. */
  flush?: boolean;
};

/** Raised surface used to group related content. */
export function Card({ flush, style, ...rest }: CardProps) {
  const theme = useTheme();
  const scheme = useResolvedColorScheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface },
        scheme === 'light' && { boxShadow: Shadows.card },
        !flush && styles.padded,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  padded: {
    padding: Spacing.threeHalf,
  },
});
