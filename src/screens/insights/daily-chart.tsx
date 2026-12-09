import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useMoney } from '@/hooks/use-money';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/utils/haptics';

type DailyChartProps = {
  /** Cents spent per day; index 0 is day 1. */
  days: number[];
  /** Days after this index haven't happened yet (current month). -1 = none. */
  lastElapsedIndex: number;
  /** Formats a day index as a label, e.g. "Dec 3". */
  dayLabel: (index: number) => string;
};

const CHART_HEIGHT = 128;
const TICK_WIDTH = 24;

/**
 * Single-series bar chart of spending per day. One hue, no legend, recessive baseline.
 * Tapping a bar inspects it (the touch equivalent of a hover tooltip); otherwise the readout shows the peak day.
 */
export function DailyChart({ days, lastElapsedIndex, dayLabel }: DailyChartProps) {
  const theme = useTheme();
  const money = useMoney();
  const [selected, setSelected] = useState<number | null>(null);

  const max = Math.max(...days, 0);
  const peakIndex = max > 0 ? days.indexOf(max) : -1;
  const readoutIndex = selected ?? peakIndex;
  const tickIndexes = [0, 7, 14, 21, days.length - 1];

  return (
    <View style={styles.container}>
      <View style={styles.readout}>
        <ThemedText type="caption" themeColor="textSecondary">
          {readoutIndex < 0 ? 'No spending yet' : selected === null ? `Highest · ${dayLabel(readoutIndex)}` : dayLabel(readoutIndex)}
        </ThemedText>
        <ThemedText type="amount">{readoutIndex < 0 ? '—' : money.format(days[readoutIndex])}</ThemedText>
      </View>

      <View
        style={[styles.plot, { borderBottomColor: theme.border }]}
        accessibilityLabel={`Daily spending chart. Highest day ${peakIndex >= 0 ? `${dayLabel(peakIndex)}, ${money.format(max)}` : 'none'}.`}>
        {days.map((value, index) => {
          const future = lastElapsedIndex >= 0 && index > lastElapsedIndex;
          const height = max > 0 ? Math.max((value / max) * CHART_HEIGHT, value > 0 ? 3 : 0) : 0;
          const dimmed = selected !== null && selected !== index;
          return (
            <Pressable
              key={index}
              style={styles.column}
              disabled={future}
              accessibilityRole="button"
              accessibilityLabel={`${dayLabel(index)}, ${money.format(value)}`}
              onPress={() => {
                haptics.selection();
                setSelected(selected === index ? null : index);
              }}>
              {future ? (
                <View style={[styles.futureStub, { backgroundColor: theme.backgroundSelected }]} />
              ) : (
                <View
                  style={[
                    styles.bar,
                    { height, backgroundColor: theme.chart, opacity: dimmed ? 0.35 : 1 },
                  ]}
                />
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.ticks}>
        {tickIndexes.map((i) => (
          <ThemedText
            key={i}
            type="caption"
            themeColor="textTertiary"
            style={[styles.tick, { left: `${((i + 0.5) / days.length) * 100}%` }]}>
            {i + 1}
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
    height: CHART_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    // 2px surface gap between adjacent bars
    gap: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  column: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
  },
  bar: {
    width: '100%',
    // 4px rounded data-end, square at the baseline
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  futureStub: {
    width: '100%',
    height: 3,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  ticks: {
    height: 16,
  },
  tick: {
    position: 'absolute',
    width: TICK_WIDTH,
    marginLeft: -TICK_WIDTH / 2,
    textAlign: 'center',
  },
});
