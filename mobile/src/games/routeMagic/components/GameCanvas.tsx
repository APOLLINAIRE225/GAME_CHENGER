import { PanResponder, StyleSheet, View } from 'react-native';
import Obstacle from './Obstacle';
import RunnerCharacter3D from './RunnerCharacter3D';
import { RouteMagicEntity, RouteMagicLevel, RouteMagicPlayerAction } from '../types';

function laneX(width: number, lane: 0 | 1 | 2) {
  const xs = [width * 0.28, width * 0.5, width * 0.72] as const;
  return xs[lane];
}

function entityY(height: number, z: number) {
  return height * 0.12 + z * height * 0.72;
}

function entitySize(z: number) {
  return 24 + z * 64;
}

const DEPTH_LINES = Array.from({ length: 8 }, (_, index) => 0.18 + index * 0.1);
const SPEED_LINES = Array.from({ length: 14 }, (_, index) => index);
const SIDE_LIGHTS = Array.from({ length: 9 }, (_, index) => index);
const PARTICLES = Array.from({ length: 18 }, (_, index) => index);

export default function GameCanvas({
  width,
  height,
  lane,
  action,
  entities,
  environment,
  speedLevel,
  paused,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  onSwipeDown,
}: {
  width: number;
  height: number;
  lane: 0 | 1 | 2;
  action: RouteMagicPlayerAction;
  entities: RouteMagicEntity[];
  environment: RouteMagicLevel['environment'];
  speedLevel: number;
  paused?: boolean;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  onSwipeUp: () => void;
  onSwipeDown: () => void;
}) {
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => !paused,
    onMoveShouldSetPanResponder: () => !paused,
    onPanResponderRelease: (_, gestureState) => {
      const { dx, dy } = gestureState;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 24) onSwipeRight();
        else if (dx < -24) onSwipeLeft();
        return;
      }
      if (dy < -24) onSwipeUp();
      else if (dy > 24) onSwipeDown();
    },
  });

  const currentLaneX = laneX(width, lane);
  const env = THEMES[environment];
  const speedOpacity = Math.min(0.72, 0.18 + speedLevel * 0.04);

  return (
    <View style={[s.canvas, { width, height }]} {...panResponder.panHandlers}>
      <View style={[s.skyGradientTop, { backgroundColor: env.skyTop }]} />
      <View style={[s.skyGradientMid, { backgroundColor: env.skyMid }]} />
      <View style={s.fogLayer} />
      <View style={[s.horizonGlow, { backgroundColor: env.horizonGlow }]} />

      {PARTICLES.map((particle) => (
        <View
          key={`particle-${particle}`}
          style={[
            s.particle,
            {
              left: 18 + ((particle * 41) % Math.max(80, width - 30)),
              top: 46 + ((particle * 67) % Math.max(120, height * 0.45)),
              opacity: 0.12 + (particle % 4) * 0.05,
              transform: [{ scale: 0.7 + (particle % 5) * 0.16 }],
            },
          ]}
        />
      ))}

      <View style={s.wallLeft} />
      <View style={s.wallRight} />
      <View style={[s.archTop, { borderColor: env.arch }]} />

      {SIDE_LIGHTS.map((light) => (
        <View
          key={`light-left-${light}`}
          style={[s.sideLight, s.leftLight, { top: 120 + light * 42, opacity: 0.3 + (light % 3) * 0.15, backgroundColor: env.sideLight }]}
        />
      ))}
      {SIDE_LIGHTS.map((light) => (
        <View
          key={`light-right-${light}`}
          style={[s.sideLight, s.rightLight, { top: 126 + light * 42, opacity: 0.28 + (light % 3) * 0.15, backgroundColor: env.sideLight }]}
        />
      ))}

      {SPEED_LINES.map((line) => (
        <View
          key={`speed-left-${line}`}
          style={[s.speedLine, { left: 14, top: 140 + line * 30, opacity: speedOpacity, backgroundColor: env.speedLine, transform: [{ rotate: '22deg' }] }]}
        />
      ))}
      {SPEED_LINES.map((line) => (
        <View
          key={`speed-right-${line}`}
          style={[s.speedLine, { right: 14, top: 140 + line * 30, opacity: speedOpacity, backgroundColor: env.speedLine, transform: [{ rotate: '-22deg' }] }]}
        />
      ))}

      <View style={s.roadWrap}>
        <View style={[s.roadLane, s.roadLeft, { backgroundColor: env.roadOuter, borderColor: env.roadBorder }]} />
        <View style={[s.roadLane, s.roadCenter, { backgroundColor: env.roadCenter, borderColor: env.roadBorderStrong }]} />
        <View style={[s.roadLane, s.roadRight, { backgroundColor: env.roadOuter, borderColor: env.roadBorder }]} />
        <View style={[s.floorCore, s.floorLeft, { backgroundColor: env.floorLine }]} />
        <View style={[s.floorCore, s.floorCenter, { backgroundColor: env.floorLine }]} />
        <View style={[s.floorCore, s.floorRight, { backgroundColor: env.floorLine }]} />
      </View>

      {DEPTH_LINES.map((depth, index) => (
        <View
          key={`depth-${index}`}
          style={[
            s.depthLine,
            {
              top: entityY(height, depth),
              left: width * (0.16 + depth * 0.05),
              right: width * (0.16 + depth * 0.05),
              opacity: 0.16 + depth * 0.18,
              backgroundColor: env.depthLine,
            },
          ]}
        />
      ))}

      <View style={[s.edgeGlowLeft, { backgroundColor: env.edgeLeft }]} />
      <View style={[s.edgeGlowRight, { backgroundColor: env.edgeRight }]} />
      <View style={[s.runnerGlow, { backgroundColor: env.runnerGlow }]} />
      {environment === 'lava' ? <View style={s.lavaHeat} /> : null}
      {environment === 'ruins' ? <View style={s.ruinsBeam} /> : null}
      {environment === 'jungle' ? <View style={s.jungleMist} /> : null}

      {entities.map((entity) => (
        <Obstacle
          key={entity.id}
          entity={entity}
          x={laneX(width, entity.lane)}
          y={entityY(height, entity.z)}
          size={entitySize(entity.z)}
        />
      ))}

      <RunnerCharacter3D
        action={action}
        speedLevel={speedLevel}
        size={118}
        style={{
          left: currentLaneX - 59,
          bottom: action === 'jump' ? 94 : action === 'slide' ? 26 : 44,
        }}
      />
    </View>
  );
}

