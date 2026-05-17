import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LeaderboardCard from '../components/LeaderboardCard';
import { useSpinWheelStore } from '../../../store/spinWheelStore';

export default function SpinWheelLeaderboardScreen({ navigation }: any) {
  const leaderboard = useSpinWheelStore((s) => s.leaderboard);
  const loading = useSpinWheelStore((s) => s.loading);
  const fetchLeaderboard = useSpinWheelStore((s) => s.fetchLeaderboard);

  useEffect(() => {
    fetchLeaderboard().catch(() => {});
  }, [fetchLeaderboard]);

  return (
    <SafeAreaView style={s.screen}>
      <LinearGradient colors={['#040815', '#071120', '#120A1F']} style={StyleSheet.absoluteFill} />

      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl tintColor="#67E8F9" refreshing={loading} onRefresh={() => fetchLeaderboard().catch(() => {})} />}
      >
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={s.back}>Retour</Text>
        </TouchableOpacity>

        <Text style={s.kicker}>V5 LEADERBOARD</Text>
        <Text style={s.title}>Top Spinners</Text>
        <Text style={s.subtitle}>Classement des meilleurs gains Spin & Win selon les récompenses cumulées.</Text>

        {loading && leaderboard.length === 0 ? (
          <View style={s.loadingWrap}>
            <ActivityIndicator color="#67E8F9" />
          </View>
        ) : leaderboard.length === 0 ? (
          <Text style={s.empty}>Aucun classement disponible pour le moment.</Text>
        ) : (
          leaderboard.map((entry) => <LeaderboardCard key={`${entry.rank}-${entry.username}`} entry={entry} />)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#040815' },
  content: { padding: 18, paddingBottom: 36 },
  back: { color: '#CBD5E1', fontSize: 14, fontWeight: '700', marginBottom: 16 },
  kicker: { color: '#A78BFA', fontSize: 12, fontWeight: '900', letterSpacing: 1.3, marginBottom: 8 },
  title: { color: '#F8FAFF', fontSize: 30, fontWeight: '900' },
  subtitle: { color: '#CBD5E1', fontSize: 14, lineHeight: 22, marginTop: 8, marginBottom: 20 },
  loadingWrap: { paddingVertical: 40, alignItems: 'center' },
  empty: { color: '#94A3B8', fontSize: 14, marginTop: 10 },
});
