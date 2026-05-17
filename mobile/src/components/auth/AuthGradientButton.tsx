import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

type AuthGradientButtonProps = {
  title: string;
  colors: readonly [string, string, ...string[]];
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function AuthGradientButton({
  title,
  colors,
  onPress,
  disabled,
  loading,
  icon,
}: AuthGradientButtonProps) {
  const scale = useSharedValue(1);

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      disabled={disabled || loading}
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.98, { damping: 12, stiffness: 220 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 12, stiffness: 220 });
      }}
      style={[scaleStyle, disabled && s.disabled]}
    >
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={s.button}
      >
        {loading ? (
          <ActivityIndicator color="#F8FAFF" />
        ) : (
          <>
            {icon}
            <Text style={s.title}>{title}</Text>
          </>
        )}
      </LinearGradient>
    </AnimatedPressable>
  );
}

const s = StyleSheet.create({
  button: {
    minHeight: 58,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    shadowColor: '#eb823d',
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  title: {
    color: '#F8FAFF',
    fontSize: 16,
    fontWeight: '900',
  },
  disabled: {
    opacity: 0.5,
  },
});
