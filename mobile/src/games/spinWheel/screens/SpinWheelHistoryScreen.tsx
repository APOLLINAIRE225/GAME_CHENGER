import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import HistoryCard from '../components/HistoryCard';
import { useSpinWheel } from '../hooks/useSpinWheel';

export default function SpinWheelHistoryScreen({ navigation }: any) {
  const { history } = useSpinWheel();

  return (
    <SafeAreaView style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={s.back}>Retour</Text>
        </TouchableOpacity>

        <Text style={s.kicker}>V5 HISTORY</Text>
        <Text style={s.title}>Reward History</Text>

        <View style={s.list}>
          {history.length === 0 ? (
            <Text style={s.empty}>Aucun spin enregistré pour le moment.</Text>
          ) : (
            history.map((entry) => <HistoryCard key={entry.id} entry={entry} />)
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#050816' },
  content: { padding: 18, paddingBottom: 36 },
  back: { color: '#CBD5E1', fontSize: 14, fontWeight: '700', marginBottom: 16 },
  kicker: { color: '#A78BFA', fontSize: 12, fontWeight: '900', letterSpacing: 1.3, marginBottom: 8 },
  title: { color: '#F8FAFF', fontSize: 30, fontWeight: '900', marginBottom: 18 },
  list: { marginTop: 8 },
  empty: { color: '#94A3B8', fontSize: 14 },
});
