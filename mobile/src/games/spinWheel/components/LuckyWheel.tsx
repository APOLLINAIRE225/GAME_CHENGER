import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path, Text as SvgText, TSpan } from 'react-native-svg';
import { SpinWheelSegment } from '../../../types';
import { describeArc, getSegmentTargetRotation } from '../utils/spinMath';

const SIZE = 300;
const CENTER = SIZE / 2;
const RADIUS = 136;
const THEME = {
  darkGold: '#8D5400',
  gold: '#F4B000',
  brightGold: '#FFE27A',
};

function splitWheelLabel(label: string) {
  const compact = label.trim().replace(/\s+/g, ' ');
  const parts = compact.split(' ');
  if (parts.length <= 2) return [compact];
  const midpoint = Math.ceil(parts.length / 2);
  return [parts.slice(0, midpoint).join(' '), parts.slice(midpoint).join(' ')];
}

export default function LuckyWheel({
  segments,
  spinning,
  targetIndex,
  highlightedIndex,
  canSpin = false,
  onPressCenter,
  onSpinEnd,
}: {
  segments: SpinWheelSegment[];
  spinning: boolean;
  targetIndex: number | null;
  highlightedIndex?: number | null;
  canSpin?: boolean;
  onPressCenter?: () => void;
  onSpinEnd?: () => void;
}) {
  const { width } = useWindowDimensions();
  const wheelSize = Math.min(Math.max(width - 40, 280), 360);
  const scale = wheelSize / SIZE;
  const rotation = useSharedValue(0);
  const shellDrift = useSharedValue(-3);
  const haloScale = useSharedValue(1);
  const haloOpacity = useSharedValue(0.55);
  const lastSpinKeyRef = useRef<string | null>(null);

  useEffect(() => {
    shellDrift.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
        withTiming(5, { duration: 2200, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
    haloScale.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 1500, easing: Easing.out(Easing.quad) }),
        withTiming(0.98, { duration: 1500, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
    haloOpacity.value = withRepeat(
      withSequence(
        withTiming(0.9, { duration: 1600, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.45, { duration: 1600, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
  }, [haloOpacity, haloScale, shellDrift]);

  useEffect(() => {
    if (!spinning || targetIndex == null || segments.length === 0) return;
    const spinKey = `${segments.length}:${targetIndex}`;
    if (lastSpinKeyRef.current === spinKey) return;
    lastSpinKeyRef.current = spinKey;
    const next = rotation.value + getSegmentTargetRotation(segments.length, targetIndex, 7);
    rotation.value = withTiming(
      next,
      {
        duration: 5200,
        easing: Easing.bezier(0.1, 0.8, 0.16, 1),
      },
      (finished) => {
        if (finished && onSpinEnd) runOnJS(onSpinEnd)();
      },
    );
  }, [onSpinEnd, spinning, targetIndex, segments.length, rotation]);

  useEffect(() => {
    if (!spinning) {
      lastSpinKeyRef.current = null;
    }
  }, [spinning]);

  const wheelStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));
  const shellStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${shellDrift.value}deg` }],
  }));
  const haloStyle = useAnimatedStyle(() => ({
    opacity: haloOpacity.value,
    transform: [{ scale: haloScale.value }],
  }));

  const segmentAngle = segments.length > 0 ? 360 / segments.length : 45;

  return (
    <View style={[s.wrap, { width: wheelSize, height: wheelSize + 56 }]}>
      <View style={s.pointerWrap}>
        <LinearGradient colors={[THEME.brightGold, THEME.gold, THEME.darkGold]} style={s.pointer} />
        <View style={s.pointerGem} />
      </View>

      <Animated.View style={[s.outerHalo, haloStyle]} />
      <Animated.View style={[s.shell, shellStyle, { width: wheelSize + 34, height: wheelSize + 34, borderRadius: (wheelSize + 34) / 2 }]}>
        <LinearGradient
          colors={['#5A2C00', '#F6C13D', '#FFF0A7', '#B16B00']}
          start={{ x: 0.18, y: 0.02 }}
          end={{ x: 0.82, y: 1 }}
          style={{ flex: 1, borderRadius: (wheelSize + 34) / 2 }}
        />
      </Animated.View>

      <View style={{ transform: [{ scale }] }}>
        <Animated.View style={[s.wheelWrap, wheelStyle]}>
          <BlurView intensity={24} tint="dark" style={s.outerGlow}>
          <Svg width={SIZE} height={SIZE}>
            {segments.map((segment, index) => {
              const start = index * segmentAngle;
              const end = start + segmentAngle;
              const textAngle = start + segmentAngle / 2;
              const textX = CENTER + (RADIUS - 42) * Math.cos(((textAngle - 90) * Math.PI) / 180);
              const textY = CENTER + (RADIUS - 42) * Math.sin(((textAngle - 90) * Math.PI) / 180);
              const textLines = splitWheelLabel(segment.label.toUpperCase());
              const isWinner = highlightedIndex === index && !spinning;
              const fill = isWinner
                ? THEME.brightGold
                : index % 2 === 0
                  ? '#F5B400'
                  : '#1A1512';
              const textFill = isWinner || index % 2 === 0 ? '#221100' : '#FFF7CF';

              return (
                <G key={segment.key}>
                  <Path
                    d={describeArc(CENTER, CENTER, RADIUS, start, end)}
                    fill={fill}
                    stroke={isWinner ? '#FFF1A1' : 'rgba(255,255,255,0.16)'}
                    strokeWidth={isWinner ? 4 : 2}
                  />
                  <Line
                    x1={CENTER}
                    y1={CENTER}
                    x2={CENTER + RADIUS * Math.cos(((start - 90) * Math.PI) / 180)}
                    y2={CENTER + RADIUS * Math.sin(((start - 90) * Math.PI) / 180)}
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth={2}
                  />
                  <SvgText
                    x={textX}
                    y={textY}
                    fill={textFill}
                    fontSize={textLines.length > 1 ? '12' : '14'}
                    fontWeight="900"
                    textAnchor="middle"
                    rotation={textAngle}
                    origin={`${textX}, ${textY}`}
                  >
                    {textLines.map((line, lineIndex) => (
                      <TSpan
                        key={`${segment.key}-${lineIndex}`}
                        x={textX}
                        dy={lineIndex === 0 ? 0 : 13}
                      >
                        {line}
                      </TSpan>
                    ))}
                  </SvgText>
                </G>
              );
            })}
            <Circle cx={CENTER} cy={CENTER} r={30} fill="#0E0904" stroke="#F2C75C" strokeWidth={6} />
            <Circle cx={CENTER} cy={CENTER} r={18} fill="#1D1408" stroke="rgba(255,255,255,0.28)" strokeWidth={1.5} />
          </Svg>
        </BlurView>
        </Animated.View>
      </View>

      <View style={s.centerCap}>
        <Pressable onPress={onPressCenter} disabled={!canSpin || spinning} style={s.centerCapPressable}>
          <LinearGradient
            colors={canSpin ? ['#35200A', '#17100A'] : ['#2A2115', '#15110C']}
            style={s.centerCapInner}
          >
            <Text style={s.centerCapText}>{spinning ? 'GO' : 'SPIN'}</Text>
            <Text style={s.centerCapHint}>{spinning ? 'EN COURS' : 'TOUCHER'}</Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerHalo: {
    position: 'absolute',
    width: SIZE + 72,
    height: SIZE + 72,
    borderRadius: (SIZE + 72) / 2,
    backgroundColor: 'rgba(255,191,73,0.24)',
    shadowColor: '#FFB21C',
    shadowOpacity: 0.85,
    shadowRadius: 42,
  },
  shell: {
    position: 'absolute',
    padding: 2,
    shadowColor: '#FFB300',
    shadowOpacity: 0.7,
    shadowRadius: 24,
  },
  pointerWrap: {
    position: 'absolute',
    top: 2,
    zIndex: 5,
    alignItems: 'center',
  },
  pointer: {
    width: 30,
    height: 44,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    transform: [{ rotate: '180deg' }],
  },
  pointerGem: {
    position: 'absolute',
    top: 25,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFF5CC',
    shadowColor: '#FFE490',
    shadowOpacity: 1,
    shadowRadius: 10,
  },
  wheelWrap: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
  },
  outerGlow: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    overflow: 'hidden',
    borderWidth: 8,
    borderColor: '#D79A1C',
    backgroundColor: '#120808',
  },
  centerCap: {
    position: 'absolute',
    width: 102,
    height: 102,
    borderRadius: 51,
    backgroundColor: '#F0C04C',
    borderWidth: 4,
    borderColor: '#FFE08A',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FFBC2A',
    shadowOpacity: 0.8,
    shadowRadius: 18,
  },
  centerCapPressable: {
    width: '100%',
    height: '100%',
    borderRadius: 51,
  },
  centerCapInner: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,236,172,0.22)',
  },
  centerCapText: {
    color: '#F5C84F',
    fontFamily: 'Sora_800ExtraBold',
    fontSize: 21,
    letterSpacing: 1.2,
    textShadowColor: 'rgba(255,187,48,0.55)',
    textShadowRadius: 10,
  },
  centerCapHint: {
    marginTop: 2,
    color: '#FFF1C9',
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 9,
    letterSpacing: 1.1,
  },
});
