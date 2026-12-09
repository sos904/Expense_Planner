import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, SectionList, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BudgetBar } from '@/components/budget-bar';
import { CategoryIcon } from '@/components/category-icon';
import { ExpenseRow } from '@/components/expense-row';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Radius, Shadows, Spacing } from '@/constants/theme';
import { useMoney } from '@/hooks/use-money';
import { useTheme } from '@/hooks/use-theme';
import { useExpenses, type Expense } from '@/store/expenses';
import { formatDayLabel, startOfWeek, toDateKey, toMonthKey } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { categoryBudgetAlerts, monthPace } from '@/utils/stats';

type Section = { title: string; total: number; data: Expense[] };

function groupByDay(expenses: Expense[]): Section[] {
  const sections: Section[] = [];
  for (const expense of expenses) {
    const last = sections[sections.length - 1];
    if (last && last.title === expense.date) {
      last.data.push(expense);
      last.total += expense.amount;
    } else {
      sections.push({ title: expense.date, total: expense.amount, data: [expense] });
    }
  }
  return sections;
}

const UNDO_TIMEOUT_MS = 4000;
const FAB_HEIGHT = 56;

function greeting(now: Date) {
  const hour = now.getHours();
  if (hour < 5) return 'Good night';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function Expenses() {
  const router = useRouter();
  const theme = useTheme();
  const money = useMoney();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ category?: string }>();
  const { expenses, loaded, categories, getCategory, deleteExpense, restoreExpense, budget } = useExpenses();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [lastDeleted, setLastDeleted] = useState<Expense | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(undoTimer.current), []);

  // Insights links here with ?category=<id> to drill into one category. Apply it during render,
  // then clear the param so tapping the same category again re-applies it.
  const [appliedParam, setAppliedParam] = useState<string | undefined>(undefined);
  if (params.category !== appliedParam) {
    setAppliedParam(params.category);
    if (params.category) setCategoryFilter(params.category);
  }
  useEffect(() => {
    if (params.category) router.setParams({ category: undefined });
  }, [params.category, router]);

  const now = new Date();
  const today = toDateKey(now);
  const month = toMonthKey(now);
  const weekStart = startOfWeek(today);
  let monthTotal = 0;
  let weekTotal = 0;
  let todayTotal = 0;
  for (const e of expenses) {
    if (e.date.startsWith(month)) monthTotal += e.amount;
    if (e.date >= weekStart && e.date <= today) weekTotal += e.amount;
    if (e.date === today) todayTotal += e.amount;
  }
  const pace = monthPace(monthTotal, month, now, budget);
  const dailyAverage = Math.round(monthTotal / now.getDate());
  const alerts = categoryBudgetAlerts(expenses, categories, month);

  const normalizedQuery = query.trim().toLowerCase();
  const isFiltering = normalizedQuery.length > 0 || categoryFilter !== null;
  const visible = expenses.filter((e) => {
    if (categoryFilter && e.category !== categoryFilter) return false;
    if (!normalizedQuery) return true;
    return (
      e.note.toLowerCase().includes(normalizedQuery) ||
      getCategory(e.category).label.toLowerCase().includes(normalizedQuery) ||
      money.format(e.amount).includes(normalizedQuery)
    );
  });
  const visibleTotal = visible.reduce((sum, e) => sum + e.amount, 0);
  const sections = groupByDay(visible);

  const openNew = () => {
    haptics.light();
    router.push('/expense');
  };

  const handleDelete = (expense: Expense) => {
    haptics.warning();
    deleteExpense(expense.id);
    setLastDeleted(expense);
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setLastDeleted(null), UNDO_TIMEOUT_MS);
  };

  const undo = () => {
    if (lastDeleted) restoreExpense(lastDeleted);
    haptics.success();
    clearTimeout(undoTimer.current);
    setLastDeleted(null);
  };

  const clearFilters = () => {
    setQuery('');
    setCategoryFilter(null);
  };

  const monthName = now.toLocaleDateString(undefined, { month: 'long' });
  const bottomChrome = insets.bottom + BottomTabInset + Spacing.three;

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <View style={styles.flex}>
          <ThemedText type="small" themeColor="textSecondary">
            {now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </ThemedText>
          <ThemedText type="title">{greeting(now)}</ThemedText>
        </View>
        <Pressable
          onPress={() => router.push('/currency')}
          accessibilityRole="button"
          accessibilityLabel={`Currency, ${money.currencyName}. Change currency`}
          hitSlop={6}
          style={({ pressed }) => [
            styles.currencyPill,
            { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.7 : 1 },
          ]}>
          <ThemedText type="smallBold">{money.symbol !== money.currency ? money.symbol : ''}</ThemedText>
          <ThemedText type="smallBold" themeColor="textSecondary">
            {money.currency}
          </ThemedText>
          <Icon name="chevronRight" size={11} color={theme.textTertiary} />
        </Pressable>
      </View>

      <View style={[styles.hero, { backgroundColor: theme.hero }]}>
        <View style={styles.heroTop}>
          <ThemedText type="overline" style={{ color: theme.heroTextSecondary }}>
            Spent in {monthName}
          </ThemedText>
          <View style={[styles.heroBadge, { backgroundColor: theme.heroTrack }]}>
            <Icon name="wallet" size={12} color={theme.heroAccent} />
            <ThemedText type="caption" style={{ color: theme.heroText }}>
              {pace.daysLeft} {pace.daysLeft === 1 ? 'day' : 'days'} left
            </ThemedText>
          </View>
        </View>
        <ThemedText type="display" style={{ color: theme.heroText }} numberOfLines={1} adjustsFontSizeToFit>
          {money.format(monthTotal)}
        </ThemedText>

        {budget ? (
          <BudgetBar spent={monthTotal} budget={budget} tone="hero" />
        ) : (
          <Pressable
            onPress={() => router.navigate('/settings')}
            hitSlop={8}
            accessibilityRole="link"
            style={styles.inlineLink}>
            <Icon name="target" size={14} color={theme.heroAccent} />
            <ThemedText type="smallBold" style={{ color: theme.heroAccent }}>
              Set a monthly budget
            </ThemedText>
          </Pressable>
        )}

        {monthTotal > 0 ? (
          <View style={[styles.paceRow, { backgroundColor: theme.heroTrack }]}>
            <Icon
              name={pace.safePerDay !== null ? 'gauge' : 'forecast'}
              size={16}
              color={theme.heroAccent}
            />
            <ThemedText type="small" style={[styles.flex, { color: theme.heroText }]}>
              {pace.safePerDay !== null ? (
                pace.safePerDay > 0 ? (
                  <>
                    You can spend <ThemedText type="smallBold" style={{ color: theme.heroAccent }}>{money.format(pace.safePerDay)}</ThemedText> a day
                    and stay on budget
                  </>
                ) : (
                  'Budget used up for this month'
                )
              ) : (
                <>
                  On pace for <ThemedText type="smallBold" style={{ color: theme.heroAccent }}>{money.formatWhole(pace.projected)}</ThemedText> this
                  month
                </>
              )}
            </ThemedText>
          </View>
        ) : null}

        <View style={[styles.heroStats, { borderTopColor: theme.heroTrack }]}>
          <HeroStat label="Today" value={money.format(todayTotal)} />
          <View style={[styles.heroDivider, { backgroundColor: theme.heroTrack }]} />
          <HeroStat label="This week" value={money.format(weekTotal)} />
          <View style={[styles.heroDivider, { backgroundColor: theme.heroTrack }]} />
          <HeroStat label="Daily avg" value={money.formatWhole(dailyAverage)} />
        </View>
      </View>

      {alerts.length > 0 ? (
        <View style={[styles.alerts, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {alerts.slice(0, 3).map((a, index) => {
            const over = a.spent > a.budget;
            return (
              <Pressable
                key={a.category.id}
                onPress={() => {
                  haptics.selection();
                  setCategoryFilter(a.category.id);
                }}
                accessibilityRole="button"
                accessibilityHint="Shows these expenses"
                style={({ pressed }) => [
                  styles.alertRow,
                  index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
                  pressed && { opacity: 0.7 },
                ]}>
                <CategoryIcon icon={a.category.icon} color={a.category.color} size="sm" />
                <View style={[styles.flex, styles.alertBody]}>
                  <View style={styles.alertText}>
                    <ThemedText type="smallBold" numberOfLines={1} style={styles.flex}>
                      {a.category.label}
                    </ThemedText>
                    <ThemedText type="caption" style={{ color: over ? theme.danger : theme.warning }}>
                      {over
                        ? `${money.formatWhole(a.spent - a.budget)} over`
                        : `${Math.round(a.ratio * 100)}% used`}
                    </ThemedText>
                  </View>
                  <BudgetBar spent={a.spent} budget={a.budget} compact label={a.category.label} />
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {expenses.length > 0 ? (
        <>
          <View style={styles.listHeading}>
            <ThemedText type="headline">Transactions</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {expenses.length} total
            </ThemedText>
          </View>

          <View style={[styles.search, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Icon name="search" size={17} color={theme.textSecondary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search notes, categories, amounts"
              placeholderTextColor={theme.textTertiary}
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel="Search expenses"
              style={[styles.searchInput, { color: theme.text }]}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
                <Icon name="clear" size={17} color={theme.textTertiary} />
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}
            style={styles.filterScroll}>
            <FilterChip label="All" selected={categoryFilter === null} onPress={() => setCategoryFilter(null)} />
            {categories.map((c) => (
              <FilterChip
                key={c.id}
                label={c.label}
                color={c.color}
                selected={categoryFilter === c.id}
                onPress={() => setCategoryFilter(categoryFilter === c.id ? null : c.id)}
              />
            ))}
          </ScrollView>

          {isFiltering ? (
            <View style={styles.resultsRow}>
              <ThemedText type="small" themeColor="textSecondary">
                {visible.length} {visible.length === 1 ? 'result' : 'results'} ·{' '}
                <ThemedText type="smallBold">{money.format(visibleTotal)}</ThemedText>
              </ThemedText>
              <Pressable hitSlop={8} onPress={clearFilters} accessibilityRole="button">
                <ThemedText type="smallBold" themeColor="accent">
                  Clear
                </ThemedText>
              </Pressable>
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <SectionList
        style={styles.flex}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.three, paddingBottom: bottomChrome + FAB_HEIGHT + Spacing.five },
        ]}
        sections={sections}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <ThemedText type="overline" themeColor="textSecondary">
              {formatDayLabel(section.title)}
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary" style={styles.tabular}>
              {money.format(section.total)}
            </ThemedText>
          </View>
        )}
        renderItem={({ item, index, section }) => {
          const first = index === 0;
          const last = index === section.data.length - 1;
          return (
            <View
              style={[
                styles.groupRow,
                first && styles.groupFirst,
                last && styles.groupLast,
                { backgroundColor: theme.surface },
              ]}>
              <ExpenseRow
                expense={item}
                separator={!first}
                onPress={() => router.push({ pathname: '/expense', params: { id: item.id } })}
                onDelete={() => handleDelete(item)}
              />
            </View>
          );
        }}
        ListEmptyComponent={
          !loaded ? undefined : isFiltering ? (
            <View style={styles.empty}>
              <Icon name="search" size={32} color={theme.textTertiary} />
              <ThemedText type="headline">No matches</ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.center}>
                Try a different search or category.
              </ThemedText>
            </View>
          ) : (
            <View style={[styles.empty, styles.emptyCard, { backgroundColor: theme.surface }]}>
              <View style={[styles.emptyIcon, { backgroundColor: theme.accentSoft }]}>
                <Icon name="sparkle" size={28} color={theme.accent} />
              </View>
              <ThemedText type="headline">Start tracking</ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.center}>
                Add your first expense with the button below to see where your money goes.
              </ThemedText>
            </View>
          )
        }
      />

      {lastDeleted ? (
        <View
          style={[
            styles.toast,
            {
              bottom: bottomChrome + FAB_HEIGHT + Spacing.two,
              backgroundColor: theme.overlay,
              boxShadow: Shadows.raised,
            },
          ]}
          accessibilityLiveRegion="polite">
          <Icon name="trash" size={16} color={theme.overlayText} />
          <ThemedText type="defaultMedium" style={[styles.flex, { color: theme.overlayText }]}>
            Expense deleted
          </ThemedText>
          <Pressable onPress={undo} hitSlop={12} accessibilityRole="button">
            <ThemedText type="headline" style={{ color: theme.overlayText }}>
              Undo
            </ThemedText>
          </Pressable>
        </View>
      ) : null}

      <View style={[styles.fabWrap, { bottom: bottomChrome }]}>
        <Pressable
          onPress={openNew}
          accessibilityRole="button"
          accessibilityLabel="Add expense"
          style={({ pressed }) => [
            styles.fab,
            {
              backgroundColor: theme.primary,
              boxShadow: Shadows.fab,
              transform: [{ scale: pressed ? 0.96 : 1 }],
            },
          ]}>
          <Icon name="plus" size={20} color={theme.primaryText} weight="bold" />
          <ThemedText type="headline" style={{ color: theme.primaryText }}>
            Add expense
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.heroStat}>
      <ThemedText type="caption" style={{ color: theme.heroTextSecondary }}>
        {label}
      </ThemedText>
      <ThemedText type="amount" style={{ color: theme.heroText }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </ThemedText>
    </View>
  );
}

function FilterChip({
  label,
  color,
  selected,
  onPress,
}: {
  label: string;
  color?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? theme.text : theme.surface,
          borderColor: selected ? theme.text : theme.border,
          opacity: pressed ? 0.75 : 1,
        },
      ]}>
      {color ? <View style={[styles.dot, { backgroundColor: color }]} /> : null}
      <ThemedText type="smallBold" style={{ color: selected ? theme.background : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  header: {
    gap: Spacing.three,
    marginBottom: Spacing.one,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  currencyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.twoHalf,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  hero: {
    borderRadius: Radius.xl,
    borderCurve: 'continuous',
    padding: Spacing.four,
    gap: Spacing.twoHalf,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.full,
  },
  inlineLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
    alignSelf: 'flex-start',
  },
  paceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.twoHalf,
    paddingHorizontal: Spacing.twoHalf,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.three,
    marginTop: Spacing.one,
  },
  heroStat: {
    flex: 1,
    gap: 2,
  },
  heroDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    marginHorizontal: Spacing.twoHalf,
  },
  alerts: {
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.three,
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    paddingVertical: Spacing.twoHalf,
  },
  alertBody: {
    gap: Spacing.one + 2,
  },
  alertText: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  listHeading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.one,
    marginTop: Spacing.two,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    height: 46,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.twoHalf,
    marginTop: -Spacing.one,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 16,
  },
  filterScroll: {
    marginHorizontal: -Spacing.three,
    marginTop: -Spacing.one,
  },
  filters: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.twoHalf + 2,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  resultsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.one,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.one,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.two,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  groupRow: {
    overflow: 'hidden',
  },
  groupFirst: {
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
  },
  groupLast: {
    borderBottomLeftRadius: Radius.lg,
    borderBottomRightRadius: Radius.lg,
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.five,
    paddingHorizontal: Spacing.four,
  },
  emptyCard: {
    marginTop: Spacing.three,
    paddingBottom: Spacing.five,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  toast: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    maxWidth: MaxContentWidth - Spacing.five,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.threeHalf,
  },
  fabWrap: {
    position: 'absolute',
    pointerEvents: 'box-none',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    height: FAB_HEIGHT,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.full,
  },
});
