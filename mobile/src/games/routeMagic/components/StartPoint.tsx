import { Text, View, StyleSheet } from 'react-native';
import { Point } from '../types';

export default function StartPoint({ point }: { point: Point }) {
  return (
    <View style={[s.wrap, { left: point.x - 22, top: point.y - 22 }]}>
      <View style={s.dot} />
      <Text style={s.label}>START</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    position: 'absolute',
    alignItems: 'center',
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#22C55E',
    borderWidth: 3,
    borderColor: '#DCFCE7',
  },
  label: {
    color: '#DCFCE7',
    fontSize: 10,
    fontWeight: '800',
    marginTop: 4,
  },
});
