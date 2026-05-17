import { StyleSheet, View } from 'react-native';
import { RouteMagicEntity } from '../types';

export default function Obstacle({
  entity,
  x,
  y,
  size,
}: {
  entity: RouteMagicEntity;
  x: number;
  y: number;
  size: number;
}) {
  if (entity.type === 'orb') {
    return (
      <View
        style={[
          s.orbWrap,
          {
            left: x - size / 2,
            top: y - size / 2,
            width: size,
            height: size,
            borderRadius: size / 2,
          },
        ]}
      >
        <View style={[s.orbGlow, { borderRadius: size / 2 }]} />
        <View style={[s.orbCore, { width: size * 0.42, height: size * 0.42, borderRadius: size * 0.21 }]} />
      </View>
    );
  }

  const obstacleStyle =
    entity.type === 'laser'
      ? s.laser
      : entity.type === 'fire'
        ? s.fire
        : entity.type === 'bridge'
          ? s.gap
          : entity.type === 'rock'
            ? s.rock
            : entity.type === 'tree'
              ? s.tree
              : s.barrier;

  return (
    <View
      style={[
        s.wrap,
        obstacleStyle,
        {
          left: x - size / 2,
          top: y - size / 2,
          width: size,
          height: size,
        },
      ]}
    >
      {entity.type === 'tree' ? (
        <>
          <View style={s.treeTop} />
          <View style={s.treeTrunk} />
        </>
      ) : null}
      {entity.type === 'laser' ? <View style={s.laserCore} /> : null}
      {entity.type === 'fire' ? <View style={s.fireCore} /> : null}
      {entity.type === 'bridge' ? <View style={s.gapCore} /> : null}
      {entity.type === 'rock' ? <View style={s.rockCore} /> : null}
    </View>
  );
}

const s = StyleSheet.create({
  orbWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(34,211,238,0.26)',
    borderWidth: 2,
    borderColor: 'rgba(103,232,249,0.85)',
    shadowColor: '#67E8F9',
    shadowOpacity: 0.7,
    shadowRadius: 16,
  },
  orbCore: {
    backgroundColor: '#D8FDFF',
  },
  wrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  barrier: {
    borderRadius: 10,
    backgroundColor: '#3F2B2B',
    borderWidth: 2,
    borderColor: '#FB7185',
  },
  laser: {
    borderRadius: 10,
    backgroundColor: 'rgba(76,29,149,0.52)',
    borderWidth: 2,
    borderColor: '#A855F7',
  },
  fire: {
    borderRadius: 10,
    backgroundColor: 'rgba(127,29,29,0.52)',
    borderWidth: 2,
    borderColor: '#FB923C',
  },
  gap: {
    borderRadius: 10,
    backgroundColor: 'rgba(2,6,23,0.8)',
    borderWidth: 2,
    borderColor: '#38BDF8',
  },
  rock: {
    borderRadius: 14,
    backgroundColor: '#334155',
    borderWidth: 2,
    borderColor: '#94A3B8',
  },
  tree: {
    borderRadius: 12,
    backgroundColor: 'rgba(6,78,59,0.42)',
    borderWidth: 1,
    borderColor: '#34D399',
  },
  treeTop: {
    position: 'absolute',
    width: '74%',
    height: '54%',
    top: '8%',
    borderRadius: 999,
    backgroundColor: '#065F46',
  },
  treeTrunk: {
    position: 'absolute',
    width: '18%',
    height: '34%',
    bottom: '8%',
    borderRadius: 6,
    backgroundColor: '#78350F',
  },
  laserCore: {
    width: '28%',
    height: '100%',
    backgroundColor: '#E9D5FF',
    shadowColor: '#C084FC',
    shadowOpacity: 0.9,
    shadowRadius: 14,
  },
  fireCore: {
    width: '52%',
    height: '64%',
    borderRadius: 999,
    backgroundColor: '#FDBA74',
    shadowColor: '#FB923C',
    shadowOpacity: 0.85,
    shadowRadius: 16,
  },
  gapCore: {
    width: '76%',
    height: '28%',
    borderRadius: 999,
    backgroundColor: '#0EA5E9',
    shadowColor: '#38BDF8',
    shadowOpacity: 0.55,
    shadowRadius: 14,
  },
  rockCore: {
    width: '62%',
    height: '62%',
    borderRadius: 14,
    backgroundColor: '#64748B',
    transform: [{ rotate: '20deg' }],
  },
});
