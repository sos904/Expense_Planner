import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CategoryIcon } from '@/components/category-icon';
import { CategoryIconChoices, Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { CategoryPalette, FALLBACK_CATEGORY_ID } from '@/constants/categories';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useMoney } from '@/hooks/use-money';
import { useTheme } from '@/hooks/use-theme';
import { useExpenses } from '@/store/expenses';
import { confirmDestructive } from '@/utils/confirm';
import { haptics } from '@/utils/haptics';

export function CategoryForm({ id }: { id?: string }) {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { categories, expenses, addCategory, updateCategory, deleteCategory, getCategory } = useExpenses();
  const existing = id ? categories.find((c) => c.id === id) : undefined;

  const [label, setLabel] = useState(existing?.label ?? '');
  const [color, setColor] = useState(existing?.color ?? CategoryPalette[0]);
  const [icon, setIcon] = useState<IconName>(existing?.icon ?? 'other');
  const money = useMoney();
  const [limitText, setLimitText] = useState(existing?.budget ? money.toInput(existing.budget) : '');
  const limit = limitText.trim() ? money.parse(limitText) : null;
  const limitInvalid = limitText.trim().length > 0 && limit === null;

  const trimmed = label.trim();
  const duplicate = categories.some(
    (c) => c.id !== existing?.id && c.label.toLowerCase() === trimmed.toLowerCase()
  );
  const canSave = trimmed.length > 0 && !duplicate && !limitInvalid;
  const canDelete = existing && existing.id !== FALLBACK_CATEGORY_ID;
  const usage = existing ? expenses.filter((e) => e.category === existing.id).length : 0;

  const save = () => {
    if (!canSave) return;
    if (existing) updateCategory(existing.id, { label: trimmed, color, icon, budget: limit });
    else addCategory({ label: trimmed, color, icon, budget: limit });
    haptics.success();
    router.back();
  };

  const remove = () => {
    if (!existing) return;
    const fallbackLabel = getCategory(FALLBACK_CATEGORY_ID).label;
    const message =
      usage > 0
        ? `${usage} ${usage === 1 ? 'expense' : 'expenses'} will be moved to "${fallbackLabel}".`
        : 'This category has no expenses.';
    confirmDestructive(`Delete "${existing.label}"?`, message, 'Delete', () => {
      haptics.warning();
      deleteCategory(existing.id);
      router.back();
    });
  };

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit category' : 'New category' }} />
      <ScrollView
        style={{ backgroundColor: theme.background }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.four }]}>
        <View style={styles.preview}>
          <CategoryIcon icon={icon} color={color} size="lg" />
          <ThemedText type="headline" themeColor={trimmed ? 'text' : 'textTertiary'}>
            {trimmed || 'Category name'}
          </ThemedText>
        </View>

        <Field label="Name">
          <TextInput
            value={label}
            onChangeText={setLabel}
            placeholder="e.g. Coffee, Rent, Pets"
            placeholderTextColor={theme.textTertiary}
            autoFocus={!existing}
            maxLength={24}
            returnKeyType="done"
            onSubmitEditing={save}
            style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
          />
          {duplicate ? (
            <ThemedText type="caption" themeColor="danger" style={styles.indent}>
              A category with this name already exists.
            </ThemedText>
          ) : null}
        </Field>

        <Field label="Monthly limit">
          <View style={[styles.limitWrap, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="defaultMedium" themeColor="textSecondary">
              {money.symbol}
            </ThemedText>
            <TextInput
              value={limitText}
              onChangeText={setLimitText}
              placeholder="No limit"
              placeholderTextColor={theme.textTertiary}
              keyboardType={money.decimals === 0 ? 'number-pad' : 'decimal-pad'}
              accessibilityLabel="Monthly limit for this category"
              style={[styles.limitInput, { color: theme.text }]}
            />
            {limitText ? (
              <Pressable onPress={() => setLimitText('')} hitSlop={10} accessibilityLabel="Remove limit">
                <Icon name="clear" size={17} color={theme.textTertiary} />
              </Pressable>
            ) : null}
          </View>
          <ThemedText
            type="caption"
            themeColor={limitInvalid ? 'danger' : 'textSecondary'}
            style={styles.indent}>
            {limitInvalid
              ? 'Enter a valid amount.'
              : 'Optional. You’ll get a heads-up on the Expenses tab when you near it.'}
          </ThemedText>
        </Field>

        <Field label="Icon">
          <Card style={styles.iconGrid}>
            {CategoryIconChoices.map((choice) => {
              const selected = choice === icon;
              return (
                <Pressable
                  key={choice}
                  onPress={() => {
                    haptics.selection();
                    setIcon(choice);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Icon ${choice}`}
                  style={({ pressed }) => [
                    styles.iconChoice,
                    {
                      backgroundColor: selected ? color + '24' : theme.backgroundElement,
                      borderColor: selected ? color : 'transparent',
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}>
                  <Icon name={choice} size={20} color={selected ? color : theme.textSecondary} />
                </Pressable>
              );
            })}
          </Card>
        </Field>

        <Field label="Color">
          <Card style={styles.swatches}>
            {CategoryPalette.map((swatch) => {
              const selected = swatch === color;
              return (
                <Pressable
                  key={swatch}
                  onPress={() => {
                    haptics.selection();
                    setColor(swatch);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Color ${swatch}`}
                  style={[styles.swatchRing, { borderColor: selected ? swatch : 'transparent' }]}>
                  <View style={[styles.swatch, { backgroundColor: swatch }]}>
                    {selected ? <Icon name="check" size={14} color="#FFFFFF" weight="bold" /> : null}
                  </View>
                </Pressable>
              );
            })}
          </Card>
        </Field>

        <View style={styles.actions}>
          <Button
            title={existing ? 'Save changes' : 'Add category'}
            icon="check"
            onPress={save}
            disabled={!canSave}
          />
          {canDelete ? <Button title="Delete category" icon="trash" variant="destructive" onPress={remove} /> : null}
        </View>
      </ScrollView>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <ThemedText type="overline" themeColor="textSecondary" style={styles.indent}>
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
  preview: {
    alignItems: 'center',
    gap: Spacing.twoHalf,
    paddingTop: Spacing.three,
  },
  field: {
    gap: Spacing.two,
  },
  indent: {
    paddingHorizontal: Spacing.one,
  },
  input: {
    height: 52,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  limitWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 2,
    height: 52,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    paddingHorizontal: Spacing.three,
  },
  limitInput: {
    flex: 1,
    height: '100%',
    fontSize: 16,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    justifyContent: 'center',
  },
  iconChoice: {
    width: 46,
    height: 46,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    justifyContent: 'center',
  },
  swatchRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
});
