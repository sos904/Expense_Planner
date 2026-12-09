import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconButtonProps = {
  icon: IconName;
  /** Required: icon-only controls have no visible text label. */
  accessibilityLabel: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  size?: 'sm' | 'md';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'secondary',
  size = 'md',
  disabled,
  style,
}: IconButtonProps) {
  const theme = useTheme();
  const box = size === 'sm' ? 34 : 42;
  const primary = variant === 'primary';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={6}
      style={({ pressed }) => [
        styles.button,
        {
          width: box,
          height: box,
          backgroundColor: primary ? theme.primary : theme.backgroundElement,
          opacity: disabled ? 0.3 : pressed ? 0.7 : 1,
          transform: [{ scale: pressed && !disabled ? 0.94 : 1 }],
        },
        style,
      ]}>
      <Icon
        name={icon}
        size={size === 'sm' ? 16 : 20}
        color={primary ? theme.primaryText : theme.text}
        weight="semibold"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
