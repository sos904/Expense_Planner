/**
 * Web / default date field: a day stepper. The native picker from @expo/ui has no web implementation.
 * iOS and Android use the native pickers in date-field.ios.tsx / date-field.android.tsx.
 */
import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { addDays, formatDayLabel, toDateKey } from '@/utils/format';

export type DateFieldProps = {
  /** YYYY-MM-DD */
  value: string;
  onChange: (value: string) => void;
};

export function DateField({ value, onChange }: DateFieldProps) {
  const theme = useTheme();
  const today = toDateKey(new Date());
  return (
    <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
      <IconButton
        icon="chevronLeft"
        size="sm"
        accessibilityLabel="Previous day"
        onPress={() => onChange(addDays(value, -1))}
        style={{ backgroundColor: theme.surface }}
      />
      <ThemedText type="defaultMedium">{formatDayLabel(value)}</ThemedText>
      <IconButton
        icon="chevronRight"
        size="sm"
        accessibilityLabel="Next day"
        disabled={value >= today}
        onPress={() => onChange(addDays(value, 1))}
        style={{ backgroundColor: theme.surface }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    padding: Spacing.one + 2,
  },
});
