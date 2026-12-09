import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CategoryIcon } from '@/components/category-icon';
import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useMoney } from '@/hooks/use-money';
import { useTheme } from '@/hooks/use-theme';
import { useExpenses } from '@/store/expenses';
import { usePreferences, useResolvedColorScheme, type ThemeMode } from '@/store/preferences';
import { confirmDestructive } from '@/utils/confirm';
import { csvFileName, expensesToCsv } from '@/utils/csv';
import { haptics } from '@/utils/haptics';
import { shareCsv } from '@/utils/share-csv';

const THEME_MODES: { mode: ThemeMode; label: string }[] = [
  { mode: 'system', label: 'System' },
  { mode: 'light', label: 'Light' },
  { mode: 'dark', label: 'Dark' },
];

export function Settings() {
  const router = useRouter();
  const theme = useTheme();
  const scheme = useResolvedColorScheme();
  const money = useMoney();
  const insets = useSafeAreaInsets();
  const { themeMode, setThemeMode, currency } = usePreferences();
  const { budget, setBudget, categories, expenses, getCategory, resetAll } = useExpenses();

  const [budgetText, setBudgetText] = useState(budget ? money.toInput(budget) : '');
  const [budgetSaved, setBudgetSaved] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Keep the field in sync if the budget changes elsewhere (e.g. data reset).
  const [syncedBudget, setSyncedBudget] = useState(budget);
  if (budget !== syncedBudget) {
    setSyncedBudget(budget);
    setBudgetText(budget ? money.toInput(budget) : '');
  }

  const parsedBudget = money.parse(budgetText);
  const canSaveBudget = parsedBudget !== null && parsedBudget !== budget;
  const currencyName = money.currencyName;

  const saveBudget = () => {
    if (!canSaveBudget) return;
    setBudget(parsedBudget);
    haptics.success();
    setBudgetSaved(true);
    setTimeout(() => setBudgetSaved(false), 1500);
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      await shareCsv(csvFileName(), expensesToCsv(expenses, getCategory, currency));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Something went wrong.';
      if (Platform.OS === 'web') window.alert(message);
      else Alert.alert('Export failed', message);
    } finally {
      setExporting(false);
    }
  };

  const eraseAll = () =>
    confirmDestructive(
      'Erase all data?',
      'This deletes every expense, your custom categories and your budget. It cannot be undone.',
      'Erase',
      () => {
        haptics.warning();
        resetAll();
      }
    );

  const countByCategory = new Map<string, number>();
  for (const e of expenses) countByCategory.set(e.category, (countByCategory.get(e.category) ?? 0) + 1);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + Spacing.three, paddingBottom: insets.bottom + BottomTabInset + Spacing.four },
      ]}>
      <ThemedText type="title">Settings</ThemedText>

      <Section title="Preferences">
        <Card flush>
          <View style={styles.row}>
            <RowIcon icon="appearance" />
            <View style={styles.rowBody}>
              <ThemedText type="defaultMedium" style={styles.flex}>
                Appearance
              </ThemedText>
            </View>
          </View>
          <View style={styles.segmentWrap}>
            <SegmentedControl
              values={THEME_MODES.map((m) => m.label)}
              selectedIndex={THEME_MODES.findIndex((m) => m.mode === themeMode)}
              onChange={(event) => {
                haptics.selection();
                setThemeMode(THEME_MODES[event.nativeEvent.selectedSegmentIndex].mode);
              }}
              appearance={scheme}
              tintColor={theme.accent}
              accessibilityLabel="Appearance"
            />
          </View>

          <Pressable
            onPress={() => router.push('/currency')}
            accessibilityRole="button"
            accessibilityLabel={`Currency, ${currencyName}`}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.backgroundElement }]}>
            <RowIcon icon="currency" />
            <View style={[styles.rowBody, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
              <ThemedText type="defaultMedium" style={styles.flex}>
                Currency
              </ThemedText>
              <View style={styles.currencyValue}>
                <ThemedText themeColor="textSecondary" numberOfLines={1}>
                  {currencyName}
                </ThemedText>
                <ThemedText type="caption" themeColor="textTertiary">
                  {money.symbol !== currency ? `${money.symbol} · ` : ''}
                  {currency}
                </ThemedText>
              </View>
              <Icon name="chevronRight" size={13} color={theme.textTertiary} />
            </View>
          </Pressable>
        </Card>
      </Section>

      <Section title="Monthly budget" footer="Track your progress on the Expenses and Insights tabs.">
        <Card style={styles.budgetCard}>
          <View style={styles.budgetRow}>
            <View style={[styles.budgetInputWrap, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="defaultMedium" themeColor="textSecondary">
                {money.symbol}
              </ThemedText>
              <TextInput
                value={budgetText}
                onChangeText={setBudgetText}
                placeholder="No budget"
                placeholderTextColor={theme.textTertiary}
                keyboardType={money.decimals === 0 ? 'number-pad' : 'decimal-pad'}
                returnKeyType="done"
                onSubmitEditing={saveBudget}
                accessibilityLabel="Monthly budget"
                style={[styles.budgetInput, { color: theme.text }]}
              />
            </View>
            <Button
              title={budgetSaved ? 'Saved' : 'Save'}
              onPress={saveBudget}
              disabled={!canSaveBudget}
              style={styles.budgetButton}
            />
          </View>
          {budget ? (
            <View style={styles.budgetCurrent}>
              <ThemedText type="caption" themeColor="textSecondary">
                Current: {money.format(budget)} / month
              </ThemedText>
              <Pressable onPress={() => setBudget(null)} hitSlop={8} accessibilityRole="button">
                <ThemedText type="smallBold" themeColor="danger">
                  Remove
                </ThemedText>
              </Pressable>
            </View>
          ) : null}
        </Card>
      </Section>

      <Section title="Categories" footer="Tap a category to rename it, set a monthly limit, change its look, or delete it.">
        <Card flush>
          {categories.map((c, index) => (
            <Pressable
              key={c.id}
              onPress={() => router.push({ pathname: '/category', params: { id: c.id } })}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.backgroundElement }]}>
              <CategoryIcon icon={c.icon} color={c.color} size="sm" />
              <View
                style={[
                  styles.rowBody,
                  index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
                ]}>
                <View style={styles.flex}>
                  <ThemedText type="defaultMedium">{c.label}</ThemedText>
                  {c.budget ? (
                    <ThemedText type="caption" themeColor="textSecondary">
                      Limit {money.formatWhole(c.budget)} / month
                    </ThemedText>
                  ) : null}
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  {countByCategory.get(c.id) ?? 0}
                </ThemedText>
                <Icon name="chevronRight" size={13} color={theme.textTertiary} />
              </View>
            </Pressable>
          ))}
          <Pressable
            onPress={() => router.push('/category')}
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.backgroundElement }]}>
            <View style={[styles.addIcon, { backgroundColor: theme.accentSoft }]}>
              <Icon name="plus" size={16} color={theme.accent} weight="semibold" />
            </View>
            <View style={[styles.rowBody, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
              <ThemedText type="defaultMedium" themeColor="accent">
                Add category
              </ThemedText>
            </View>
          </Pressable>
        </Card>
      </Section>

      <Section
        title="Data"
        footer={`Exports all ${expenses.length} ${expenses.length === 1 ? 'expense' : 'expenses'} as a CSV for Excel, Numbers or Google Sheets.`}>
        <View style={styles.dataActions}>
          <Button
            title="Export to CSV"
            icon="share"
            variant="secondary"
            loading={exporting}
            onPress={exportCsv}
            disabled={expenses.length === 0}
          />
          <Button title="Erase all data" icon="trash" variant="destructive" onPress={eraseAll} />
        </View>
      </Section>
    </ScrollView>
  );
}

