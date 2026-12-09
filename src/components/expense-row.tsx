import { Pressable, StyleSheet, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { CategoryIcon } from '@/components/category-icon';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useMoney } from '@/hooks/use-money';
import { useTheme } from '@/hooks/use-theme';
import { useExpenses, type Expense } from '@/store/expenses';
import { haptics } from '@/utils/haptics';

type ExpenseRowProps = {
  expense: Expense;
  onPress: () => void;
  onDelete: () => void;
  /** Draw a hairline above this row (all rows but the first in a group). */
  separator?: boolean;
};

export function ExpenseRow({ expense, onPress, onDelete, separator }: ExpenseRowProps) {
  const theme = useTheme();
  const money = useMoney();
  const { getCategory } = useExpenses();
  const category = getCategory(expense.category);
  const repeats = expense.recurring || !!expense.recurringSourceId;

  return (
    <Swipeable
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      onSwipeableWillOpen={() => haptics.light()}
      renderRightActions={(progress, _translation, methods) => (
        <DeleteAction
          progress={progress}
          onPress={() => {
            methods.close();
            onDelete();
          }}
        />
      )}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityHint="Opens the expense. Swipe left to delete."
        accessibilityLabel={`${expense.note || category.label}, ${category.label}, ${money.format(expense.amount)}${repeats ? ', repeats monthly' : ''}`}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: pressed ? theme.backgroundElement : theme.surface },
        ]}>
        <CategoryIcon icon={category.icon} color={category.color} />
        <View style={[styles.body, separator && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
          <View style={styles.text}>
            <ThemedText type="defaultMedium" numberOfLines={1}>
              {expense.note || category.label}
            </ThemedText>
            <View style={styles.meta}>
              <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                {category.label}
              </ThemedText>
              {repeats ? (
                <View style={styles.repeat}>
                  <Icon name="repeat" size={11} color={theme.textSecondary} />
                  <ThemedText type="caption" themeColor="textSecondary">
                    Monthly
                  </ThemedText>
                </View>
              ) : null}
            </View>
          </View>
          <ThemedText type="amount">{money.format(expense.amount)}</ThemedText>
        </View>
      </Pressable>
    </Swipeable>
  );
}

/** Hidden until a swipe starts, so it can't bleed through the row's rounded corners. */
function DeleteAction({ progress, onPress }: { progress: SharedValue<number>; onPress: () => void }) {
  const theme = useTheme();
  const animatedStyle = useAnimatedStyle(() => ({ opacity: progress.value > 0.01 ? 1 : 0 }));
  return (
    <Animated.View style={[styles.deleteAction, { backgroundColor: theme.danger }, animatedStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete expense"
        onPress={onPress}
        style={({ pressed }) => [styles.deletePressable, { opacity: pressed ? 0.7 : 1 }]}>
        <Icon name="trash" size={20} color="#FFFFFF" />
        <ThemedText type="caption" style={styles.deleteLabel}>
          Delete
        </ThemedText>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    paddingLeft: Spacing.three,
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    paddingVertical: Spacing.twoHalf + 2,
    paddingRight: Spacing.three,
    minHeight: 64,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  repeat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  deleteAction: {
    width: 84,
  },
  deletePressable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  deleteLabel: {
    color: '#FFFFFF',
  },
});