const THEMES = {
  jungle: {
    skyTop: '#081A18',
    skyMid: '#0D201B',
    horizonGlow: 'rgba(16,185,129,0.18)',
    arch: 'rgba(34,197,94,0.34)',
    sideLight: '#34D399',
    speedLine: 'rgba(52,211,153,0.48)',
    roadOuter: '#1E3A34',
    roadCenter: '#264A42',
    roadBorder: 'rgba(52,211,153,0.18)',
    roadBorderStrong: 'rgba(110,231,183,0.32)',
    floorLine: 'rgba(187,247,208,0.45)',
    depthLine: 'rgba(187,247,208,0.44)',
    edgeLeft: 'rgba(52,211,153,0.08)',
    edgeRight: 'rgba(16,185,129,0.08)',
    runnerGlow: 'rgba(52,211,153,0.11)',
  },
  ruins: {
    skyTop: '#081221',
    skyMid: '#10192B',
    horizonGlow: 'rgba(34,211,238,0.16)',
    arch: 'rgba(148,163,184,0.52)',
    sideLight: '#67E8F9',
    speedLine: 'rgba(103,232,249,0.5)',
    roadOuter: '#25364A',
    roadCenter: '#314964',
    roadBorder: 'rgba(103,232,249,0.18)',
    roadBorderStrong: 'rgba(103,232,249,0.32)',
    floorLine: 'rgba(125,211,252,0.48)',
    depthLine: 'rgba(191,219,254,0.52)',
    edgeLeft: 'rgba(34,211,238,0.08)',
    edgeRight: 'rgba(168,85,247,0.08)',
    runnerGlow: 'rgba(34,211,238,0.10)',
  },
  lava: {
    skyTop: '#1A0E0A',
    skyMid: '#25120E',
    horizonGlow: 'rgba(251,146,60,0.22)',
    arch: 'rgba(251,146,60,0.44)',
    sideLight: '#FB923C',
    speedLine: 'rgba(251,146,60,0.52)',
    roadOuter: '#3B241D',
    roadCenter: '#543027',
    roadBorder: 'rgba(251,146,60,0.22)',
    roadBorderStrong: 'rgba(253,186,116,0.36)',
    floorLine: 'rgba(254,215,170,0.46)',
    depthLine: 'rgba(254,215,170,0.48)',
    edgeLeft: 'rgba(251,146,60,0.09)',
    edgeRight: 'rgba(239,68,68,0.09)',
    runnerGlow: 'rgba(251,146,60,0.10)',
  },
  night: {
    skyTop: '#070A14',
    skyMid: '#0A0F1E',
    horizonGlow: 'rgba(99,102,241,0.18)',
    arch: 'rgba(129,140,248,0.36)',
    sideLight: '#A78BFA',
    speedLine: 'rgba(167,139,250,0.48)',
    roadOuter: '#1C2036',
    roadCenter: '#272D49',
    roadBorder: 'rgba(167,139,250,0.18)',
    roadBorderStrong: 'rgba(196,181,253,0.34)',
    floorLine: 'rgba(196,181,253,0.48)',
    depthLine: 'rgba(224,231,255,0.46)',
    edgeLeft: 'rgba(99,102,241,0.08)',
    edgeRight: 'rgba(167,139,250,0.08)',
    runnerGlow: 'rgba(129,140,248,0.11)',
  },
} as const;

