import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useMoney } from '@/hooks/use-money';
import { useTheme } from '@/hooks/use-theme';
import { BUDGET_WARNING_RATIO } from '@/utils/stats';

type BudgetBarProps = {
  spent: number;
  budget: number;
  /** "hero" renders light-on-dark for the summary card. */
  tone?: 'default' | 'hero';
  /** Thin bar without the labels underneath, for list rows. */
  compact?: boolean;
  /** Spoken name of what this budget is for, e.g. "Food". */
  label?: string;
};

export function BudgetBar({ spent, budget, tone = 'default', compact, label = 'Budget' }: BudgetBarProps) {
  const theme = useTheme();
  const money = useMoney();
  const hero = tone === 'hero';

  const ratio = budget > 0 ? spent / budget : 0;
  const over = spent > budget;
  const remaining = budget - spent;
  const fill = over
    ? theme.danger
    : ratio >= BUDGET_WARNING_RATIO
      ? theme.warning
      : hero
        ? theme.heroAccent
        : theme.chart;
  const secondary = hero ? theme.heroTextSecondary : theme.textSecondary;
  const height = compact ? 4 : 8;

  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.min(100, Math.round(ratio * 100)) }}
      accessibilityLabel={`${label}: ${money.format(spent)} of ${money.format(budget)} spent`}>
      <View
        style={[
          styles.track,
          { height, borderRadius: height / 2, backgroundColor: hero ? theme.heroTrack : theme.backgroundSelected },
        ]}>
        <View
          style={[
            styles.fill,
            { borderRadius: height / 2, backgroundColor: fill, width: `${Math.min(ratio, 1) * 100}%` },
          ]}
        />
      </View>
      {compact ? null : (
        <View style={styles.labels}>
          <ThemedText type="caption" style={{ color: over ? theme.danger : secondary }}>
            {over ? `${money.format(-remaining)} over budget` : `${money.format(remaining)} left`}
          </ThemedText>
          <ThemedText type="caption" style={{ color: secondary }}>
            {Math.round(ratio * 100)}% of {money.formatWhole(budget)}
          </ThemedText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  track: {
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
