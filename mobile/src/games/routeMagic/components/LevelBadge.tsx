import { Text, View, StyleSheet } from 'react-native';

export default function LevelBadge({
  label,
  difficulty,
}: {
  label: string;
  difficulty: string;
}) {
  return (
    <View style={s.wrap}>
      <Text style={s.title}>{label}</Text>
      <Text style={s.diff}>{difficulty.toUpperCase()}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    backgroundColor: '#101A2B',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E2A3F',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  title: {
    color: '#F8FAFF',
    fontSize: 15,
    fontWeight: '800',
  },
  diff: {
    color: '#FCA5A5',
    fontSize: 11,
    fontWeight: '900',
    marginTop: 4,
    letterSpacing: 1,
  },
});
