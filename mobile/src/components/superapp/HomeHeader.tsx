import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  username?: string;
  streakCount?: number;
  onPressMenu?: () => void;
  onPressNotifications?: () => void;
  onPressProfile?: () => void;
};

export default function HomeHeader({
  username,
  streakCount = 1,
  onPressMenu,
  onPressNotifications,
  onPressProfile,
}: Props) {
  const handle = (username ?? 'USERNAME').toUpperCase().slice(0, 12);

  return (
    <View style={s.wrapper}>
      <LinearGradient
        colors={['#02020E', '#0B0825', '#120420', '#050714']}
        locations={[0, 0.36, 0.72, 1]}
        start={{ x: 0.08, y: 0 }}
        end={{ x: 0.95, y: 1 }}
        style={s.header}
      >
        <View style={[s.orb, s.orbPink]} />
        <View style={[s.orb, s.orbBlue]} />
        <View style={[s.spark, s.sparkLeft]} />
        <View style={[s.spark, s.sparkRight]} />
        <View style={s.floorGlow} />

        <View style={s.topRow}>
          <Pressable style={s.menuButton} onPress={onPressMenu}>
            <Ionicons name="menu" size={30} color="#F8FAFC" />
          </Pressable>

          <View style={s.brandWrap}>
            <Text style={s.bolt}>⚡</Text>
            <View style={s.brandTextBlock}>
              <Text style={[s.brandText, s.brandPink]}>GAME</Text>
              <View style={s.brandBottomRow}>
                <Text style={[s.brandText, s.brandBlue]}>CHANGER</Text>
                <MaterialCommunityIcons
                  name="crown"
                  size={20}
                  color="#FACC15"
                  style={s.crown}
                />
              </View>
            </View>
          </View>

          <View style={s.actionRow}>
            <View style={s.streakPill}>
              <Ionicons name="flame" size={20} color="#FACC15" />
              <Text style={s.streakText}>{streakCount}j</Text>
            </View>

            <Pressable style={s.circleButton} onPress={onPressNotifications}>
              <Ionicons name="notifications-outline" size={24} color="#F8FAFC" />
              <View style={s.badge}>
                <Text style={s.badgeText}>3</Text>
              </View>
            </Pressable>

            <Pressable style={s.avatarWrap} onPress={onPressProfile}>
              <LinearGradient
                colors={['#3B82F6', '#7C3AED', '#0F172A']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={s.avatarCore}
              >
                <Ionicons name="person" size={34} color="#F8FAFC" />
              </LinearGradient>
              <View style={s.onlineDot} />
            </Pressable>
          </View>
        </View>

        <View style={s.hero}>
          <View style={s.controllerCluster}>
            <Text style={s.controllerGlow}>🎮</Text>
          </View>

          <View style={s.centerBlock}>
            <Text style={s.greetingLead}>SALUT</Text>
            <Text style={s.greetingName}>${handle}</Text>
            <Text style={s.motto}>GAING YOUR LIFE</Text>
            <Text style={s.motto}>LIFE VISION FOREVER</Text>
          </View>

          <View style={s.logoCluster}>
            <View style={s.logoRing}>
              <Text style={s.logoWordPink}>GAME</Text>
              <Text style={s.logoWordBlue}>LOGO</Text>
            </View>
          </View>
        </View>

        <View style={s.bottomArc} />
      </LinearGradient>
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: {
    marginHorizontal: -18,
    marginBottom: 24,
  },

  header: {
    minHeight: 365,
    paddingTop: 14,
    paddingHorizontal: 14,
    paddingBottom: 28,
    overflow: 'hidden',
    borderBottomLeftRadius: 180,
    borderBottomRightRadius: 180,
    borderBottomWidth: 3,
    borderColor: '#F472B6',
    shadowColor: '#F472B6',
    shadowOpacity: 0.65,
    shadowRadius: 28,
  },

  orb: {
    position: 'absolute',
    borderRadius: 999,
  },

  orbPink: {
    width: 240,
    height: 240,
    right: -100,
    top: -56,
    backgroundColor: 'rgba(217, 70, 239, 0.18)',
  },

  orbBlue: {
    width: 170,
    height: 170,
    left: -54,
    bottom: 70,
    backgroundColor: 'rgba(34, 211, 238, 0.12)',
  },

  spark: {
    position: 'absolute',
    width: 3,
    borderRadius: 999,
    backgroundColor: '#D946EF',
    shadowColor: '#22D3EE',
    shadowOpacity: 1,
    shadowRadius: 12,
  },

  sparkLeft: {
    height: 60,
    left: 72,
    top: 144,
    transform: [{ rotate: '-42deg' }],
  },

  sparkRight: {
    height: 52,
    right: 58,
    top: 182,
    transform: [{ rotate: '48deg' }],
  },

  floorGlow: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 14,
    height: 44,
    backgroundColor: 'rgba(76, 29, 149, 0.2)',
    borderRadius: 999,
  },

  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },

  menuButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginTop: 14,
    borderWidth: 2,
    borderColor: 'rgba(168, 85, 247, 0.5)',
    backgroundColor: 'rgba(7, 10, 32, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  brandWrap: {
    flex: 1,
    marginLeft: 10,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },

  bolt: {
    fontSize: 62,
    lineHeight: 66,
    color: '#F9A8D4',
    textShadowColor: '#D946EF',
    textShadowRadius: 16,
    marginRight: 6,
  },

  brandTextBlock: {
    marginTop: 4,
  },

  brandText: {
    fontSize: 31,
    lineHeight: 33,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 1.5,
  },

  brandPink: {
    color: '#FF4FD8',
    textShadowColor: '#FF4FD8',
    textShadowRadius: 12,
  },

  brandBlue: {
    color: '#37D9FF',
    textShadowColor: '#37D9FF',
    textShadowRadius: 12,
  },

  brandBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },

  crown: {
    marginTop: 2,
    textShadowColor: '#FACC15',
    textShadowRadius: 12,
  },

  actionRow: {
    alignItems: 'flex-end',
    gap: 8,
    marginTop: 10,
  },

  streakPill: {
    minWidth: 88,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(168, 85, 247, 0.45)',
    backgroundColor: 'rgba(10, 12, 36, 0.94)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  streakText: {
    color: '#FFFFFF',
    fontSize: 20,
    lineHeight: 22,
    fontWeight: '900',
  },

  circleButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: 'rgba(99, 102, 241, 0.26)',
    backgroundColor: 'rgba(7, 10, 32, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  badge: {
    position: 'absolute',
    top: -6,
    right: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FF2600',
    alignItems: 'center',
    justifyContent: 'center',
  },

  badgeText: {
    color: '#FFFFFF',
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '900',
  },

  avatarWrap: {
    width: 78,
    height: 78,
    borderRadius: 39,
    padding: 3,
    marginTop: 2,
    backgroundColor: '#33D6FF',
    shadowColor: '#33D6FF',
    shadowOpacity: 0.9,
    shadowRadius: 16,
  },

  avatarCore: {
    flex: 1,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  onlineDot: {
    position: 'absolute',
    right: 2,
    bottom: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#16FF1A',
    borderWidth: 3,
    borderColor: '#111827',
  },

  hero: {
    marginTop: 22,
    minHeight: 176,
    justifyContent: 'center',
  },

  controllerCluster: {
    position: 'absolute',
    left: 4,
    top: 38,
    width: 76,
    alignItems: 'center',
  },

  controllerGlow: {
    fontSize: 56,
    color: '#FFFFFF',
    textShadowColor: '#22D3EE',
    textShadowRadius: 18,
  },

  centerBlock: {
    alignItems: 'center',
    paddingHorizontal: 56,
  },

  greetingLead: {
    color: '#FF38D0',
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 1.2,
    textShadowColor: '#D946EF',
    textShadowRadius: 16,
  },

  greetingName: {
    marginTop: 2,
    color: '#2FE2FF',
    fontSize: 40,
    lineHeight: 46,
    fontWeight: '900',
    fontStyle: 'italic',
    textShadowColor: '#06B6D4',
    textShadowRadius: 16,
  },

  motto: {
    marginTop: 6,
    color: '#E2E8F0',
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '900',
    fontStyle: 'italic',
    textShadowColor: '#A78BFA',
    textShadowRadius: 12,
    textAlign: 'center',
  },

  logoCluster: {
    position: 'absolute',
    right: 2,
    top: 38,
  },

  logoRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    borderColor: '#F472F9',
    backgroundColor: 'rgba(59, 0, 110, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-6deg' }],
    shadowColor: '#D946EF',
    shadowOpacity: 0.9,
    shadowRadius: 16,
  },

  logoWordPink: {
    color: '#F472F9',
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '900',
    fontStyle: 'italic',
    textShadowColor: '#D946EF',
    textShadowRadius: 10,
  },

  logoWordBlue: {
    color: '#37D9FF',
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '900',
    fontStyle: 'italic',
    textShadowColor: '#22D3EE',
    textShadowRadius: 10,
  },

  bottomArc: {
    position: 'absolute',
    left: -28,
    right: -28,
    bottom: -8,
    height: 88,
    borderTopWidth: 4,
    borderColor: '#FF6BD6',
    borderRadius: 999,
    shadowColor: '#FF6BD6',
    shadowOpacity: 1,
    shadowRadius: 22,
  },
});
