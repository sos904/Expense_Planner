import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useMoney } from '@/hooks/use-money';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/utils/haptics';

type TrendChartProps = {
  /** Oldest first. */
  months: { month: string; total: number }[];
  selected: string;
  onSelect: (month: string) => void;
};

const CHART_HEIGHT = 112;

function shortMonth(monthKey: string) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'short' });
}

/**
 * Monthly totals as columns. The selected month is drawn in the chart color, the rest recede;
 * tapping a column switches the Insights screen to that month.
 */
export function TrendChart({ months, selected, onSelect }: TrendChartProps) {
  const theme = useTheme();
  const money = useMoney();
  const max = Math.max(...months.map((m) => m.total), 0);
  const withSpending = months.filter((m) => m.total > 0);
  const average = withSpending.length
    ? Math.round(withSpending.reduce((sum, m) => sum + m.total, 0) / withSpending.length)
    : 0;
  const averageOffset = max > 0 ? (average / max) * CHART_HEIGHT : 0;

  return (
    <View style={styles.container}>
      <View style={styles.readout}>
        <ThemedText type="caption" themeColor="textSecondary">
          Average per month
        </ThemedText>
        <ThemedText type="amount">{money.format(average)}</ThemedText>
      </View>

      <View style={styles.plot}>
        {average > 0 ? (
          <View
            style={[styles.averageLine, { bottom: averageOffset, borderColor: theme.textTertiary }]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        ) : null}
        {months.map(({ month, total }) => {
          const isSelected = month === selected;
          const height = max > 0 ? Math.max((total / max) * CHART_HEIGHT, total > 0 ? 4 : 0) : 0;
          return (
            <Pressable
              key={month}
              style={styles.column}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${shortMonth(month)}, ${money.format(total)}`}
              onPress={() => {
                haptics.selection();
                onSelect(month);
              }}>
              <ThemedText
                type="caption"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[styles.value, { color: isSelected ? theme.text : theme.textTertiary }]}>
                {total > 0 ? money.formatCompact(total) : ''}
              </ThemedText>
              <View
                style={[
                  styles.bar,
                  { height, backgroundColor: isSelected ? theme.chart : theme.backgroundSelected },
                ]}
              />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.labels}>
        {months.map(({ month }) => (
          <ThemedText
            key={month}
            type="caption"
            style={[styles.label, { color: month === selected ? theme.text : theme.textSecondary }]}>
            {shortMonth(month)}
          </ThemedText>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.twoHalf,
  },
  readout: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  plot: {
    // Leaves room above the tallest bar for its value label.
    height: CHART_HEIGHT + 20,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  averageLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderStyle: 'dashed',
  },
  column: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.one,
  },
  value: {
    fontVariant: ['tabular-nums'],
  },
  bar: {
    width: '100%',
    borderTopLeftRadius: Radius.sm - 4,
    borderTopRightRadius: Radius.sm - 4,
  },
  labels: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  label: {
    flex: 1,
    textAlign: 'center',
  },
});
