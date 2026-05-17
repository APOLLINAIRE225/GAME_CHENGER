import { ReactNode, useEffect } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useAppTheme } from '../../theme/appTheme';

type AuthLayoutProps = {
  children: ReactNode;
};

export function AuthLayout({ children }: AuthLayoutProps) {
  const theme = useAppTheme();
  const fade = useSharedValue(0);
  const lift = useSharedValue(26);

  useEffect(() => {
    fade.value = withTiming(1, { duration: 450, easing: Easing.out(Easing.cubic) });
    lift.value = withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) });
  }, [fade, lift]);

  const introStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ translateY: lift.value }],
  }));

  return (
    <SafeAreaView style={[s.safeArea, !theme.isDark && s.safeAreaLight]}>
      {theme.isDark ? (
        <LinearGradient
          colors={['#081120', '#1A1121', '#28171F']}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.95, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <LinearGradient
          colors={['#FDF0E7', '#FEEAE0', '#FDF0E7']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View style={s.backgroundLayer}>
        <View style={[s.blueOrb, !theme.isDark && s.orangeOrb]} />
        <View style={[s.purpleOrb, !theme.isDark && s.peachOrb]} />
      </View>

      <KeyboardAvoidingView
        style={s.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={s.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={[s.formZone, introStyle]}>{children}</Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#02040A',
  },
  safeAreaLight: {
    backgroundColor: '#FDF0E7',
  },
  backgroundLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  blueOrb: {
    position: 'absolute',
    top: -50,
    left: -50,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(235, 130, 61, 0.03)',
  },
  purpleOrb: {
    position: 'absolute',
    bottom: -100,
    right: -100,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(235, 130, 61, 0.03)',
  },
  orangeOrb: {
    backgroundColor: 'rgba(235, 130, 61, 0.06)',
  },
  peachOrb: {
    backgroundColor: 'rgba(235, 130, 61, 0.04)',
  },
  keyboard: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingTop: 40,
    paddingBottom: 40,
  },
  formZone: {
    gap: 16,
  },
});
