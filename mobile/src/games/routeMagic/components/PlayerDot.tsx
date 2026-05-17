import { StyleSheet, View } from 'react-native';
import { RouteMagicPlayerAction } from '../types';

export default function PlayerDot({
  laneX,
  jumping,
  sliding,
}: {
  laneX: number;
  jumping: boolean;
  sliding: boolean;
  action: RouteMagicPlayerAction;
}) {
  return (
    <View
      style={[
        s.wrap,
        {
          left: laneX - 20,
          bottom: jumping ? 138 : sliding ? 52 : 86,
          transform: [{ scaleY: sliding ? 0.74 : 1 }],
        },
      ]}
    >
      <View style={s.trail} />
      <View style={s.shadow} />
      <View style={s.legLeft} />
      <View style={s.legRight} />
      <View style={s.body} />
      <View style={s.head} />
      <View style={s.glow} />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    position: 'absolute',
    width: 40,
    height: 88,
    alignItems: 'center',
  },
  trail: {
    position: 'absolute',
    width: 56,
    height: 26,
    borderRadius: 999,
    backgroundColor: 'rgba(34,211,238,0.22)',
    bottom: 4,
  },
  shadow: {
    position: 'absolute',
    width: 36,
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(2,6,23,0.75)',
    bottom: 8,
  },
  legLeft: {
    position: 'absolute',
    width: 8,
    height: 28,
    borderRadius: 4,
    backgroundColor: '#08111E',
    bottom: 10,
    left: 9,
    transform: [{ rotate: '10deg' }],
  },
  legRight: {
    position: 'absolute',
    width: 8,
    height: 30,
    borderRadius: 4,
    backgroundColor: '#0F172A',
    bottom: 10,
    right: 9,
    transform: [{ rotate: '-14deg' }],
  },
  body: {
    position: 'absolute',
    width: 24,
    height: 42,
    borderRadius: 12,
    bottom: 28,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(103,232,249,0.52)',
  },
  head: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    bottom: 62,
    backgroundColor: '#1F2937',
    borderWidth: 1,
    borderColor: 'rgba(125,211,252,0.44)',
  },
  glow: {
    position: 'absolute',
    width: 14,
    height: 36,
    borderRadius: 10,
    bottom: 32,
    backgroundColor: 'rgba(34,211,238,0.16)',
  },
});
