import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Radius } from '@/constants/theme';

const sizes = {
  sm: { box: 32, icon: 16, radius: Radius.sm },
  md: { box: 42, icon: 20, radius: 13 },
  lg: { box: 64, icon: 30, radius: Radius.lg },
} as const;

type CategoryIconProps = {
  icon: IconName;
  color: string;
  size?: keyof typeof sizes;
};

/** A category's icon on a soft tile of its color. */
export function CategoryIcon({ icon, color, size = 'md' }: CategoryIconProps) {
  const s = sizes[size];
  return (
    <View
      style={[
        styles.tile,
        { width: s.box, height: s.box, borderRadius: s.radius, backgroundColor: color + '24' },
      ]}>
      <Icon name={icon} size={s.icon} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
});
