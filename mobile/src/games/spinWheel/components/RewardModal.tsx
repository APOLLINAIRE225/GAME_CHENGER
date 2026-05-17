import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SpinWheelSpinResult } from '../../../types';

export default function RewardModal({
  visible,
  reward,
  onClose,
}: {
  visible: boolean;
  reward: SpinWheelSpinResult | null;
  onClose: () => void;
}) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(18);
  const scale = useSharedValue(0.94);
  const flareRotate = useSharedValue(0);

  useEffect(() => {
    if (!visible) {
      opacity.value = 0;
      translateY.value = 18;
      scale.value = 0.94;
      flareRotate.value = 0;
      return;
    }
    opacity.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) });
    translateY.value = withTiming(0, { duration: 280, easing: Easing.out(Easing.cubic) });
    scale.value = withTiming(1, { duration: 280, easing: Easing.out(Easing.back(1.4)) });
    flareRotate.value = withTiming(360, { duration: 7000, easing: Easing.linear });
  }, [flareRotate, visible, opacity, scale, translateY]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));
  const flareStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${flareRotate.value}deg` }],
  }));

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={s.overlay}>
        <Animated.View style={[s.cardAnimated, cardStyle]}>
          <BlurView intensity={40} tint="dark" style={s.card}>
            <Animated.View style={[s.flare, s.flareLarge, flareStyle]} />
            <Animated.View style={[s.flare, s.flareSmall, flareStyle]} />
            <Text style={s.kicker}>SPIN WIN</Text>
            <Text style={s.title}>{reward?.reward.label ?? 'Reward'}</Text>
            <Text style={s.subtitle}>
              Nouveau solde: {reward?.balance?.toLocaleString() ?? 0} coins · VIP {reward?.vipLevel ?? 0}
            </Text>

            <LinearGradient colors={['#FFF1B8', '#F2BB30', '#9A4D00']} style={s.rewardOrbShell}>
              <LinearGradient colors={['#251406', '#0B0813']} style={s.rewardOrb}>
                <Text style={s.rewardOrbValue}>{reward?.reward.amount ?? 0}</Text>
                <Text style={s.rewardOrbText}>GAIN</Text>
              </LinearGradient>
            </LinearGradient>

            {reward?.streakBonus ? (
              <View style={s.streakBonus}>
                <Text style={s.streakBonusTitle}>{reward.streakBonus.label}</Text>
                <Text style={s.streakBonusText}>
                  +{reward.streakBonus.bonusCoins} coins · +{reward.streakBonus.bonusSpins} spins
                </Text>
              </View>
            ) : null}

            <TouchableOpacity style={s.button} onPress={onClose}>
              <Text style={s.buttonText}>Continuer</Text>
            </TouchableOpacity>
          </BlurView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(3,8,20,0.76)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  cardAnimated: {
    width: '100%',
  },
  card: {
    width: '100%',
    borderRadius: 30,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 22,
    alignItems: 'center',
    backgroundColor: 'rgba(15,9,5,0.8)',
  },
  flare: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,214,112,0.15)',
  },
  flareLarge: {
    width: 280,
    height: 280,
    backgroundColor: 'rgba(255,183,48,0.05)',
  },
  flareSmall: {
    width: 190,
    height: 190,
    backgroundColor: 'rgba(255,234,171,0.04)',
  },
  kicker: { color: '#FFD772', fontSize: 12, fontFamily: 'HankenGrotesk_700Bold', letterSpacing: 1.7, marginBottom: 8 },
  title: { color: '#FFF6D5', fontSize: 28, fontFamily: 'Sora_800ExtraBold', textAlign: 'center' },
  subtitle: { color: '#CBD5E1', fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: 10, fontFamily: 'HankenGrotesk_500Medium' },
  rewardOrbShell: {
    width: 150,
    height: 150,
    borderRadius: 75,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
    marginBottom: 22,
    shadowColor: '#FFBF47',
    shadowOpacity: 0.7,
    shadowRadius: 24,
  },
  rewardOrb: {
    width: 136,
    height: 136,
    borderRadius: 68,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,236,172,0.18)',
  },
  rewardOrbValue: { color: '#F5C84F', fontSize: 34, fontFamily: 'Sora_800ExtraBold' },
  rewardOrbText: { color: '#FFF6D2', fontSize: 13, fontFamily: 'HankenGrotesk_700Bold', letterSpacing: 1.4, marginTop: 4 },
  streakBonus: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,214,112,0.22)',
    backgroundColor: 'rgba(255,214,112,0.08)',
    padding: 14,
    marginBottom: 18,
  },
  streakBonusTitle: {
    color: '#FFD772',
    fontSize: 13,
    fontFamily: 'HankenGrotesk_700Bold',
    marginBottom: 6,
    textAlign: 'center',
  },
  streakBonusText: {
    color: '#E2E8F0',
    fontSize: 13,
    fontFamily: 'HankenGrotesk_500Medium',
    textAlign: 'center',
  },
  button: {
    minHeight: 54,
    minWidth: 180,
    borderRadius: 18,
    backgroundColor: '#F0B52D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: '#211103', fontSize: 15, fontFamily: 'Sora_700Bold' },
});