const s = StyleSheet.create({
  canvas: {
    backgroundColor: '#050B15',
    borderRadius: 32,
    overflow: 'hidden',
  },
  skyGradientTop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '38%',
    backgroundColor: '#081221',
  },
  skyGradientMid: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '24%',
    height: '36%',
    backgroundColor: '#0B1628',
  },
  fogLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '42%',
    backgroundColor: 'rgba(8,15,29,0.34)',
  },
  horizonGlow: {
    position: 'absolute',
    top: 74,
    alignSelf: 'center',
    width: 170,
    height: 110,
    borderRadius: 90,
    backgroundColor: 'rgba(34,211,238,0.14)',
  },
  particle: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#67E8F9',
  },
  wallLeft: {
    position: 'absolute',
    left: -24,
    top: 78,
    bottom: 0,
    width: 94,
    backgroundColor: '#111827',
    transform: [{ skewY: '8deg' }],
  },
  wallRight: {
    position: 'absolute',
    right: -24,
    top: 78,
    bottom: 0,
    width: 94,
    backgroundColor: '#111827',
    transform: [{ skewY: '-8deg' }],
  },
  archTop: {
    position: 'absolute',
    top: 58,
    left: 72,
    right: 72,
    height: 64,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderWidth: 3,
    borderBottomWidth: 0,
    borderColor: 'rgba(71,85,105,0.72)',
  },
  sideLight: {
    position: 'absolute',
    width: 18,
    height: 10,
    borderRadius: 999,
    backgroundColor: '#FB923C',
    shadowColor: '#FB923C',
    shadowOpacity: 0.76,
    shadowRadius: 12,
  },
  leftLight: {
    left: 26,
  },
  rightLight: {
    right: 26,
  },
  speedLine: {
    position: 'absolute',
    width: 18,
    height: 1,
    backgroundColor: 'rgba(103,232,249,0.45)',
  },
  roadWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -8,
    alignItems: 'center',
  },
  roadLane: {
    position: 'absolute',
    bottom: 0,
    width: 140,
    height: 390,
    borderTopLeftRadius: 90,
    borderTopRightRadius: 90,
    backgroundColor: '#25364A',
  },
  roadLeft: {
    borderWidth: 1,
    borderColor: 'rgba(103,232,249,0.18)',
    transform: [{ perspective: 760 }, { rotateX: '69deg' }, { rotateZ: '15deg' }, { translateX: -122 }],
  },
  roadCenter: {
    backgroundColor: '#314964',
    borderWidth: 1,
    borderColor: 'rgba(103,232,249,0.28)',
    transform: [{ perspective: 760 }, { rotateX: '72deg' }],
  },
  roadRight: {
    borderWidth: 1,
    borderColor: 'rgba(103,232,249,0.18)',
    transform: [{ perspective: 760 }, { rotateX: '69deg' }, { rotateZ: '-15deg' }, { translateX: 122 }],
  },
  floorCore: {
    position: 'absolute',
    bottom: 22,
    width: 10,
    height: 298,
    borderRadius: 999,
    backgroundColor: 'rgba(125,211,252,0.48)',
    shadowColor: '#67E8F9',
    shadowOpacity: 0.44,
    shadowRadius: 8,
  },
  floorLeft: {
    transform: [{ perspective: 760 }, { rotateX: '69deg' }, { translateX: -58 }],
  },
  floorCenter: {
    transform: [{ perspective: 760 }, { rotateX: '72deg' }],
  },
  floorRight: {
    transform: [{ perspective: 760 }, { rotateX: '69deg' }, { translateX: 58 }],
  },
  depthLine: {
    position: 'absolute',
    height: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(191,219,254,0.52)',
  },
  edgeGlowLeft: {
    position: 'absolute',
    left: 0,
    top: 90,
    bottom: 0,
    width: 14,
    backgroundColor: 'rgba(34,211,238,0.08)',
  },
  edgeGlowRight: {
    position: 'absolute',
    right: 0,
    top: 90,
    bottom: 0,
    width: 14,
    backgroundColor: 'rgba(168,85,247,0.08)',
  },
  runnerGlow: {
    position: 'absolute',
    left: '38%',
    right: '38%',
    bottom: 74,
    height: 110,
    borderRadius: 999,
  },
  lavaHeat: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 180,
    backgroundColor: 'rgba(239,68,68,0.08)',
  },
  ruinsBeam: {
    position: 'absolute',
    top: 96,
    right: 54,
    width: 10,
    height: 180,
    backgroundColor: 'rgba(103,232,249,0.16)',
    transform: [{ rotate: '16deg' }],
  },
  jungleMist: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 120,
    height: 120,
    backgroundColor: 'rgba(16,185,129,0.06)',
  },
});
