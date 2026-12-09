import { Host, Switch } from '@expo/ui';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CategoryIcon } from '@/components/category-icon';
import { DateField } from '@/components/date-field';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Fonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useMoney } from '@/hooks/use-money';
import { useTheme } from '@/hooks/use-theme';
import { useExpenses } from '@/store/expenses';
import { confirmDestructive } from '@/utils/confirm';
import { toDateKey } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { recentTemplates, type RecentTemplate } from '@/utils/stats';

export function ExpenseForm({ id }: { id?: string }) {
  const router = useRouter();
  const theme = useTheme();
  const money = useMoney();
  const insets = useSafeAreaInsets();
  const { expenses, categories, addExpense, updateExpense, deleteExpense } = useExpenses();
  const existing = id ? expenses.find((e) => e.id === id) : undefined;

  const [amountText, setAmountText] = useState(existing ? money.toInput(existing.amount) : '');
  const [category, setCategory] = useState<string>(existing?.category ?? categories[0]?.id ?? 'other');
  const [note, setNote] = useState(existing?.note ?? '');
  const [date, setDate] = useState(existing?.date ?? toDateKey(new Date()));
  const [recurring, setRecurring] = useState(existing?.recurring ?? false);

  const amount = money.parse(amountText);
  const templates = existing ? [] : recentTemplates(expenses);
  const categoryIds = new Set(categories.map((c) => c.id));

  const applyTemplate = (t: RecentTemplate) => {
    haptics.selection();
    setAmountText(money.toInput(t.amount));
    setNote(t.note);
    if (categoryIds.has(t.category)) setCategory(t.category);
  };
  const isGeneratedCopy = !!existing?.recurringSourceId;

  const save = () => {
    if (amount === null) return;
    const input = { amount, category, note: note.trim(), date, recurring };
    if (existing) updateExpense(existing.id, input);
    else addExpense(input);
    haptics.success();
    router.back();
  };

  const duplicate = () => {
    if (amount === null) return;
    addExpense({ amount, category, note: note.trim(), date: toDateKey(new Date()) });
    haptics.success();
    router.back();
  };

  const remove = () => {
    if (!existing) return;
    confirmDestructive('Delete expense?', 'This cannot be undone.', 'Delete', () => {
      haptics.warning();
      deleteExpense(existing.id);
      router.back();
    });
  };

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit expense' : 'New expense' }} />
      <ScrollView
        keyboardDismissMode="on-drag"
        style={{ backgroundColor: theme.background }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.four }]}>
        <View style={styles.amountBlock}>
          <View style={styles.amountRow}>
            <ThemedText style={[styles.currency, { color: theme.textSecondary }]}>{money.symbol}</ThemedText>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              placeholder="0"
              placeholderTextColor={theme.textTertiary}
              keyboardType={money.decimals === 0 ? 'number-pad' : 'decimal-pad'}
              autoFocus={!existing}
              accessibilityLabel={`Amount in ${money.currency}`}
              style={[
                styles.amountInput,
                { color: theme.text },
                // Browsers give inputs a fixed default width; size it to the digits so it stays centered.
                Platform.OS === 'web' && { width: Math.max(amountText.length, 1) * 34 + 8 },
              ]}
            />
          </View>
          <Pressable
            onPress={() => router.push('/currency')}
            accessibilityRole="button"
            accessibilityLabel={`Currency ${money.currencyName}. Change currency`}
            hitSlop={8}
            style={({ pressed }) => [
              styles.currencyChip,
              { backgroundColor: theme.backgroundElement, opacity: pressed ? 0.7 : 1 },
            ]}>
            <ThemedText type="caption" themeColor="textSecondary">
              {money.currency} · {money.currencyName}
            </ThemedText>
            <Icon name="chevronRight" size={10} color={theme.textTertiary} />
          </Pressable>
          {amountText && amount === null ? (
            <ThemedText type="caption" themeColor="danger">
              {money.decimals === 0
                ? `${money.currency} amounts are whole numbers`
                : `Enter an amount like 12${money.decimals === 1 ? '.5' : '.50'}`}
            </ThemedText>
          ) : null}
        </View>

        {templates.length > 0 ? (
          <Field label="Recent">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={styles.recentScroll}
              contentContainerStyle={styles.recentList}>
              {templates.map((t) => {
                const c = categories.find((cat) => cat.id === t.category);
                return (
                  <Pressable
                    key={`${t.note}|${t.category}`}
                    onPress={() => applyTemplate(t)}
                    accessibilityRole="button"
                    accessibilityLabel={`Fill in ${t.note}, ${money.format(t.amount)}`}
                    style={({ pressed }) => [
                      styles.recentChip,
                      { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.7 : 1 },
                    ]}>
                    {c ? <View style={[styles.recentDot, { backgroundColor: c.color }]} /> : null}
                    <ThemedText type="smallBold" numberOfLines={1} style={styles.recentNote}>
                      {t.note}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {money.formatWhole(t.amount)}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Field>
        ) : null}

        <Field label="Category">
          <View style={styles.grid}>
            {categories.map((c) => {
              const selected = c.id === category;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => {
                    haptics.selection();
                    setCategory(c.id);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={c.label}
                  style={({ pressed }) => [
                    styles.tile,
                    {
                      backgroundColor: selected ? c.color + '1A' : theme.surface,
                      borderColor: selected ? c.color : 'transparent',
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}>
                  <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                  <ThemedText
                    type="caption"
                    numberOfLines={1}
                    style={{ color: selected ? theme.text : theme.textSecondary }}>
                    {c.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </Field>

        <Field label="Note">
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="What was it for?"
            placeholderTextColor={theme.textTertiary}
            returnKeyType="done"
            onSubmitEditing={save}
            maxLength={80}
            style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
          />
        </Field>

        <Field label="Date">
          <DateField value={date} onChange={setDate} />
        </Field>

        {!isGeneratedCopy ? (
          <Card style={styles.repeatCard}>
            <View style={[styles.repeatIcon, { backgroundColor: theme.accentSoft }]}>
              <Icon name="repeat" size={18} color={theme.accent} />
            </View>
            <View style={styles.flex}>
              <ThemedText type="defaultMedium">Repeat monthly</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                Adds this automatically on day {Number(date.slice(8, 10))} each month
              </ThemedText>
            </View>
            <Host matchContents>
              <Switch
                value={recurring}
                onValueChange={(value) => {
                  haptics.selection();
                  setRecurring(value);
                }}
              />
            </Host>
          </Card>
        ) : (
          <View style={styles.generatedNote}>
            <Icon name="repeat" size={14} color={theme.textSecondary} />
            <ThemedText type="caption" themeColor="textSecondary">
              Added automatically from a monthly expense.
            </ThemedText>
          </View>
        )}

        <View style={styles.actions}>
          <Button
            title={existing ? 'Save changes' : 'Add expense'}
            icon="check"
            onPress={save}
            disabled={amount === null}
          />
          {existing ? (
            <View style={styles.secondaryActions}>
              <Button
                title="Duplicate"
                icon="duplicate"
                variant="secondary"
                onPress={duplicate}
                disabled={amount === null}
                style={styles.flex}
              />
              <Button title="Delete" icon="trash" variant="destructive" onPress={remove} style={styles.flex} />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <ThemedText type="overline" themeColor="textSecondary" style={styles.fieldLabel}>
        {label}
      </ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    gap: Spacing.four,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  flex: {
    flex: 1,
  },
  amountBlock: {
    alignItems: 'center',
    paddingTop: Spacing.four,
    paddingBottom: Spacing.two,
    gap: Spacing.one,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  currency: {
    fontFamily: Fonts.rounded,
    fontSize: 36,
    lineHeight: 64,
    fontWeight: 600,
  },
  amountInput: {
    fontFamily: Fonts.rounded,
    fontSize: 56,
    fontWeight: 700,
    letterSpacing: -1.5,
    minWidth: 60,
    maxWidth: '85%',
    paddingVertical: 0,
    fontVariant: ['tabular-nums'],
  },
  field: {
    gap: Spacing.two,
  },
  currencyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.twoHalf,
    borderRadius: Radius.full,
    marginTop: Spacing.one,
  },
  recentScroll: {
    marginHorizontal: -Spacing.three,
  },
  recentList: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.twoHalf,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  recentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  recentNote: {
    maxWidth: 140,
  },
  fieldLabel: {
    paddingHorizontal: Spacing.one,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  tile: {
    // 4 per row: a base below 25% leaves room for the 3 gaps; flexGrow fills the rest
    width: '22%',
    flexGrow: 1,
    maxWidth: '25%',
    alignItems: 'center',
    gap: Spacing.one + 2,
    paddingVertical: Spacing.twoHalf,
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 2,
  },
  input: {
    height: 52,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  repeatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    paddingVertical: Spacing.three,
  },
  repeatIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  generatedNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.one,
  },
  actions: {
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
});
