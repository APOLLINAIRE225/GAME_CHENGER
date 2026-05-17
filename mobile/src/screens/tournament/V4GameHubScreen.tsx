import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useWalletStore } from '../../store/walletStore';
import { useGameSocket } from '../../hooks/useGameSocket';
import { LEVEL_CONFIG } from '../../types';

export default function V4GameHubScreen({ navigation }: any) {
  const balance = useWalletStore((s) => s.balance);
  const fetchBalance = useWalletStore((s) => s.fetchBalance);
  const [joining, setJoining] = useState(false);
  const { joinTournament, connect } = useGameSocket();

  function handleClassicV4() {
    const config = LEVEL_CONFIG.V4;
    if (balance < config.mise) {
      Alert.alert('Solde insuffisant', `Il te faut ${config.mise.toLocaleString()} XAF pour le tournoi V4.`);
      return;
    }
    setJoining(true);
    connect();
    joinTournament('V4');
    navigation.goBack();
  }

  return (
    <SafeAreaView style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={s.back}>Retour</Text>
        </TouchableOpacity>

        <Text style={s.kicker}>V4 GAME SELECT</Text>
        <Text style={s.title}>Choisis ton expérience V4</Text>
        <Text style={s.subtitle}>
          Mode solo premium ou tournoi classique. Ici, c’est le joueur qui choisit son terrain.
        </Text>

        <TouchableOpacity style={s.routeMagicCard} onPress={() => navigation.navigate('RouteMagicIntro')}>
          <View style={s.cardBadge}><Text style={s.cardBadgeText}>SOLO AAA</Text></View>
          <Text style={s.cardTitle}>Route Magic</Text>
          <Text style={s.cardCopy}>
            Endless runner fantasy premium. Esquive, swipes, énergie magique et montée de vitesse dans une forêt mystique.
          </Text>
          <View style={s.metaRow}>
            <Text style={s.metaPill}>Portrait 9:16</Text>
            <Text style={s.metaPill}>Arcade</Text>
            <Text style={s.metaPill}>Solo immédiat</Text>
          </View>
          <View style={s.primaryCta}>
            <Text style={s.primaryCtaText}>Lancer Route Magic</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={s.classicCard} onPress={handleClassicV4} disabled={joining}>
          <View style={[s.cardBadge, s.cardBadgeAlt]}><Text style={s.cardBadgeText}>MULTI</Text></View>
          <Text style={s.cardTitle}>Tournoi Classique V4</Text>
          <Text style={s.cardCopy}>
            Format existant avec mise, lobby et affrontement multijoueur. Ce mode peut attendre d’autres joueurs.
          </Text>
          <View style={s.statsRow}>
            <View style={s.statBox}>
              <Text style={s.statLabel}>Mise</Text>
              <Text style={s.statValue}>{LEVEL_CONFIG.V4.mise.toLocaleString()} XAF</Text>
            </View>
            <View style={s.statBox}>
              <Text style={s.statLabel}>Prize</Text>
              <Text style={s.statValue}>{LEVEL_CONFIG.V4.prize.toLocaleString()} XAF</Text>
            </View>
          </View>
          <View style={[s.secondaryCta, joining && s.secondaryCtaDisabled]}>
            {joining ? <ActivityIndicator color="#fff" /> : <Text style={s.secondaryCtaText}>Rejoindre le tournoi V4</Text>}
          </View>
        </TouchableOpacity>

        <Text style={s.footerNote}>
          Solde actuel: {balance.toLocaleString()} XAF
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#07111F' },
  content: { padding: 20, paddingBottom: 36 },
  back: { color: '#CBD5E1', fontSize: 14, fontWeight: '700', marginBottom: 14 },
  kicker: { color: '#FCA5A5', fontSize: 12, fontWeight: '900', letterSpacing: 1.3, marginBottom: 8 },
  title: { color: '#F8FAFF', fontSize: 30, fontWeight: '900' },
  subtitle: { color: '#CBD5E1', fontSize: 14, lineHeight: 22, marginTop: 8, marginBottom: 20 },
  routeMagicCard: {
    backgroundColor: '#0B1322',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#1E40AF',
    padding: 20,
    marginBottom: 16,
    overflow: 'hidden',
  },
  classicCard: {
    backgroundColor: '#111827',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 20,
  },
  cardBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(34,211,238,0.15)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 14,
  },
  cardBadgeAlt: {
    backgroundColor: 'rgba(248,113,113,0.14)',
  },
  cardBadgeText: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  cardTitle: {
    color: '#F8FAFF',
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 10,
  },
  cardCopy: {
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
    marginBottom: 18,
  },
  metaPill: {
    color: '#7DD3FC',
    fontSize: 12,
    fontWeight: '800',
    backgroundColor: 'rgba(34,211,238,0.08)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  primaryCta: {
    minHeight: 54,
    borderRadius: 18,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  primaryCtaText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
    marginBottom: 18,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#0B1220',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  statLabel: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
  },
  statValue: {
    color: '#F8FAFF',
    fontSize: 16,
    fontWeight: '900',
  },
  secondaryCta: {
    minHeight: 54,
    borderRadius: 18,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryCtaDisabled: {
    opacity: 0.7,
  },
  secondaryCtaText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  footerNote: {
    color: '#64748B',
    textAlign: 'center',
    marginTop: 18,
    fontSize: 13,
    fontWeight: '700',
  },
});
