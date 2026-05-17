import { BlurView } from 'expo-blur';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import GameCanvas from '../components/GameCanvas';
import ResultModal from '../components/ResultModal';
import { canAvoidEntity, isCollectWindow, isCollectible, isCollisionWindow } from '../logic/collision';
import { getRouteMagicPhase, getRouteMagicPhaseProgress } from '../logic/gameEngine';
import { computeRouteMagicScore } from '../logic/scoring';
import { RouteMagicEntity, RouteMagicGameState, RouteMagicLevel, RouteMagicPlayerAction } from '../types';

const GAME_TICK_MS = 80;
const ACTION_DURATION_MS = 520;

function createEntityId() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function createSpawnEntity(pattern: RouteMagicLevel['patterns'][number][number]): RouteMagicEntity {
  return {
    id: createEntityId(),
    lane: pattern.lane,
    type: pattern.type,
    z: 0,
    action: pattern.action,
    value: pattern.value,
  };
}

function randomOf<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}

function GlassIconButton({ icon, onPress }: { icon: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.86}>
      <BlurView intensity={38} tint="dark" style={s.iconButton}>
        <Text style={s.iconButtonText}>{icon}</Text>
      </BlurView>
    </TouchableOpacity>
  );
}

function GlassPill({ children, style }: { children: React.ReactNode; style?: any }) {
  return (
    <BlurView intensity={32} tint="dark" style={[s.glassPill, style]}>
      {children}
    </BlurView>
  );
}

