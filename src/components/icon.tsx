import { SymbolView, type AndroidSymbol, type SymbolViewProps } from 'expo-symbols';
import { Platform, type StyleProp, type ViewStyle } from 'react-native';

import type { SFSymbol } from 'sf-symbols-typescript';

type SymbolPair = { ios: SFSymbol; android: AndroidSymbol };

/** One name per icon, mapped to SF Symbols (iOS) and Material Symbols (Android + web). */
export const Icons = {
  // UI
  plus: { ios: 'plus', android: 'add' },
  chevronLeft: { ios: 'chevron.left', android: 'chevron_left' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right' },
  search: { ios: 'magnifyingglass', android: 'search' },
  clear: { ios: 'xmark.circle.fill', android: 'cancel' },
  repeat: { ios: 'repeat', android: 'repeat' },
  trash: { ios: 'trash', android: 'delete' },
  check: { ios: 'checkmark', android: 'check' },
  calendar: { ios: 'calendar', android: 'calendar_today' },
  share: { ios: 'square.and.arrow.up', android: 'ios_share' },
  trendUp: { ios: 'arrow.up.right', android: 'trending_up' },
  trendDown: { ios: 'arrow.down.right', android: 'trending_down' },
  currency: { ios: 'banknote', android: 'payments' },
  appearance: { ios: 'circle.lefthalf.filled', android: 'contrast' },
  duplicate: { ios: 'plus.square.on.square', android: 'content_copy' },
  target: { ios: 'target', android: 'track_changes' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning' },
  wallet: { ios: 'creditcard.fill', android: 'account_balance_wallet' },
  forecast: { ios: 'chart.line.uptrend.xyaxis', android: 'show_chart' },
  gauge: { ios: 'gauge.with.needle', android: 'speed' },
  clock: { ios: 'clock', android: 'schedule' },
  star: { ios: 'star.fill', android: 'star' },
  globe: { ios: 'globe', android: 'language' },
  sparkle: { ios: 'sparkles', android: 'auto_awesome' },

  // Categories
  food: { ios: 'fork.knife', android: 'restaurant' },
  coffee: { ios: 'cup.and.saucer.fill', android: 'local_cafe' },
  groceries: { ios: 'cart.fill', android: 'shopping_cart' },
  transport: { ios: 'car.fill', android: 'directions_car' },
  travel: { ios: 'airplane', android: 'flight' },
  shopping: { ios: 'bag.fill', android: 'shopping_bag' },
  bills: { ios: 'doc.text.fill', android: 'receipt' },
  utilities: { ios: 'bolt.fill', android: 'bolt' },
  home: { ios: 'house.fill', android: 'home' },
  phone: { ios: 'iphone', android: 'smartphone' },
  fun: { ios: 'gamecontroller.fill', android: 'sports_esports' },
  movies: { ios: 'film.fill', android: 'movie' },
  health: { ios: 'heart.fill', android: 'favorite' },
  fitness: { ios: 'figure.run', android: 'fitness_center' },
  education: { ios: 'book.fill', android: 'menu_book' },
  pets: { ios: 'pawprint.fill', android: 'pets' },
  gift: { ios: 'gift.fill', android: 'redeem' },
  other: { ios: 'square.grid.2x2.fill', android: 'category' },
} as const satisfies Record<string, SymbolPair>;

export type IconName = keyof typeof Icons;

/** Icons a user can pick for a custom category. */
export const CategoryIconChoices: IconName[] = [
  'food',
  'coffee',
  'groceries',
  'transport',
  'travel',
  'shopping',
  'bills',
  'utilities',
  'home',
  'phone',
  'fun',
  'movies',
  'health',
  'fitness',
  'education',
  'pets',
  'gift',
  'other',
];

type IconProps = {
  name: IconName;
  size?: number;
  color: string;
  weight?: SymbolViewProps['weight'];
  style?: StyleProp<ViewStyle>;
};

export function Icon({ name, size = 20, color, weight, style }: IconProps) {
  const pair = Icons[name];
  return (
    <SymbolView
      name={{ ios: pair.ios, android: pair.android, web: pair.android }}
      size={size}
      tintColor={color}
      weight={Platform.OS === 'ios' ? weight : undefined}
      style={[{ width: size, height: size }, style]}
    />
  );
}
