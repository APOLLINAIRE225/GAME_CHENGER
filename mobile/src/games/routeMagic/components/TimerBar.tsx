import { View, Text, StyleSheet } from 'react-native';

export default function TimerBar({
  progress,
  timeLeft,
  label = 'Temps',
  valueText,
  fillColor = '#F59E0B',
}: {
  progress: number;
  timeLeft: number;
  label?: string;
  valueText?: string;
  fillColor?: string;
}) {
  return (
    <View>
      <View style={s.row}>
        <Text style={s.label}>{label}</Text>
        <Text style={s.value}>{valueText ?? `${timeLeft}s`}</Text>
      </View>
      <View style={s.track}>
        <View style={[s.fill, { width: `${Math.max(0, Math.min(100, progress * 100))}%`, backgroundColor: fillColor }]} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '700',
  },
  value: {
    color: '#F8FAFF',
    fontSize: 12,
    fontWeight: '900',
  },
  track: {
    height: 10,
    borderRadius: 999,
    backgroundColor: '#162235',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: '#F59E0B',
  },
});
