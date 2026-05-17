import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getRouteMagicLeaderboard } from '../../../api/routeMagic';
import { RouteMagicLeaderboardEntry } from '../types';

export default function RouteMagicLeaderboardScreen({ navigation }: any) {
  const [items, setItems] = useState<RouteMagicLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getRouteMagicLeaderboard();
      setItems(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <SafeAreaView style={s.screen}>
      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor="#fff" />}
      >
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={s.back}>Retour</Text>
        </TouchableOpacity>

        <Text style={s.title}>Leaderboard Route Magic</Text>
        <Text style={s.subtitle}>Meilleurs scores solo V4, classés par score puis par temps.</Text>

        {loading && items.length === 0 ? (
          <View style={s.loading}>
            <ActivityIndicator color="#fff" />
          </View>
        ) : items.length === 0 ? (
          <View style={s.emptyCard}>
            <Text style={s.emptyText}>Aucun score pour le moment.</Text>
          </View>
        ) : (
          items.map((item) => (
            <View key={item.user_id} style={s.row}>
              <View style={s.rankWrap}>
                <Text style={s.rank}>{item.rank}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{item.username}</Text>
                <Text style={s.meta}>
                  Niveau {item.best_level} · {item.wins} victoire{item.wins > 1 ? 's' : ''} · {item.best_time ? `${item.best_time.toFixed(2)}s` : '—'}
                </Text>
              </View>
              <Text style={s.score}>{item.best_score}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#07111F' },
  content: { padding: 20, paddingBottom: 36 },
  back: { color: '#CBD5E1', fontSize: 14, fontWeight: '700', marginBottom: 14 },
  title: { color: '#F8FAFF', fontSize: 30, fontWeight: '900' },
  subtitle: { color: '#94A3B8', fontSize: 14, lineHeight: 21, marginTop: 6, marginBottom: 20 },
  loading: { minHeight: 220, justifyContent: 'center', alignItems: 'center' },
  emptyCard: {
    backgroundColor: '#101A2B',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#1E2A3F',
    padding: 18,
  },
  emptyText: { color: '#94A3B8', fontSize: 14, textAlign: 'center' },
  row: {
    backgroundColor: '#101A2B',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1E2A3F',
    padding: 16,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rankWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#172554',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rank: { color: '#BFDBFE', fontSize: 18, fontWeight: '900' },
  name: { color: '#F8FAFF', fontSize: 15, fontWeight: '800', marginBottom: 4 },
  meta: { color: '#94A3B8', fontSize: 12, lineHeight: 18 },
  score: { color: '#F59E0B', fontSize: 20, fontWeight: '900' },
});
