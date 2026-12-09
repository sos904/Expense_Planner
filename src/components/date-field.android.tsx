import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import type { DateFieldProps } from '@/components/date-field';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDayLabel, fromDateKey, toDateKey } from '@/utils/format';

export function DateField({ value, onChange }: DateFieldProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Date, ${formatDayLabel(value)}. Change date`}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: theme.backgroundElement, opacity: pressed ? 0.7 : 1 },
        ]}>
        <ThemedText type="defaultMedium">{formatDayLabel(value)}</ThemedText>
        <Icon name="calendar" size={20} color={theme.textSecondary} />
      </Pressable>
      {/* The dialog opens on mount; unmount it once a date is chosen or it is dismissed. */}
      {open ? (
        <DateTimePicker
          value={fromDateKey(value)}
          mode="date"
          presentation="dialog"
          maximumDate={new Date()}
          accentColor={theme.accent}
          onValueChange={(_event, date) => {
            setOpen(false);
            onChange(toDateKey(date));
          }}
          onDismiss={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    minHeight: 52,
  },
});
