import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { submitRouteMagicResult } from '../../../api/routeMagic';
import { RouteMagicSessionResult } from '../types';

function StatOrb({ label, value }: { label: string; value: string }) {
  return (
    <BlurView intensity={28} tint="dark" style={s.statOrb}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={s.statValue}>{value}</Text>
    </BlurView>
  );
}

export default function RouteMagicResultScreen({ route, navigation }: any) {
  const result = route.params?.result as RouteMagicSessionResult;
  const sentRef = useRef(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!result || sentRef.current) return;
    sentRef.current = true;
    setSaving(true);
    submitRouteMagicResult({
      game: 'route_magic',
      score: result.score,
      time: result.timeSpent,
      level: result.levelReached,
      won: result.won,
    }).finally(() => setSaving(false));
  }, [result]);

  return (
    <SafeAreaView style={s.screen}>
      <LinearGradient colors={['#040814', '#081221', '#120B22']} style={StyleSheet.absoluteFill} />
      <View style={s.glowA} />
      <View style={s.glowB} />

      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.kicker}>RUN OVER</Text>
        <Text style={s.title}>Route Magic</Text>
        <Text style={s.subtitle}>Le temple a fermé la voie. Ton run est enregistré, ton score reste en jeu.</Text>

        <BlurView intensity={34} tint="dark" style={s.heroCard}>
          <Text style={s.heroLabel}>FINAL SCORE</Text>
          <Text style={s.heroScore}>{result?.score ?? 0}</Text>
          <Text style={s.heroMeta}>
            {result?.distance ?? 0}m · {result?.orbs ?? 0} orbes · combo x{Math.max(1, result?.maxCombo ?? 0)}
          </Text>
        </BlurView>

        <View style={s.statsGrid}>
          <StatOrb label="Distance" value={`${result?.distance ?? 0}m`} />
          <StatOrb label="Orbes" value={`${result?.orbs ?? 0}`} />
          <StatOrb label="Zone" value={`${result?.levelReached ?? 1}/3`} />
          <StatOrb label="Temps" value={`${result?.timeSpent?.toFixed(2) ?? '0.00'}s`} />
        </View>

        <BlurView intensity={26} tint="dark" style={s.rewardCard}>
          <Text style={s.rewardLabel}>RÉCOMPENSES DU RUN</Text>
          <View style={s.rewardRow}>
            <Text style={s.rewardText}>✦ Énergie récoltée</Text>
            <Text style={s.rewardValue}>+{result?.orbs ?? 0}</Text>
          </View>
          <View style={s.rewardRow}>
            <Text style={s.rewardText}>⚡ Momentum</Text>
            <Text style={s.rewardValue}>x{Math.max(1, result?.maxCombo ?? 0)}</Text>
          </View>
          <View style={s.rewardRow}>
            <Text style={s.rewardText}>🏁 Distance run</Text>
            <Text style={s.rewardValue}>{result?.distance ?? 0}m</Text>
          </View>
        </BlurView>

        <View style={s.saveRow}>
          {saving ? <ActivityIndicator color="#F8FAFF" /> : <Text style={s.saveText}>Résultat synchronisé</Text>}
        </View>

        <TouchableOpacity style={s.primaryButton} onPress={() => navigation.replace('RouteMagicGame', { levelId: 1 })}>
          <Text style={s.primaryButtonText}>Replay</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.secondaryButton} onPress={() => navigation.navigate('RouteMagicLeaderboard')}>
          <Text style={s.secondaryButtonText}>Leaderboard</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.ghostButton} onPress={() => navigation.navigate('TournamentList')}>
          <Text style={s.ghostButtonText}>Home</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#040814' },
  content: { padding: 20, paddingBottom: 36 },
  glowA: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(34,211,238,0.16)',
    top: -40,
    left: -40,
  },
  glowB: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(168,85,247,0.14)',
    bottom: -60,
    right: -50,
  },
  kicker: { color: '#67E8F9', fontSize: 12, fontWeight: '900', letterSpacing: 1.4, marginBottom: 8 },
  title: { color: '#F8FAFF', fontSize: 34, fontWeight: '900' },
  subtitle: { color: '#CBD5E1', fontSize: 15, lineHeight: 23, marginTop: 10, marginBottom: 20 },
  heroCard: {
    borderRadius: 30,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.18)',
    padding: 22,
    alignItems: 'center',
    marginBottom: 16,
  },
  heroLabel: { color: '#8FB7FF', fontSize: 11, fontWeight: '900', letterSpacing: 1.2 },
  heroScore: {
    color: '#F8FAFF',
    fontSize: 42,
    fontWeight: '900',
    marginTop: 8,
    textShadowColor: 'rgba(34,211,238,0.92)',
    textShadowRadius: 18,
  },
  heroMeta: { color: '#CBD5E1', fontSize: 14, fontWeight: '700', marginTop: 8, textAlign: 'center' },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  statOrb: {
    width: '47%',
    minHeight: 96,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.18)',
    padding: 16,
    justifyContent: 'center',
  },
  statLabel: { color: '#94A3B8', fontSize: 11, fontWeight: '800', marginBottom: 8 },
  statValue: { color: '#F8FAFF', fontSize: 24, fontWeight: '900' },
  rewardCard: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.16)',
    padding: 18,
    marginBottom: 16,
  },
  rewardLabel: { color: '#A78BFA', fontSize: 11, fontWeight: '900', letterSpacing: 1.2, marginBottom: 12 },
  rewardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  rewardText: { color: '#CBD5E1', fontSize: 14, fontWeight: '700' },
  rewardValue: { color: '#F8FAFF', fontSize: 15, fontWeight: '900' },
  saveRow: { minHeight: 28, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  saveText: { color: '#CBD5E1', fontSize: 13, fontWeight: '700' },
  primaryButton: {
    minHeight: 56,
    borderRadius: 20,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  secondaryButton: {
    minHeight: 52,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    backgroundColor: 'rgba(15,23,42,0.38)',
  },
  secondaryButtonText: { color: '#CBD5E1', fontSize: 15, fontWeight: '800' },
  ghostButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  ghostButtonText: { color: '#94A3B8', fontSize: 14, fontWeight: '800' },
});
