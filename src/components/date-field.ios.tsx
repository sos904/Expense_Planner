import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { StyleSheet, View } from 'react-native';

import type { DateFieldProps } from '@/components/date-field';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useResolvedColorScheme } from '@/store/preferences';
import { formatDayLabel, fromDateKey, toDateKey } from '@/utils/format';

export function DateField({ value, onChange }: DateFieldProps) {
  const theme = useTheme();
  const scheme = useResolvedColorScheme();
  return (
    <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="defaultMedium">{formatDayLabel(value)}</ThemedText>
      <DateTimePicker
        value={fromDateKey(value)}
        mode="date"
        display="compact"
        maximumDate={new Date()}
        accentColor={theme.accent}
        themeVariant={scheme}
        onValueChange={(_event, date) => onChange(toDateKey(date))}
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
    paddingLeft: Spacing.three,
    paddingRight: Spacing.two,
    minHeight: 52,
  },
});
