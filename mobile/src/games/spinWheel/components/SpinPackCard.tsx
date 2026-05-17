import { BlurView } from 'expo-blur';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SpinWheelPurchasePack } from '../../../types';

export default function SpinPackCard({
  pack,
  disabled,
  onPress,
}: {
  pack: SpinWheelPurchasePack;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable disabled={disabled} onPress={onPress} style={[s.pressable, disabled && s.disabled]}>
      <BlurView intensity={28} tint="dark" style={s.card}>
        <View style={s.topSlot}>
          {pack.badge ? <Text style={s.badgeText}>{pack.badge}</Text> : null}
        </View>

        <View style={s.content}>
          <Text style={s.label}>{pack.label}</Text>
          <Text style={s.spins}>{pack.spins} spins</Text>
        </View>

        <View style={s.footer}>
          <Text style={s.cost}>{pack.cost.toLocaleString()}</Text>
          <Text style={s.costUnit}>coins</Text>
        </View>
      </BlurView>
    </Pressable>
  );
}

const s = StyleSheet.create({
  pressable: {
    width: '100%',
  },
  disabled: {
    opacity: 0.6,
  },
  card: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    aspectRatio: 0.92,
    backgroundColor: 'rgba(12,16,28,0.74)',
    justifyContent: 'space-between',
  },
  topSlot: {
    minHeight: 14,
    alignItems: 'flex-start',
  },
  badgeText: {
    color: '#F8D16E',
    fontSize: 8,
    fontFamily: 'HankenGrotesk_700Bold',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingVertical: 4,
  },
  label: {
    color: '#F8FAFF',
    fontSize: 13,
    fontFamily: 'Sora_700Bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  spins: {
    color: '#67E8F9',
    fontSize: 11,
    fontFamily: 'HankenGrotesk_700Bold',
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
  },
  cost: {
    color: '#FDE68A',
    fontSize: 20,
    fontFamily: 'Sora_700Bold',
    textAlign: 'center',
  },
  costUnit: {
    color: '#94A3B8',
    fontSize: 10,
    fontFamily: 'HankenGrotesk_500Medium',
    textAlign: 'center',
  },
});
