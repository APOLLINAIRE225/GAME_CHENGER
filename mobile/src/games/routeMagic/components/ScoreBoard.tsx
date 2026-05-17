import { View, Text, StyleSheet } from 'react-native';

export default function ScoreBoard({
  score,
  lives,
}: {
  score: number;
  lives: number;
}) {
  return (
    <View style={s.wrap}>
      <View style={s.card}>
        <Text style={s.label}>Score</Text>
        <Text style={s.value}>{score}</Text>
      </View>
      <View style={s.card}>
        <Text style={s.label}>Vies</Text>
        <Text style={s.value}>{'❤'.repeat(lives)}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    gap: 10,
  },
  card: {
    flex: 1,
    backgroundColor: '#101A2B',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E2A3F',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  label: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  value: {
    color: '#F8FAFF',
    fontSize: 17,
    fontWeight: '900',
  },
});
