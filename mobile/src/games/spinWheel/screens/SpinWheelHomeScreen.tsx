import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import LuckyWheel from '../components/LuckyWheel';
import RewardModal from '../components/RewardModal';
import SpinPackCard from '../components/SpinPackCard';
import { useSpinWheel } from '../hooks/useSpinWheel';
import { useSpinWheelAudio } from '../hooks/useSpinWheelAudio';
import { useWalletStore } from '../../../store/walletStore';

let ConfettiComponent: any;
try {
  ConfettiComponent = require('react-native-confetti').default;
} catch {
  ConfettiComponent = null;
}

export default function SpinWheelHomeScreen({ navigation }: any) {
  const { status, loading, spinning, lastReward, cooldownLabel, triggerSpin, unlockSpins, clearLastReward, refresh } = useSpinWheel();
  const fetchBalance = useWalletStore((s) => s.fetchBalance);
  const { playSpinStart, playRewardWin, playJackpot } = useSpinWheelAudio();
  const [targetIndex, setTargetIndex] = useState<number | null>(null);
  const [wheelAnimating, setWheelAnimating] = useState(false);
  const confettiRef = useRef<any>(null);
  const pulse = useSharedValue(1);

  const segments = status?.wheel ?? [];
  const canSpin = !!status && !spinning && !wheelAnimating && (status.spinsAvailable > 0 || status.freeSpinReady);

  useEffect(() => {
    if (!canSpin) {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.02, { duration: 900, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.985, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [canSpin, pulse]);

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value * 1.03 }],
    opacity: canSpin ? 0.92 : 0.45,
  }));
  const chipsStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - pulse.value) * 80 }],
  }));

  const handleSpin = useCallback(async () => {
    if (!canSpin) return;
    try {
      const result = await triggerSpin();
      playSpinStart();
      setTargetIndex(result.segmentIndex);
      setWheelAnimating(true);
    } catch (error) {
      Alert.alert('Spin impossible', error instanceof Error ? error.message : 'Impossible de lancer la roue.');
    }
  }, [canSpin, playSpinStart, triggerSpin]);

  const handleSpinEnd = useCallback(async () => {
    setWheelAnimating(false);
    if (lastReward?.reward.type === 'jackpot') {
      playJackpot();
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      confettiRef.current?.startConfetti?.();
    } else {
      playRewardWin();
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (lastReward?.streakBonus) {
        confettiRef.current?.startConfetti?.();
      }
    }
    await fetchBalance().catch(() => {});
    await refresh().catch(() => {});
  }, [fetchBalance, lastReward, playJackpot, playRewardWin, refresh]);

  const handlePurchasePack = useCallback(async (packKey: string) => {
    try {
      const result = await unlockSpins(packKey);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      playRewardWin();
      await fetchBalance().catch(() => {});
      Alert.alert(
        'Spins ajoutes',
        `${result.purchasedPack.spins} chances ajoutees pour ${result.purchasedPack.cost.toLocaleString()} coins.`,
      );
    } catch (error) {
      Alert.alert('Achat impossible', error instanceof Error ? error.message : 'Impossible d’acheter ce pack.');
    }
  }, [fetchBalance, playRewardWin, unlockSpins]);

  return (
    <SafeAreaView style={s.screen}>
      <LinearGradient colors={['#050816', '#08111E', '#150A27']} style={StyleSheet.absoluteFill} />
      {ConfettiComponent ? <ConfettiComponent ref={confettiRef} /> : null}

      <ScrollView contentContainerStyle={s.content}>
        <View style={s.topRow}>
          <TouchableOpacity style={s.topPill} onPress={() => navigation.goBack()}>
            <Text style={s.back}>Retour</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.topPill} onPress={() => navigation.navigate('SpinWheelHistory')}>
            <Text style={s.link}>Historique</Text>
          </TouchableOpacity>
        </View>

        <View style={s.heroBlock}>
          <Text style={s.kicker}>V5 SPIN & WIN</Text>
          <Text style={s.title}>Lucky Wheel</Text>
          <Text style={s.subtitle}>Module arcade natif avec spin quotidien, multiplicateurs, cashback et arrêt tactile au centre de la roue.</Text>
        </View>

        <View style={s.statsRow}>
          <View style={[s.heroBadge, s.heroBadgeWarm]}>
            <Text style={s.heroBadgeLabel}>Jackpot pool</Text>
            <Text style={s.heroBadgeValue}>4 000</Text>
          </View>
          <View style={[s.heroBadge, s.heroBadgeCool]}>
            <Text style={s.heroBadgeLabel}>Free spin</Text>
            <Text style={s.heroBadgeValue}>{status?.freeSpinReady ? 'Ready' : cooldownLabel}</Text>
          </View>
          <View style={[s.heroBadge, s.heroBadgeGlass]}>
            <Text style={s.heroBadgeLabel}>VIP</Text>
            <Text style={s.heroBadgeValue}>Lv {status?.vipLevel ?? 0}</Text>
          </View>
        </View>

        <View style={s.wheelCard}>
          <View style={s.wheelHeader}>
            <View>
              <Text style={s.wheelLabel}>Interactive spin core</Text>
              <Text style={s.wheelValue}>{canSpin ? 'Touchez le centre' : 'Spin indisponible'}</Text>
            </View>
            <View style={s.livePill}>
              <View style={[s.liveDot, canSpin ? s.liveDotOn : s.liveDotOff]} />
              <Text style={s.livePillText}>{canSpin ? 'READY' : 'LOCKED'}</Text>
            </View>
          </View>

          <View style={s.wheelArea}>
            <Animated.View style={[s.wheelHalo, haloStyle]} />
            <Animated.View style={[s.floatChip, s.floatChipLeft, chipsStyle]}>
              <Text style={s.floatChipLabel}>Cashback</Text>
              <Text style={s.floatChipValue}>5%</Text>
            </Animated.View>
            <Animated.View style={[s.floatChip, s.floatChipRight, chipsStyle]}>
              <Text style={s.floatChipLabel}>Bonus</Text>
              <Text style={s.floatChipValue}>x2</Text>
            </Animated.View>
            <Animated.View style={[s.floatChip, s.floatChipBottom, chipsStyle]}>
              <Text style={s.floatChipLabel}>Daily</Text>
              <Text style={s.floatChipValue}>{status?.spinsAvailable ?? 0}</Text>
            </Animated.View>
            <LuckyWheel
              segments={segments}
              spinning={wheelAnimating}
              targetIndex={targetIndex}
              highlightedIndex={lastReward?.segmentIndex ?? null}
              canSpin={canSpin}
              onPressCenter={handleSpin}
              onSpinEnd={handleSpinEnd}
            />
          </View>

          <View style={s.metricsRow}>
            <BlurView intensity={22} tint="dark" style={s.metricCard}>
              <Text style={s.metricLabel}>Balance</Text>
              <Text style={s.metricValue}>{status?.balance?.toLocaleString() ?? '--'}</Text>
            </BlurView>
            <BlurView intensity={22} tint="dark" style={s.metricCard}>
              <Text style={s.metricLabel}>XP</Text>
              <Text style={s.metricValue}>{status?.xp ?? '--'}</Text>
            </BlurView>
          </View>
        </View>

        <BlurView intensity={26} tint="dark" style={s.statusCard}>
          <View style={s.statusRow}>
            <Text style={s.statusLabel}>Spins dispo</Text>
            <Text style={s.statusValue}>{status?.spinsAvailable ?? 0}</Text>
          </View>
          <View style={s.statusRow}>
            <Text style={s.statusLabel}>Daily spin</Text>
            <Text style={s.statusValue}>{status?.freeSpinReady ? 'Disponible' : cooldownLabel}</Text>
          </View>
          <View style={s.statusRow}>
            <Text style={s.statusLabel}>Streak</Text>
            <Text style={s.statusValue}>{status?.streakCount ?? 0} jours</Text>
          </View>
          {status?.nextStreakReward ? (
            <View style={s.streakBanner}>
              <Text style={s.streakBannerTitle}>Prochain streak reward · Jour {status.nextStreakReward.day}</Text>
              <Text style={s.streakBannerText}>
                +{status.nextStreakReward.bonusCoins} coins · +{status.nextStreakReward.bonusSpins} spins
              </Text>
            </View>
          ) : null}
        </BlurView>

        <View style={s.unlockCard}>
          <View style={s.unlockHeader}>
            <View style={s.unlockCopyWrap}>
              <Text style={s.sectionEyebrow}>Spin Shop</Text>
              <Text style={s.sectionTitle}>Unlock Daily Limit</Text>
              <Text style={s.sectionCopy}>Ajoute des chances sans casser le flow. Choisis un pack selon ton solde et ton rythme de jeu.</Text>
            </View>

            <View style={s.unlockBalancePill}>
              <Text style={s.unlockBalanceLabel}>Wallet</Text>
              <Text style={s.unlockBalanceValue}>{status?.balance?.toLocaleString() ?? '--'}</Text>
            </View>
          </View>

          <View style={s.unlockHintRow}>
            <View style={s.unlockHint}>
              <Text style={s.unlockHintKey}>1 spin</Text>
              <Text style={s.unlockHintValue}>500 coins</Text>
            </View>
            <View style={s.unlockHint}>
              <Text style={s.unlockHintKey}>2 spins</Text>
              <Text style={s.unlockHintValue}>1 000 coins</Text>
            </View>
            <View style={s.unlockHint}>
              <Text style={s.unlockHintKey}>Pro</Text>
              <Text style={s.unlockHintValue}>13 spins</Text>
            </View>
          </View>

          <View style={s.packGrid}>
            {(status?.spinPacks ?? []).map((pack) => (
              <View key={pack.key} style={s.packCell}>
                <SpinPackCard
                  pack={pack}
                  disabled={loading || spinning || wheelAnimating || (status?.balance ?? 0) < pack.cost}
                  onPress={() => handlePurchasePack(pack.key)}
                />
              </View>
            ))}
          </View>
        </View>

        <TouchableOpacity style={s.leaderboardButton} onPress={() => navigation.navigate('SpinWheelLeaderboard')}>
          <Text style={s.leaderboardButtonText}>Leaderboard</Text>
        </TouchableOpacity>
      </ScrollView>

      <RewardModal
        visible={!!lastReward && !wheelAnimating}
        reward={lastReward}
        onClose={() => {
          clearLastReward();
          setTargetIndex(null);
        }}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#050816' },
  content: { padding: 18, paddingBottom: 40 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  topPill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  back: { color: '#CBD5E1', fontSize: 14, fontFamily: 'HankenGrotesk_700Bold' },
  link: { color: '#67E8F9', fontSize: 14, fontFamily: 'HankenGrotesk_700Bold' },
  heroBlock: { marginBottom: 18 },
  kicker: { color: '#F8D16E', fontSize: 11, fontFamily: 'HankenGrotesk_700Bold', letterSpacing: 1.8, marginBottom: 8, textTransform: 'uppercase' },
  title: { color: '#FFF7D1', fontSize: 34, fontFamily: 'Sora_800ExtraBold', textShadowColor: 'rgba(255,188,42,0.28)', textShadowRadius: 16 },
  subtitle: { color: '#CBD5E1', fontSize: 14, lineHeight: 22, marginTop: 8, fontFamily: 'HankenGrotesk_500Medium' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  heroBadge: {
    flex: 1,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
  },
  heroBadgeWarm: {
    backgroundColor: 'rgba(255,179,32,0.14)',
    borderColor: 'rgba(255,204,112,0.35)',
  },
  heroBadgeCool: {
    backgroundColor: 'rgba(34,211,238,0.12)',
    borderColor: 'rgba(34,211,238,0.3)',
  },
  heroBadgeGlass: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderColor: 'rgba(255,255,255,0.12)',
  },
  heroBadgeLabel: {
    color: '#E2E8F0',
    fontSize: 11,
    fontFamily: 'HankenGrotesk_700Bold',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  heroBadgeValue: {
    color: '#FFF8DA',
    fontSize: 18,
    fontFamily: 'Sora_700Bold',
  },
  wheelCard: {
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(9,10,18,0.66)',
    padding: 16,
    marginBottom: 18,
  },
  wheelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  wheelLabel: {
    color: '#8FA0B8',
    fontSize: 11,
    fontFamily: 'HankenGrotesk_700Bold',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  wheelValue: {
    color: '#FFF6D4',
    fontSize: 17,
    fontFamily: 'Sora_700Bold',
    marginTop: 4,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  liveDotOn: { backgroundColor: '#2FE27B' },
  liveDotOff: { backgroundColor: '#8A94A6' },
  livePillText: {
    color: '#E2E8F0',
    fontSize: 10,
    fontFamily: 'HankenGrotesk_700Bold',
    letterSpacing: 0.8,
  },
  wheelArea: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    minHeight: 420,
  },
  wheelHalo: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(255,184,61,0.18)',
    shadowColor: '#FFBF47',
    shadowOpacity: 0.95,
    shadowRadius: 40,
  },
  floatChip: {
    position: 'absolute',
    zIndex: 3,
    minWidth: 72,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'rgba(11,15,26,0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  floatChipLeft: { left: 6, top: 76 },
  floatChipRight: { right: 6, top: 112 },
  floatChipBottom: { bottom: 26 },
  floatChipLabel: {
    color: '#95A3B8',
    fontSize: 10,
    fontFamily: 'HankenGrotesk_700Bold',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  floatChipValue: {
    color: '#FFF2C7',
    fontSize: 16,
    fontFamily: 'Sora_700Bold',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricCard: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 14,
  },
  metricLabel: {
    color: '#94A3B8',
    fontSize: 11,
    fontFamily: 'HankenGrotesk_700Bold',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  metricValue: {
    color: '#F8FAFF',
    fontSize: 18,
    fontFamily: 'Sora_700Bold',
  },
  statusCard: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 16,
    marginBottom: 18,
  },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  statusLabel: { color: '#94A3B8', fontSize: 13, fontFamily: 'HankenGrotesk_700Bold' },
  statusValue: { color: '#F8FAFF', fontSize: 13, fontFamily: 'Sora_700Bold' },
  streakBanner: {
    marginTop: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,198,76,0.26)',
    backgroundColor: 'rgba(255,198,76,0.08)',
    padding: 12,
  },
  streakBannerTitle: {
    color: '#FFD975',
    fontSize: 12,
    fontFamily: 'HankenGrotesk_700Bold',
    marginBottom: 4,
  },
  streakBannerText: {
    color: '#E2E8F0',
    fontSize: 13,
    fontFamily: 'HankenGrotesk_500Medium',
  },
  unlockCard: {
    marginTop: 18,
    marginBottom: 12,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(10,14,23,0.76)',
    padding: 16,
  },
  unlockHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  unlockCopyWrap: {
    flex: 1,
  },
  sectionEyebrow: {
    color: '#F8D16E',
    fontSize: 11,
    fontFamily: 'HankenGrotesk_700Bold',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  unlockBalancePill: {
    minWidth: 92,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'rgba(255,194,83,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,210,117,0.22)',
  },
  unlockBalanceLabel: {
    color: '#AAB6C8',
    fontSize: 10,
    fontFamily: 'HankenGrotesk_700Bold',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  unlockBalanceValue: {
    color: '#FFF0C0',
    fontSize: 17,
    fontFamily: 'Sora_700Bold',
  },
  unlockHintRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    marginBottom: 14,
  },
  unlockHint: {
    flex: 1,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  unlockHintKey: {
    color: '#9FB0C7',
    fontSize: 10,
    fontFamily: 'HankenGrotesk_700Bold',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  unlockHintValue: {
    color: '#F8FAFF',
    fontSize: 13,
    fontFamily: 'Sora_700Bold',
  },
  sectionHeader: {
    marginTop: 18,
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#FFF1C4',
    fontSize: 18,
    fontFamily: 'Sora_700Bold',
    marginBottom: 6,
  },
  sectionCopy: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 20,
    fontFamily: 'HankenGrotesk_500Medium',
  },
  packGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  packCell: {
    width: '48.5%',
    marginBottom: 10,
  },
  leaderboardButton: {
    minHeight: 52,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,210,117,0.2)',
    backgroundColor: 'rgba(255,210,117,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  leaderboardButtonText: { color: '#FFE395', fontSize: 15, fontFamily: 'Sora_700Bold' },
});
