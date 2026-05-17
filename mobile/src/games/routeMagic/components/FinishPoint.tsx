import { Text, View, StyleSheet } from 'react-native';
import { Point } from '../types';

export default function FinishPoint({ point }: { point: Point }) {
  return (
    <View style={[s.wrap, { left: point.x - 22, top: point.y - 22 }]}>
      <View style={s.dot} />
      <Text style={s.label}>EXIT</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    position: 'absolute',
    alignItems: 'center',
  },
  dot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F59E0B',
    borderWidth: 3,
    borderColor: '#FEF3C7',
  },
  label: {
    color: '#FDE68A',
    fontSize: 10,
    fontWeight: '800',
    marginTop: 4,
  },
});
