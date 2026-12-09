import type { IconName } from '@/components/icon';

export type Category = {
  id: string;
  label: string;
  color: string;
  icon: IconName;
  /** Optional monthly spending limit for this category, in cents. */
  budget?: number | null;
};

/** "Other" is the fallback for expenses whose category was deleted; it can't be removed. */
export const FALLBACK_CATEGORY_ID = 'other';

export const DefaultCategories: Category[] = [
  { id: 'food', label: 'Food', color: '#E5732E', icon: 'food' },
  { id: 'transport', label: 'Transport', color: '#3E8BDB', icon: 'transport' },
  { id: 'shopping', label: 'Shopping', color: '#D2559F', icon: 'shopping' },
  { id: 'bills', label: 'Bills', color: '#7D68E0', icon: 'bills' },
  { id: 'fun', label: 'Fun', color: '#C99213', icon: 'fun' },
  { id: 'health', label: 'Health', color: '#22A876', icon: 'health' },
  { id: FALLBACK_CATEGORY_ID, label: 'Other', color: '#8A8F9C', icon: 'other' },
];

/** Colors offered when creating a custom category. Chosen to read on both light and dark. */
export const CategoryPalette = [
  '#E5732E',
  '#E5484D',
  '#D2559F',
  '#7D68E0',
  '#3E8BDB',
  '#12A5B8',
  '#22A876',
  '#7FA83A',
  '#C99213',
  '#A0705A',
  '#8A8F9C',
];

/** Fills in fields missing from categories saved by older versions of the app. */
export function normalizeCategory(raw: Partial<Category> & { id: string; label: string; color: string }): Category {
  const fallbackIcon = DefaultCategories.find((c) => c.id === raw.id)?.icon ?? 'other';
  return { ...raw, icon: raw.icon ?? fallbackIcon };
}
