import { BlurView } from 'expo-blur';
import { StyleSheet, Text, View } from 'react-native';
import { SpinWheelHistoryEntry } from '../../../types';

export default function HistoryCard({ entry }: { entry: SpinWheelHistoryEntry }) {
  return (
    <BlurView intensity={22} tint="dark" style={s.card}>
      <View>
        <Text style={s.title}>{entry.rewardLabel}</Text>
        <Text style={s.meta}>{new Date(entry.createdAt).toLocaleString()}</Text>
      </View>
      <Text style={s.value}>{entry.rewardValue}</Text>
    </BlurView>
  );
}

const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 14,
    marginBottom: 10,
  },
  title: { color: '#F8FAFF', fontSize: 15, fontWeight: '800' },
  meta: { color: '#94A3B8', fontSize: 12, marginTop: 4 },
  value: { color: '#67E8F9', fontSize: 16, fontWeight: '900' },
});
