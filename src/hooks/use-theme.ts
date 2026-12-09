import { Colors } from '@/constants/theme';
import { useResolvedColorScheme } from '@/store/preferences';

/** Theme colors for the scheme in effect (respects the user's Light/Dark/System choice). */
export function useTheme() {
  return Colors[useResolvedColorScheme()];
}
