import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, SectionList, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import {
  Currencies,
  PopularCurrencyCodes,
  currencyFlag,
  findCurrency,
  type Currency,
} from '@/constants/currencies';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePreferences } from '@/store/preferences';
import { currencySymbol, formatMoney } from '@/utils/format';
import { haptics } from '@/utils/haptics';

type Section = { key: string; title: string; data: Currency[] };

// Windows browsers render flag emoji as two letters, so flags are native-only.
const showFlags = Platform.OS !== 'web';

export function CurrencyPicker() {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { currency, setCurrency, recentCurrencies } = usePreferences();
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  let sections: Section[];
  if (q) {
    const matches = Currencies.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        currencySymbol(c.code).toLowerCase() === q
    );
    // Exact code matches first, then the rest alphabetically.
    matches.sort((a, b) => Number(b.code.toLowerCase() === q) - Number(a.code.toLowerCase() === q));
    sections = matches.length ? [{ key: 'results', title: `${matches.length} results`, data: matches }] : [];
  } else {
    const recent = recentCurrencies.filter((c) => c !== currency).map(findCurrency);
    const popular = PopularCurrencyCodes.filter((c) => c !== currency && !recentCurrencies.includes(c)).map(
      findCurrency
    );
    sections = [
      { key: 'current', title: 'Selected', data: [findCurrency(currency)] },
      { key: 'recent', title: 'Recently used', data: recent },
      { key: 'popular', title: 'Popular', data: popular },
      { key: 'all', title: `All currencies · ${Currencies.length}`, data: Currencies },
    ].filter((s) => s.data.length > 0);
  }

  const select = (code: string) => {
    haptics.selection();
    setCurrency(code);
    router.back();
  };

  return (
    <SectionList
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.four }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      stickySectionHeadersEnabled={false}
      sections={sections}
      keyExtractor={(item, index) => `${item.code}-${index}`}
      initialNumToRender={30}
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={[styles.search, { backgroundColor: theme.backgroundElement }]}>
            <Icon name="search" size={17} color={theme.textSecondary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search by name, code or symbol"
              placeholderTextColor={theme.textSecondary}
              autoCorrect={false}
              autoCapitalize="none"
              accessibilityLabel="Search currencies"
              style={[styles.searchInput, { color: theme.text }]}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
                <Icon name="clear" size={17} color={theme.textTertiary} />
              </Pressable>
            ) : null}
          </View>
          <ThemedText type="caption" themeColor="textSecondary" style={styles.hint}>
            Changing currency relabels your amounts. It doesn’t convert them.
          </ThemedText>
        </View>
      }
      renderSectionHeader={({ section }) => (
        <ThemedText type="overline" themeColor="textSecondary" style={styles.sectionTitle}>
          {section.title}
        </ThemedText>
      )}
      renderItem={({ item, index, section }) => {
        const selected = item.code === currency;
        const first = index === 0;
        const last = index === section.data.length - 1;
        const flag = showFlags ? currencyFlag(item.code) : null;
        return (
          <Pressable
            onPress={() => select(item.code)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={`${item.name}, ${item.code}`}
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: pressed ? theme.backgroundElement : theme.surface },
              first && styles.first,
              last && styles.last,
            ]}>
            <View style={[styles.symbol, { backgroundColor: selected ? theme.accentSoft : theme.backgroundElement }]}>
              <ThemedText
                type="smallBold"
                style={{ color: selected ? theme.accent : theme.text }}
                numberOfLines={1}
                adjustsFontSizeToFit>
                {currencySymbol(item.code)}
              </ThemedText>
            </View>
            <View
              style={[
                styles.body,
                !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
              ]}>
              <View style={styles.flex}>
                <ThemedText type="defaultMedium" numberOfLines={1}>
                  {flag ? `${flag}  ` : ''}
                  {item.name}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {item.code} · {formatMoney(123456, item.code)}
                </ThemedText>
              </View>
              {selected ? <Icon name="check" size={18} color={theme.accent} weight="semibold" /> : null}
            </View>
          </Pressable>
        );
      }}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Icon name="globe" size={30} color={theme.textTertiary} />
          <ThemedText themeColor="textSecondary" style={styles.center}>
            No currency matches “{query}”.
          </ThemedText>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  flex: {
    flex: 1,
  },
  center: {
    textAlign: 'center',
  },
  header: {
    gap: Spacing.two,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    height: 46,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    paddingHorizontal: Spacing.twoHalf,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 16,
  },
  hint: {
    paddingHorizontal: Spacing.one,
  },
  sectionTitle: {
    paddingHorizontal: Spacing.one,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    paddingLeft: Spacing.three,
  },
  first: {
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
  },
  last: {
    borderBottomLeftRadius: Radius.lg,
    borderBottomRightRadius: Radius.lg,
  },
  symbol: {
    width: 44,
    height: 40,
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.sm,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.twoHalf,
    paddingRight: Spacing.three,
    minHeight: 62,
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.five,
  },
});