export default function RouteMagicGameScreen({ navigation }: any) {
  const { width, height } = useWindowDimensions();
  const [gameState, setGameState] = useState<RouteMagicGameState>('waiting');
  const [currentLevel, setCurrentLevel] = useState<RouteMagicLevel>(getRouteMagicPhase(0));
  const [lane, setLane] = useState<0 | 1 | 2>(1);
  const [action, setAction] = useState<RouteMagicPlayerAction>('run');
  const [entities, setEntities] = useState<RouteMagicEntity[]>([]);
  const [score, setScore] = useState(0);
  const [distance, setDistance] = useState(0);
  const [orbs, setOrbs] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [gainLabel, setGainLabel] = useState('');

  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const spawnElapsedRef = useRef(0);
  const actionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionStartRef = useRef(Date.now());
  const distanceRef = useRef(0);
  const comboRef = useRef(0);
  const orbsRef = useRef(0);
  const maxComboRef = useRef(0);
  const lostRef = useRef(false);
  const environmentAnnouncedRef = useRef(1);

  const scoreScale = useRef(new Animated.Value(1)).current;
  const comboAnim = useRef(new Animated.Value(0)).current;
  const gainAnim = useRef(new Animated.Value(0)).current;
  const dangerAnim = useRef(new Animated.Value(0)).current;
  const phaseAnim = useRef(new Animated.Value(0)).current;
  const shakeX = useRef(new Animated.Value(0)).current;
  const shakeY = useRef(new Animated.Value(0)).current;

  const speed = useMemo(() => {
    const distanceBoost = Math.floor(distance / 180) * currentLevel.speedRamp;
    return currentLevel.baseSpeed + distanceBoost;
  }, [currentLevel, distance]);

  const phaseProgress = getRouteMagicPhaseProgress(distance);
  const comboCharge = Math.max(0, Math.min(1, combo / 14));
  const multiplier = Math.max(1, Math.min(9, 1 + Math.floor(combo / 4)));
  const speedLevel = Math.max(1, Math.min(10, 1 + Math.floor(distance / 320)));
  const canvasWidth = width - 12;
  const canvasHeight = Math.max(460, height - 68);
  const dangerActive = entities.some(
    (entity) => entity.lane === lane && !isCollectible(entity) && entity.z >= 0.66 && entity.z <= 0.92,
  );

  useEffect(() => {
    startRun();
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
      if (actionTimeoutRef.current) clearTimeout(actionTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (gameState !== 'playing') {
      if (tickRef.current) clearInterval(tickRef.current);
      return;
    }

    tickRef.current = setInterval(() => {
      stepGame();
    }, GAME_TICK_MS);

    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [gameState, lane, action, currentLevel, speed]);

  useEffect(() => {
    Animated.sequence([
      Animated.timing(scoreScale, {
        toValue: 1.08,
        duration: 110,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(scoreScale, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [score]);

  useEffect(() => {
    if (combo <= 1) return;
    comboAnim.setValue(0);
    Animated.sequence([
      Animated.timing(comboAnim, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.delay(420),
      Animated.timing(comboAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [combo]);

  useEffect(() => {
    Animated.timing(dangerAnim, {
      toValue: dangerActive && gameState === 'playing' ? 1 : 0,
      duration: 160,
      useNativeDriver: false,
    }).start();
  }, [dangerActive, gameState]);

  useEffect(() => {
    if (action === 'run') return;
    Animated.sequence([
      Animated.parallel([
        Animated.timing(shakeX, { toValue: action === 'jump' ? 3 : -3, duration: 70, useNativeDriver: true }),
        Animated.timing(shakeY, { toValue: action === 'jump' ? -4 : 2, duration: 70, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(shakeX, { toValue: 0, duration: 130, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(shakeY, { toValue: 0, duration: 130, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]),
    ]).start();
  }, [action]);

  function pulseGain(label: string) {
    setGainLabel(label);
    gainAnim.setValue(0);
    Animated.sequence([
      Animated.timing(gainAnim, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.delay(260),
      Animated.timing(gainAnim, {
        toValue: 0,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }

  function pulsePhase() {
    phaseAnim.setValue(0);
    Animated.sequence([
      Animated.timing(phaseAnim, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.delay(520),
      Animated.timing(phaseAnim, {
        toValue: 0,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }

  function pulseShake(intensity = 5) {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(shakeX, { toValue: intensity, duration: 40, useNativeDriver: true }),
        Animated.timing(shakeY, { toValue: -2, duration: 40, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(shakeX, { toValue: -intensity * 0.6, duration: 45, useNativeDriver: true }),
        Animated.timing(shakeY, { toValue: 2, duration: 45, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(shakeX, { toValue: 0, duration: 90, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(shakeY, { toValue: 0, duration: 90, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]),
    ]).start();
  }

  function resetAction() {
    if (actionTimeoutRef.current) clearTimeout(actionTimeoutRef.current);
    actionTimeoutRef.current = setTimeout(() => {
      setAction('run');
    }, ACTION_DURATION_MS);
  }

  function startRun() {
    if (tickRef.current) clearInterval(tickRef.current);
    if (actionTimeoutRef.current) clearTimeout(actionTimeoutRef.current);

    const initialLevel = getRouteMagicPhase(0);
    setCurrentLevel(initialLevel);
    setGameState('playing');
    setLane(1);
    setAction('run');
    setEntities([]);
    setScore(0);
    setDistance(0);
    setOrbs(0);
    setCombo(0);
    setMaxCombo(0);
    setGainLabel('');
    spawnElapsedRef.current = 0;
    sessionStartRef.current = Date.now();
    distanceRef.current = 0;
    comboRef.current = 0;
    orbsRef.current = 0;
    maxComboRef.current = 0;
    lostRef.current = false;
    environmentAnnouncedRef.current = initialLevel.id;
  }

  function triggerAction(nextAction: Extract<RouteMagicPlayerAction, 'jump' | 'slide'>) {
    if (gameState !== 'playing') return;
    setAction(nextAction);
    resetAction();
  }

  function spawnPattern(level: RouteMagicLevel) {
    const pattern = randomOf(level.patterns);
    const spawns = pattern.map((item) => createSpawnEntity(item));

    if (speed > level.baseSpeed + 0.18 && Math.random() > 0.55) {
      const bonusPattern = randomOf(level.patterns).filter((item) => item.type === 'orb');
      spawns.push(...bonusPattern.map((item) => createSpawnEntity(item)));
    }

    setEntities((prev) => [...prev, ...spawns]);
  }

  function finishRun() {
    if (lostRef.current) return;
    lostRef.current = true;
    if (tickRef.current) clearInterval(tickRef.current);
    if (actionTimeoutRef.current) clearTimeout(actionTimeoutRef.current);

    const finalLevel = getRouteMagicPhase(distanceRef.current);
    const finalScore = computeRouteMagicScore({
      level: finalLevel.id,
      distance: distanceRef.current,
      orbs: orbsRef.current,
      maxCombo: maxComboRef.current,
      won: false,
    });

    setScore(finalScore);
    setGameState('lost');
  }

  function stepGame() {
    const nextDistance = distanceRef.current + speed * 26;
    distanceRef.current = nextDistance;
    setDistance(nextDistance);

    const phase = getRouteMagicPhase(nextDistance);
    if (phase.id !== currentLevel.id) {
      setCurrentLevel(phase);
      if (environmentAnnouncedRef.current !== phase.id) {
        environmentAnnouncedRef.current = phase.id;
        pulsePhase();
      }
    }

    spawnElapsedRef.current += GAME_TICK_MS;
    const spawnInterval = Math.max(420, phase.spawnIntervalMs - Math.round(speed * 130));
    if (spawnElapsedRef.current >= spawnInterval) {
      spawnElapsedRef.current = 0;
      spawnPattern(phase);
    }

    let collisionDetected = false;
    let collectedOrbs = 0;
    let comboGain = 0;
    let nearMiss = false;

    setEntities((prev) => {
      const next: RouteMagicEntity[] = [];

      for (const entity of prev) {
        const updated = { ...entity, z: entity.z + speed * 0.115 };
        if (updated.z > 1.18) continue;

        const sameLane = updated.lane === lane;

        if (sameLane && isCollectible(updated) && isCollectWindow(updated.z)) {
          collectedOrbs += updated.value ?? phase.orbValue;
          comboGain += 1;
          continue;
        }

        if (sameLane && !isCollectible(updated) && isCollisionWindow(updated.z) && canAvoidEntity(action, updated)) {
          nearMiss = true;
          comboGain += 1;
          continue;
        }

        if (sameLane && !isCollectible(updated) && isCollisionWindow(updated.z) && !canAvoidEntity(action, updated)) {
          collisionDetected = true;
          continue;
        }

        next.push(updated);
      }

      return next;
    });

    if (collectedOrbs > 0) {
      const nextOrbs = orbsRef.current + collectedOrbs;
      const nextCombo = comboRef.current + comboGain;
      const nextMaxCombo = Math.max(maxComboRef.current, nextCombo);
      orbsRef.current = nextOrbs;
      comboRef.current = nextCombo;
      maxComboRef.current = nextMaxCombo;
      setOrbs(nextOrbs);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setScore(
        computeRouteMagicScore({
          level: phase.id,
          distance: nextDistance,
          orbs: nextOrbs,
          maxCombo: nextMaxCombo,
          won: false,
        }),
      );
      pulseGain(`+${collectedOrbs}`);
    } else {
      setScore((prev) => prev + Math.round(speed * 8));
    }

    if (nearMiss) {
      pulseGain('NEAR MISS');
      pulseShake(4);
      const nextCombo = comboRef.current + 1;
      comboRef.current = nextCombo;
      maxComboRef.current = Math.max(maxComboRef.current, nextCombo);
      setCombo(nextCombo);
      setMaxCombo(maxComboRef.current);
    }

    if (collisionDetected) {
      pulseShake(7);
      finishRun();
    }
  }

  function swipeLeft() {
    if (gameState !== 'playing') return;
    setLane((prev) => (prev > 0 ? ((prev - 1) as 0 | 1 | 2) : prev));
  }

  function swipeRight() {
    if (gameState !== 'playing') return;
    setLane((prev) => (prev < 2 ? ((prev + 1) as 0 | 1 | 2) : prev));
  }

  function togglePause() {
    setGameState((prev) => (prev === 'paused' ? 'playing' : prev === 'playing' ? 'paused' : prev));
  }

  function goToResult() {
    navigation.replace('RouteMagicResult', {
      result: {
        score,
        timeSpent: Number(((Date.now() - sessionStartRef.current) / 1000).toFixed(2)),
        won: false,
        levelReached: currentLevel.id,
        distance: Number(distance.toFixed(0)),
        orbs,
        maxCombo,
      },
    });
  }

  const comboStyle = {
    opacity: comboAnim,
    transform: [
      { translateY: comboAnim.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
      { scale: comboAnim.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
    ],
  };

  const gainStyle = {
    opacity: gainAnim,
    transform: [
      { translateY: gainAnim.interpolate({ inputRange: [0, 1], outputRange: [16, -20] }) },
      { scale: gainAnim.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1.08] }) },
    ],
  };

  const dangerStyle = {
    opacity: dangerAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.92] }),
  };

  const phaseStyle = {
    opacity: phaseAnim,
    transform: [
      { translateY: phaseAnim.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
      { scale: phaseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) },
    ],
  };

  return (
    <SafeAreaView style={s.screen}>
      <View style={s.content}>
        <Animated.View style={[s.canvasShell, { transform: [{ translateX: shakeX }, { translateY: shakeY }] }]}>
          <GameCanvas
            width={canvasWidth}
            height={canvasHeight}
            lane={lane}
            action={action}
            entities={entities}
            environment={currentLevel.environment}
            speedLevel={speedLevel}
            paused={gameState !== 'playing'}
            onSwipeLeft={swipeLeft}
            onSwipeRight={swipeRight}
            onSwipeUp={() => triggerAction('jump')}
            onSwipeDown={() => triggerAction('slide')}
          />

          <Animated.View pointerEvents="none" style={[s.dangerOverlay, dangerStyle]} />

          <View style={s.topHud}>
            <View style={s.topLeft}>
              <GlassIconButton icon="‹" onPress={() => navigation.goBack()} />
              <GlassIconButton icon={gameState === 'paused' ? '▶' : '❚❚'} onPress={togglePause} />
            </View>

            <GlassPill style={s.scorePill}>
              <Text style={s.scoreCaption}>SCORE</Text>
              <Animated.Text style={[s.scoreValue, { transform: [{ scale: scoreScale }] }]}>
                {Math.round(score).toString().padStart(6, '0')}
              </Animated.Text>
            </GlassPill>

            <View style={s.topRight}>
              <GlassPill style={s.sidePill}>
                <Text style={s.sideValue}>✦ {orbs}</Text>
              </GlassPill>
              <GlassPill style={s.sidePill}>
                <Text style={s.sideValue}>x{multiplier}</Text>
              </GlassPill>
            </View>
          </View>

          <Animated.View style={[s.comboPopup, comboStyle]}>
            <Text style={s.comboText}>COMBO x{Math.max(2, combo)}</Text>
          </Animated.View>

          <Animated.View style={[s.phasePopup, phaseStyle]}>
            <Text style={s.phaseText}>{currentLevel.label}</Text>
          </Animated.View>

          <Animated.View style={[s.gainPopup, gainStyle]}>
            <Text style={s.gainText}>{gainLabel}</Text>
          </Animated.View>

          <View style={s.bottomHud}>
            <GlassPill style={s.bottomPill}>
              <View style={s.bottomRow}>
                <Text style={s.bottomLabel}>ENERGY</Text>
                <Text style={s.bottomValue}>LV {speedLevel}</Text>
              </View>
              <View style={s.track}>
                <View style={[s.fill, { width: `${Math.max(comboCharge, phaseProgress * 0.7) * 100}%` }]} />
              </View>
            </GlassPill>
          </View>
        </Animated.View>
      </View>

      <ResultModal
        visible={gameState === 'paused'}
        title="Pause"
        subtitle={`Distance ${Math.round(distance)}m · Orbes ${orbs} · Zone ${currentLevel.label} · Speed level ${speedLevel}`}
        primaryLabel="Resume"
        onPrimary={togglePause}
        secondaryLabel="Restart"
        onSecondary={startRun}
        tertiaryLabel="Exit Run"
        onTertiary={() => navigation.goBack()}
      />

      <ResultModal
        visible={gameState === 'lost'}
        title="Run terminé"
        subtitle={`Distance ${Math.round(distance)}m · Orbes ${orbs} · Combo max x${Math.max(1, maxCombo)} · Speed level ${speedLevel}`}
        primaryLabel="Voir le résultat"
        onPrimary={goToResult}
        secondaryLabel="Replay"
        onSecondary={startRun}
        tertiaryLabel="Home"
        onTertiary={() => navigation.navigate('TournamentList')}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#030814' },
  content: { flex: 1, padding: 6 },
  canvasShell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dangerOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 5,
    borderColor: '#FB7185',
    borderRadius: 32,
    shadowColor: '#FB7185',
    shadowOpacity: 0.65,
    shadowRadius: 22,
  },
  topHud: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  topLeft: {
    flexDirection: 'row',
    gap: 8,
  },
  topRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.18)',
  },
  iconButtonText: {
    color: '#F8FAFF',
    fontSize: 20,
    fontWeight: '900',
    marginTop: -1,
  },
  glassPill: {
    overflow: 'hidden',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.16)',
    backgroundColor: 'rgba(7,16,30,0.26)',
  },
  scorePill: {
    minWidth: 156,
    paddingHorizontal: 18,
    paddingVertical: 10,
    alignItems: 'center',
  },
  scoreCaption: {
    color: '#8FB7FF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  scoreValue: {
    color: '#F8FAFF',
    fontSize: 26,
    fontWeight: '900',
    textShadowColor: 'rgba(34,211,238,0.95)',
    textShadowRadius: 16,
    marginTop: 3,
  },
  sidePill: {
    minWidth: 68,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  sideValue: {
    color: '#F8FAFF',
    fontSize: 16,
    fontWeight: '900',
  },
  comboPopup: {
    position: 'absolute',
    top: 112,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(168,85,247,0.92)',
    shadowColor: '#A855F7',
    shadowOpacity: 0.55,
    shadowRadius: 16,
  },
  comboText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  phasePopup: {
    position: 'absolute',
    top: 148,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(14,165,233,0.88)',
  },
  phaseText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  gainPopup: {
    position: 'absolute',
    bottom: 166,
    alignSelf: 'center',
  },
  gainText: {
    color: '#67E8F9',
    fontSize: 22,
    fontWeight: '900',
    textShadowColor: 'rgba(34,211,238,1)',
    textShadowRadius: 18,
  },
  bottomHud: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 10,
  },
  bottomPill: {
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  bottomLabel: {
    color: '#B8C4D9',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  bottomValue: {
    color: '#F8FAFF',
    fontSize: 12,
    fontWeight: '900',
  },
  track: {
    height: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(15,23,42,0.92)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#22D3EE',
  },
});
