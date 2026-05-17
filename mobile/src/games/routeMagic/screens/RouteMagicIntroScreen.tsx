import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const FEATURES = [
  'Auto-run mystique à trois lanes',
  'Swipe gauche/droite pour changer de voie',
  'Swipe haut pour sauter, bas pour glisser',
  'Orbes d’énergie, pièges et accélération progressive',
];

const HUD_ITEMS = [
  { label: 'SCORE', value: '002450' },
  { label: 'DIST', value: '684m' },
  { label: 'COMBO', value: 'x6' },
];

export default function RouteMagicIntroScreen({ navigation }: any) {
  return (
    <SafeAreaView style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.hero}>
          <View style={s.particleA} />
          <View style={s.particleB} />
          <View style={s.particleC} />

          <View style={s.topIcons}>
            <View style={s.iconGhost}><Text style={s.iconText}>⚙</Text></View>
            <View style={s.iconGhost}><Text style={s.iconText}>🏆</Text></View>
          </View>

          <Text style={s.kicker}>PREMIUM AAA RUNNER</Text>
          <Text style={s.logo}>ROUTE MAGIC</Text>
          <Text style={s.tagline}>
            Endless runner fantasy. Forêt magique, ruines flottantes, lanes mystiques et vitesse qui dévore l’écran.
          </Text>

          <View style={s.previewFrame}>
            <View style={s.hudTop}>
              {HUD_ITEMS.map((item) => (
                <View key={item.label} style={s.hudChip}>
                  <Text style={s.hudLabel}>{item.label}</Text>
                  <Text style={s.hudValue}>{item.value}</Text>
                </View>
              ))}
            </View>

            <View style={s.runnerArea}>
              <View style={s.mist} />
              <View style={s.portal} />
              <View style={s.runner}>
                <Text style={s.runnerEmoji}>🧙</Text>
              </View>
              <View style={s.laneGroup}>
                <View style={[s.lane, s.laneLeft]} />
                <View style={[s.lane, s.laneCenter]} />
                <View style={[s.lane, s.laneRight]} />
              </View>
              <View style={s.obstacleLeft} />
              <View style={s.obstacleRight} />
              <View style={s.energyOrbOne} />
              <View style={s.energyOrbTwo} />
            </View>

            <View style={s.bottomHud}>
              <View style={s.energyBarTrack}>
                <View style={s.energyBarFill} />
              </View>
              <View style={s.quickActions}>
                <View style={s.actionOrb}><Text style={s.actionText}>✦</Text></View>
                <View style={s.actionOrb}><Text style={s.actionText}>⚡</Text></View>
                <View style={s.actionOrb}><Text style={s.actionText}>🛡</Text></View>
              </View>
            </View>
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Gameplay Core</Text>
          {FEATURES.map((feature) => (
            <View key={feature} style={s.featureRow}>
              <View style={s.featureDot} />
              <Text style={s.featureText}>{feature}</Text>
            </View>
          ))}
        </View>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Fantasy Identity</Text>
          <Text style={s.sectionCopy}>
            Ambiance forêt enchantée sombre, pierres anciennes fissurées, portails cyan, brouillard volumétrique et traînées d’énergie premium. Pas de rendu web: uniquement des surfaces flottantes, des HUD ronds et une présence mobile tactile.
          </Text>
        </View>

        <TouchableOpacity style={s.primaryButton} onPress={() => navigation.navigate('RouteMagicGame', { levelId: 1 })}>
          <Text style={s.primaryButtonText}>Tap To Start</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.secondaryButton} onPress={() => navigation.navigate('RouteMagicLeaderboard')}>
          <Text style={s.secondaryButtonText}>Leaderboard</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#050913' },
  content: { padding: 18, paddingBottom: 38 },
  hero: {
    backgroundColor: '#091222',
    borderRadius: 34,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 18,
    overflow: 'hidden',
    marginBottom: 16,
  },
  particleA: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(34,211,238,0.10)',
    top: -30,
    right: -40,
  },
  particleB: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(139,92,246,0.12)',
    bottom: 120,
    left: -50,
  },
  particleC: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(16,185,129,0.10)',
    bottom: 20,
    right: 26,
  },
  topIcons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginBottom: 16,
  },
  iconGhost: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(15,23,42,0.72)',
    borderWidth: 1,
    borderColor: '#243246',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    color: '#E2E8F0',
    fontSize: 16,
  },
  kicker: {
    color: '#7DD3FC',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.4,
    marginBottom: 10,
  },
  logo: {
    color: '#F8FAFF',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  tagline: {
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
    marginBottom: 18,
  },
  previewFrame: {
    backgroundColor: '#060C17',
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#1E2A3F',
    padding: 14,
  },
  hudTop: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  hudChip: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.82)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#243246',
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  hudLabel: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 4,
  },
  hudValue: {
    color: '#F8FAFF',
    fontSize: 15,
    fontWeight: '900',
  },
  runnerArea: {
    height: 320,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#050914',
    justifyContent: 'flex-end',
    marginBottom: 14,
  },
  mist: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 180,
    backgroundColor: 'rgba(56,189,248,0.06)',
  },
  portal: {
    position: 'absolute',
    top: 38,
    alignSelf: 'center',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(34,211,238,0.22)',
    borderWidth: 2,
    borderColor: '#67E8F9',
  },
  laneGroup: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -12,
    alignItems: 'center',
  },
  lane: {
    position: 'absolute',
    bottom: 0,
    width: 112,
    height: 230,
    borderTopLeftRadius: 70,
    borderTopRightRadius: 70,
    backgroundColor: '#202E42',
    borderWidth: 1,
    borderColor: 'rgba(125,211,252,0.18)',
  },
  laneLeft: {
    transform: [{ perspective: 600 }, { rotateX: '68deg' }, { rotateZ: '16deg' }, { translateX: -96 }],
  },
  laneCenter: {
    backgroundColor: '#24354C',
    borderColor: 'rgba(34,211,238,0.36)',
    transform: [{ perspective: 600 }, { rotateX: '70deg' }],
  },
  laneRight: {
    transform: [{ perspective: 600 }, { rotateX: '68deg' }, { rotateZ: '-16deg' }, { translateX: 96 }],
  },
  runner: {
    position: 'absolute',
    bottom: 82,
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(15,23,42,0.9)',
    borderWidth: 1,
    borderColor: '#22D3EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  runnerEmoji: {
    fontSize: 28,
  },
  obstacleLeft: {
    position: 'absolute',
    bottom: 122,
    left: 68,
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#7F1D1D',
    borderWidth: 1,
    borderColor: '#FB7185',
  },
  obstacleRight: {
    position: 'absolute',
    bottom: 156,
    right: 76,
    width: 54,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#B45309',
  },
  energyOrbOne: {
    position: 'absolute',
    bottom: 182,
    left: 148,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#22D3EE',
    shadowColor: '#22D3EE',
    shadowOpacity: 0.8,
    shadowRadius: 12,
  },
  energyOrbTwo: {
    position: 'absolute',
    bottom: 230,
    right: 132,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#10B981',
  },
  bottomHud: {
    gap: 12,
  },
  energyBarTrack: {
    height: 12,
    borderRadius: 999,
    backgroundColor: '#162235',
    overflow: 'hidden',
  },
  energyBarFill: {
    width: '72%',
    height: '100%',
    backgroundColor: '#22D3EE',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  actionOrb: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(15,23,42,0.92)',
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    color: '#F8FAFF',
    fontSize: 18,
  },
  section: {
    backgroundColor: '#0B1220',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 18,
    marginBottom: 14,
  },
  sectionTitle: {
    color: '#F8FAFF',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  sectionCopy: {
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 22,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
  },
  featureDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#22D3EE',
    marginTop: 6,
  },
  featureText: {
    flex: 1,
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 21,
  },
  primaryButton: {
    minHeight: 58,
    borderRadius: 20,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  secondaryButton: {
    minHeight: 52,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    backgroundColor: '#0B1220',
  },
  secondaryButtonText: {
    color: '#CBD5E1',
    fontSize: 15,
    fontWeight: '700',
  },
});