function RowIcon({ icon }: { icon: IconName }) {
  const theme = useTheme();
  return (
    <View style={[styles.addIcon, { backgroundColor: theme.backgroundElement }]}>
      <Icon name={icon} size={16} color={theme.text} />
    </View>
  );
}

function Section({ title, footer, children }: { title: string; footer?: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="overline" themeColor="textSecondary" style={styles.sectionText}>
        {title}
      </ThemedText>
      {children}
      {footer ? (
        <ThemedText type="caption" themeColor="textSecondary" style={styles.sectionText}>
          {footer}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.four,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  flex: {
    flex: 1,
  },
  section: {
    gap: Spacing.two,
  },
  sectionText: {
    paddingHorizontal: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    paddingLeft: Spacing.three,
  },
  rowBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 54,
    paddingRight: Spacing.three,
  },
  currencyValue: {
    alignItems: 'flex-end',
    flexShrink: 1,
  },
  segmentWrap: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
  addIcon: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  budgetCard: {
    gap: Spacing.twoHalf,
  },
  budgetRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  budgetInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
    minHeight: 54,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    paddingHorizontal: Spacing.three,
  },
  budgetInput: {
    flex: 1,
    height: '100%',
    fontSize: 17,
  },
  budgetButton: {
    paddingHorizontal: Spacing.threeHalf,
  },
  budgetCurrent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dataActions: {
    gap: Spacing.two,
  },
});
