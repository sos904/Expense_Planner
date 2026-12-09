import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BudgetBar } from '@/components/budget-bar';
import { Card } from '@/components/card';
import { CategoryIcon } from '@/components/category-icon';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useMoney } from '@/hooks/use-money';
import { useTheme } from '@/hooks/use-theme';
import { useExpenses } from '@/store/expenses';
import { daysInMonth, formatDayLabel, formatMonthLabel, shiftMonth, toMonthKey } from '@/utils/format';
import { haptics } from '@/utils/haptics';

import { monthPace, monthlyTotals } from '@/utils/stats';

import { DailyChart } from './daily-chart';
import { TrendChart } from './trend-chart';

export function Insights() {
  const router = useRouter();
  const theme = useTheme();
  const money = useMoney();
  const insets = useSafeAreaInsets();
  const { expenses, categories, getCategory, budget } = useExpenses();

  const now = new Date();
  const currentMonth = toMonthKey(now);
  const [month, setMonth] = useState(currentMonth);
  const isCurrent = month === currentMonth;

  const monthExpenses = expenses.filter((e) => e.date.startsWith(month));
  const total = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const dayCount = daysInMonth(month);
  const elapsedDays = isCurrent ? now.getDate() : dayCount;
  const dailyAverage = elapsedDays > 0 ? Math.round(total / elapsedDays) : 0;

  const previousMonth = shiftMonth(month, -1);
  const previousTotal = expenses
    .filter((e) => e.date.startsWith(previousMonth))
    .reduce((sum, e) => sum + e.amount, 0);

  const days = Array.from({ length: dayCount }, () => 0);
  for (const e of monthExpenses) days[Number(e.date.slice(8, 10)) - 1] += e.amount;

  const breakdown = categories
    .map((category) => ({
      ...category,
      amount: monthExpenses.filter((e) => e.category === category.id).reduce((sum, e) => sum + e.amount, 0),
      count: monthExpenses.filter((e) => e.category === category.id).length,
    }))
    .filter((c) => c.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const pace = monthPace(total, month, now, budget);
  const trend = monthlyTotals(expenses, currentMonth, 6);

  const topExpenses = [...monthExpenses].sort((a, b) => b.amount - a.amount).slice(0, 5);

  const [y, m] = month.split('-').map(Number);
  const dayLabel = (index: number) =>
    new Date(y, m - 1, index + 1).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  const changeMonth = (delta: number) => {
    haptics.selection();
    setMonth(shiftMonth(month, delta));
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + Spacing.three, paddingBottom: insets.bottom + BottomTabInset + Spacing.four },
      ]}>
      <ThemedText type="title">Insights</ThemedText>

      <View style={styles.monthRow}>
        <IconButton icon="chevronLeft" size="sm" accessibilityLabel="Previous month" onPress={() => changeMonth(-1)} />
        <ThemedText type="headline">{formatMonthLabel(month)}</ThemedText>
        <IconButton
          icon="chevronRight"
          size="sm"
          accessibilityLabel="Next month"
          disabled={isCurrent}
          onPress={() => changeMonth(1)}
        />
      </View>

      <Card style={styles.gap}>
        <View style={styles.totalRow}>
          <View style={styles.flex}>
            <ThemedText type="overline" themeColor="textSecondary">
              Total spent
            </ThemedText>
            <ThemedText type="display" numberOfLines={1} adjustsFontSizeToFit>
              {money.format(total)}
            </ThemedText>
          </View>
          <DeltaPill current={total} previous={previousTotal} />
        </View>

        <View style={[styles.statRow, { borderTopColor: theme.border }]}>
          <Stat label="Daily average" value={money.format(dailyAverage)} />
          <Stat label="Transactions" value={String(monthExpenses.length)} />
          {isCurrent ? (
            <Stat label="Forecast" value={money.formatWhole(pace.projected)} />
          ) : (
            <Stat label="Prev. month" value={money.formatWhole(previousTotal)} />
          )}
        </View>
      </Card>

      {budget ? (
        <Card style={styles.gap}>
          <ThemedText type="overline" themeColor="textSecondary">
            Budget
          </ThemedText>
          <BudgetBar spent={total} budget={budget} />
        </Card>
      ) : null}

      <Card style={styles.gap}>
        <ThemedText type="overline" themeColor="textSecondary">
          Daily spending
        </ThemedText>
        <DailyChart
          key={month}
          days={days}
          lastElapsedIndex={isCurrent ? now.getDate() - 1 : -1}
          dayLabel={dayLabel}
        />
      </Card>

      <Card style={styles.gap}>
        <ThemedText type="overline" themeColor="textSecondary">
          Last 6 months
        </ThemedText>
        <TrendChart
          months={trend}
          selected={month}
          onSelect={(m) => {
            if (m !== month) setMonth(m);
          }}
        />
      </Card>

      <Card flush>
        <View style={styles.cardHeader}>
          <ThemedText type="overline" themeColor="textSecondary">
            By category
          </ThemedText>
        </View>

        {breakdown.length === 0 ? (
          <ThemedText themeColor="textSecondary" style={styles.emptyText}>
            No spending recorded this month.
          </ThemedText>
        ) : (
          <>
            {/* Proportion strip: segments separated by a 2px surface gap */}
            <View style={styles.strip}>
              {breakdown.map((c) => (
                <View key={c.id} style={[styles.stripSegment, { flex: c.amount, backgroundColor: c.color }]} />
              ))}
            </View>

            {breakdown.map((c, index) => (
              <Pressable
                key={c.id}
                onPress={() => {
                  haptics.selection();
                  router.navigate({ pathname: '/', params: { category: c.id } });
                }}
                accessibilityRole="button"
                accessibilityHint="Shows these expenses"
                style={({ pressed }) => [styles.categoryRow, pressed && { backgroundColor: theme.backgroundElement }]}>
                <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                <View
                  style={[
                    styles.categoryBody,
                    index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
                  ]}>
                  <View style={[styles.flex, styles.categoryText]}>
                    <ThemedText type="defaultMedium">{c.label}</ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      {c.count} {c.count === 1 ? 'expense' : 'expenses'} · {Math.round((c.amount / total) * 100)}%
                      {c.budget ? ` · limit ${money.formatWhole(c.budget)}` : ''}
                    </ThemedText>
                    {c.budget ? (
                      <BudgetBar spent={c.amount} budget={c.budget} compact label={`${c.label} limit`} />
                    ) : null}
                  </View>
                  <ThemedText type="amount">{money.format(c.amount)}</ThemedText>
                  <Icon name="chevronRight" size={13} color={theme.textTertiary} />
                </View>
              </Pressable>
            ))}
          </>
        )}
      </Card>

      {topExpenses.length > 0 ? (
        <Card flush>
          <View style={styles.cardHeader}>
            <ThemedText type="overline" themeColor="textSecondary">
              Biggest expenses
            </ThemedText>
          </View>
          {topExpenses.map((e, index) => {
            const category = getCategory(e.category);
            return (
              <Pressable
                key={e.id}
                onPress={() => router.push({ pathname: '/expense', params: { id: e.id } })}
                accessibilityRole="button"
                style={({ pressed }) => [styles.categoryRow, pressed && { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="smallBold" themeColor="textTertiary" style={styles.rank}>
                  {index + 1}
                </ThemedText>
                <View
                  style={[
                    styles.categoryBody,
                    index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
                  ]}>
                  <View style={styles.flex}>
                    <ThemedText type="defaultMedium" numberOfLines={1}>
                      {e.note || category.label}
                    </ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      {category.label} · {formatDayLabel(e.date)}
                    </ThemedText>
                  </View>
                  <ThemedText type="amount">{money.format(e.amount)}</ThemedText>
                </View>
              </Pressable>
            );
          })}
        </Card>
      ) : null}
    </ScrollView>
  );
}

function DeltaPill({ current, previous }: { current: number; previous: number }) {
  const theme = useTheme();
  if (previous === 0) return null;
  const pct = Math.round(((current - previous) / previous) * 100);
  const up = pct > 0;
  // Spending more is the "bad" direction; status color always ships with an icon + text.
  const color = up ? theme.danger : theme.accent;
  const bg = up ? theme.dangerSoft : theme.accentSoft;
  return (
    <View
      style={[styles.pill, { backgroundColor: bg }]}
      accessible
      accessibilityLabel={`${Math.abs(pct)} percent ${up ? 'more' : 'less'} than last month`}>
      <Icon name={up ? 'trendUp' : 'trendDown'} size={13} color={color} weight="bold" />
      <ThemedText type="smallBold" style={{ color }}>
        {Math.abs(pct)}%
      </ThemedText>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <ThemedText type="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="amount" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  flex: {
    flex: 1,
  },
  gap: {
    gap: Spacing.twoHalf,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two + 2,
    borderRadius: Radius.full,
    marginTop: Spacing.one,
  },
  statRow: {
    flexDirection: 'row',
    gap: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.twoHalf,
  },
  stat: {
    flex: 1,
    gap: 2,
  },
  cardHeader: {
    paddingHorizontal: Spacing.threeHalf,
    paddingTop: Spacing.threeHalf,
    paddingBottom: Spacing.twoHalf,
  },
  emptyText: {
    paddingHorizontal: Spacing.threeHalf,
    paddingBottom: Spacing.four,
  },
  strip: {
    flexDirection: 'row',
    height: 10,
    gap: 2,
    marginHorizontal: Spacing.threeHalf,
    marginBottom: Spacing.two,
    borderRadius: 5,
    overflow: 'hidden',
  },
  stripSegment: {
    height: '100%',
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    paddingLeft: Spacing.threeHalf,
  },
  categoryBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.twoHalf,
    paddingRight: Spacing.threeHalf,
    minHeight: 60,
  },
  categoryText: {
    gap: 2,
  },
  rank: {
    width: 32,
    textAlign: 'center',
  },
});
