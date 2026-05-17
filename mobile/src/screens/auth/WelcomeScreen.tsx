import { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Fit, RiveView, useRiveFile } from '@rive-app/react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AuthGradientButton } from '../../components/auth/AuthGradientButton';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { useAppTheme } from '../../theme/appTheme';

const WELCOME_RIVE_ASSET = require('../../../assets/rive/welcome-splash-animation.riv');

// ─── Pulse dot for the LIVE badge ───────────────────────────────────────────
function PulseDot() {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(scale, { toValue: 1.6, duration: 700, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0, duration: 700, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(scale, { toValue: 1, duration: 0, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0.9, duration: 0, useNativeDriver: true }),
        ]),
      ])
    ).start();
  }, []);

  return (
    <View style={dot.wrap}>
      <Animated.View style={[dot.ring, { transform: [{ scale }], opacity }]} />
      <View style={dot.core} />
    </View>
  );
}

const dot = StyleSheet.create({
  wrap: { width: 10, height: 10, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: 10, height: 10,
    borderRadius: 5,
    backgroundColor: '#E05C2A',
  },
  core: {
    width: 6, height: 6,
    borderRadius: 3,
    backgroundColor: '#FF7A4D',
  },
});

// ─── Single stat chip ────────────────────────────────────────────────────────
function StatChip({ value, label, isDark }: { value: string; label: string; isDark: boolean }) {
  return (
    <View style={[chip.wrap, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(194,96,64,0.07)', borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(194,96,64,0.15)' }]}>
      <Text style={[chip.value, { color: isDark ? '#D88A72' : '#C26040' }]}>{value}</Text>
      <Text style={[chip.label, { color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(107,74,64,0.55)' }]}>{label}</Text>
    </View>
  );
}

const chip = StyleSheet.create({
  wrap: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 9,
    alignItems: 'center',
    gap: 2,
  },
  value: { fontSize: 15, fontWeight: '800', letterSpacing: 0.2 },
  label: { fontSize: 9, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase' },
});

// ─── Register button with outline effect ─────────────────────────────────────
function RegisterButton({ onPress, isDark }: { onPress: () => void; isDark: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  const handlePressIn = () => Animated.spring(scale, { toValue: 0.95, useNativeDriver: true }).start();
  const handlePressOut = () => Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 4 }).start();

  return (
    <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut} style={{ flex: 1 }}>
      <Animated.View style={[reg.btn, { transform: [{ scale }], borderColor: isDark ? 'rgba(255,255,255,0.13)' : 'rgba(194,96,64,0.28)', backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(194,96,64,0.06)' }]}>
        <Text style={[reg.text, { color: isDark ? '#FFF' : '#C26040' }]}>Register</Text>
        <View style={reg.arrow}>
          <Text style={[reg.arrowText, { color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(194,96,64,0.4)' }]}>→</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const reg = StyleSheet.create({
  btn: {
    height: 58,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  text: { fontSize: 16, fontWeight: '800' },
  arrow: {},
  arrowText: { fontSize: 18 },
});

// ─── Main ────────────────────────────────────────────────────────────────────
export default function WelcomeScreen({ navigation }: any) {
  const theme = useAppTheme();
  const { riveFile, error } = useRiveFile(WELCOME_RIVE_ASSET);

  // Staggered entrance
  const fadeTitle = useRef(new Animated.Value(0)).current;
  const slideTitle = useRef(new Animated.Value(18)).current;
  const fadeSub = useRef(new Animated.Value(0)).current;
  const slideSub = useRef(new Animated.Value(14)).current;
  const fadeBtns = useRef(new Animated.Value(0)).current;
  const slideBtns = useRef(new Animated.Value(20)).current;
  const fadeIllus = useRef(new Animated.Value(0)).current;
  const scaleIllus = useRef(new Animated.Value(0.97)).current;

  useEffect(() => {
    Animated.stagger(80, [
      Animated.parallel([
        Animated.timing(fadeIllus, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.spring(scaleIllus, { toValue: 1, friction: 6, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(fadeTitle, { toValue: 1, duration: 420, useNativeDriver: true }),
        Animated.spring(slideTitle, { toValue: 0, friction: 7, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(fadeSub, { toValue: 1, duration: 380, useNativeDriver: true }),
        Animated.spring(slideSub, { toValue: 0, friction: 7, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(fadeBtns, { toValue: 1, duration: 360, useNativeDriver: true }),
        Animated.spring(slideBtns, { toValue: 0, friction: 7, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  const D = theme.isDark;

  return (
    <AuthLayout>
      <View style={s.container}>

        {/* ── ILLUSTRATION CARD ─────────────────────────── */}
        <Animated.View style={[s.illustrationWrap, { opacity: fadeIllus, transform: [{ scale: scaleIllus }] }]}>
          <View style={[s.illustration, { backgroundColor: D ? '#161D2A' : '#FDF0EA' }]}>

            {/* Corner glow blobs */}
            <View style={[s.glowBlob, s.glowTR, { backgroundColor: D ? 'rgba(194,96,64,0.18)' : 'rgba(194,96,64,0.12)' }]} />
            <View style={[s.glowBlob, s.glowBL, { backgroundColor: D ? 'rgba(216,138,114,0.12)' : 'rgba(216,138,114,0.1)' }]} />

            {/* Rive or fallback */}
            {riveFile && !error ? (
              <RiveView
                file={riveFile}
                artboardName="Main"
                stateMachineName="State Machine 1"
                fit={Fit.Cover}
                autoPlay
                style={s.rive}
              />
            ) : (
              <View style={s.fallbackWrap}>
                <View style={[s.fallbackIcon, { backgroundColor: D ? 'rgba(194,96,64,0.15)' : 'rgba(194,96,64,0.1)', borderColor: D ? 'rgba(194,96,64,0.3)' : 'rgba(194,96,64,0.2)' }]}>
                  <Text style={s.fallbackEmoji}>🎮</Text>
                </View>
              </View>
            )}

            {/* LIVE badge — top left */}
            <View style={[s.liveBadge, { backgroundColor: D ? 'rgba(224,92,42,0.15)' : 'rgba(224,92,42,0.1)', borderColor: D ? 'rgba(224,92,42,0.3)' : 'rgba(224,92,42,0.22)' }]}>
              <PulseDot />
              <Text style={[s.liveText, { color: D ? '#FF7A4D' : '#C24A20' }]}>LIVE</Text>
            </View>

            {/* Prize badge — top right */}
            <View style={[s.prizeBadge, { backgroundColor: D ? 'rgba(255,255,255,0.05)' : 'rgba(194,96,64,0.08)', borderColor: D ? 'rgba(255,255,255,0.1)' : 'rgba(194,96,64,0.15)' }]}>
              <Text style={[s.prizeEmoji]}>🏆</Text>
              <Text style={[s.prizeText, { color: D ? '#D88A72' : '#C26040' }]}>$48K POOL</Text>
            </View>

            {/* Bottom gradient fade + stat strip */}
            <LinearGradient
              colors={D
                ? ['transparent', 'rgba(22,29,42,0.7)', 'rgba(22,29,42,0.97)']
                : ['transparent', 'rgba(253,240,234,0.7)', 'rgba(253,240,234,0.98)']}
              style={s.bottomGradient}
            >
              <View style={s.statRow}>
                <StatChip value="12K+" label="Players" isDark={D} />
                <View style={[s.statDivider, { backgroundColor: D ? 'rgba(255,255,255,0.06)' : 'rgba(194,96,64,0.1)' }]} />
                <StatChip value="340+" label="Tournois" isDark={D} />
                <View style={[s.statDivider, { backgroundColor: D ? 'rgba(255,255,255,0.06)' : 'rgba(194,96,64,0.1)' }]} />
                <StatChip value="99%" label="Fast Pay" isDark={D} />
              </View>
            </LinearGradient>
          </View>
        </Animated.View>

        {/* ── CONTENT ───────────────────────────────────── */}
        <View style={s.content}>

          {/* Eyebrow pill */}
          <Animated.View style={{ opacity: fadeTitle, transform: [{ translateY: slideTitle }] }}>
            <View style={[s.eyebrow, { backgroundColor: D ? 'rgba(194,96,64,0.12)' : 'rgba(194,96,64,0.1)', borderColor: D ? 'rgba(194,96,64,0.25)' : 'rgba(194,96,64,0.2)' }]}>
              <Text style={[s.eyebrowText, { color: D ? '#D88A72' : '#C26040' }]}>Gaming & Rewards</Text>
            </View>
          </Animated.View>

          {/* Title with accent word */}
          <Animated.View style={{ opacity: fadeTitle, transform: [{ translateY: slideTitle }] }}>
            <Text style={[s.title, !D && s.titleLight]}>
              Play smarter,{'\n'}
              <Text style={[s.titleAccent, { color: D ? '#D88A72' : '#C26040' }]}>win bigger</Text>
            </Text>
          </Animated.View>

          {/* Subtitle */}
          <Animated.View style={{ opacity: fadeSub, transform: [{ translateY: slideSub }] }}>
            <Text style={[s.subtitle, !D && s.subtitleLight]}>
              Rejoins des tournois, tente ta chance et retire en un éclair.
            </Text>
          </Animated.View>
        </View>

        {/* ── BUTTONS ───────────────────────────────────── */}
        <Animated.View style={[s.buttonRow, { opacity: fadeBtns, transform: [{ translateY: slideBtns }] }]}>
          <View style={s.btnWrap}>
            <AuthGradientButton
              title="Login"
              colors={['#C26040', '#E07050']}
              onPress={() => navigation.navigate('Login')}
            />
          </View>
          <RegisterButton isDark={D} onPress={() => navigation.navigate('Register')} />
        </Animated.View>

        <Animated.View style={[s.legalRow, { opacity: fadeBtns, transform: [{ translateY: slideBtns }] }]}>
          <Pressable onPress={() => navigation.navigate('PrivacyPolicy')}>
            <Text style={[s.legalLink, { color: D ? 'rgba(255,255,255,0.68)' : '#7B4B3A' }]}>
              Privacy Policy
            </Text>
          </Pressable>
          <Text style={[s.legalDot, { color: D ? 'rgba(255,255,255,0.28)' : 'rgba(123,75,58,0.32)' }]}>
            •
          </Text>
          <Pressable onPress={() => navigation.navigate('TermsOfService')}>
            <Text style={[s.legalLink, { color: D ? 'rgba(255,255,255,0.68)' : '#7B4B3A' }]}>
              Terms of Service
            </Text>
          </Pressable>
        </Animated.View>

      </View>
    </AuthLayout>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  container: {
    width: '100%',
    paddingVertical: 20,
    gap: 28,
  },

  /* Illustration */
  illustrationWrap: {
    height: 388,
  },
  illustration: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(194, 96, 64, 0.14)',
    position: 'relative',
  },
  rive: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  fallbackWrap: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackIcon: {
    width: 100,
    height: 100,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackEmoji: { fontSize: 44 },

  /* Glow blobs */
  glowBlob: {
    position: 'absolute',
    borderRadius: 999,
    pointerEvents: 'none',
  },
  glowTR: {
    top: -40,
    right: -30,
    width: 180,
    height: 180,
  },
  glowBL: {
    bottom: -40,
    left: -30,
    width: 160,
    height: 160,
  },

  /* LIVE badge */
  liveBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  liveText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },

  /* Prize badge */
  prizeBadge: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  prizeEmoji: { fontSize: 12 },
  prizeText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },

  /* Bottom gradient + stats */
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 40,
    paddingBottom: 14,
    paddingHorizontal: 14,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statDivider: {
    width: 1,
    height: 28,
    borderRadius: 1,
  },

  /* Content */
  content: {
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
  },
  eyebrow: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  eyebrowText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 38,
    fontWeight: '800',
    color: '#FFF',
    textAlign: 'center',
    lineHeight: 46,
  },
  titleLight: { color: '#2C1A15' },
  titleAccent: {},
  subtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 10,
  },
  subtitleLight: { color: '#7A5248' },

  /* Buttons */
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 4,
  },
  legalRow: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  legalLink: {
    fontSize: 13,
    fontWeight: '700',
  },
  legalDot: {
    fontSize: 12,
    fontWeight: '700',
  },
  btnWrap: { flex: 1 },
});
