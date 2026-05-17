import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../theme/appTheme';

type Props = {
  username?: string;
  streakCount?: number;
  notificationCount?: number;
  balance?: number;
  onPressMenu?: () => void;
  onPressNotifications?: () => void;
  onPressProfile?: () => void;
};

function formatBalance(balance: number) {
  return new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  }).format(balance);
}

export default function SuperHeroHeader({
  username = 'player',
  streakCount = 1,
  notificationCount = 3,
  balance = 0,
  onPressMenu,
  onPressNotifications,
  onPressProfile,
}: Props) {
  const theme = useAppTheme();
  const isDark = theme.isDark;
  const welcomeName = (username.trim() || 'player').toUpperCase();

  const shellColor = isDark ? '#081226' : '#FFF4EC';
  const strokeColor = isDark ? 'rgba(108, 211, 255, 0.24)' : 'rgba(168, 78, 44, 0.12)';
  const glassColor = isDark ? 'rgba(7, 20, 43, 0.72)' : 'rgba(255, 255, 255, 0.72)';
  const chipBorder = isDark ? 'rgba(130, 215, 255, 0.24)' : 'rgba(194, 96, 64, 0.14)';
  const titleColor = isDark ? '#F6FAFF' : '#241712';
  const metaColor = isDark ? '#AFC6E8' : '#6B5D57';
  const badgeColors = isDark
    ? (['#061120', '#0D1E38'] as const)
    : (['#FFF9F4', '#F7E3D4'] as const);
  const accent = isDark ? '#7DE3FF' : '#B85E3C';
  const accentStrong = isDark ? '#F7B733' : '#D26D42';
  const onAccent = isDark ? '#061120' : '#FFFFFF';

  return (
    <View style={s.container}>
      <View style={[s.shell, { backgroundColor: shellColor, borderColor: strokeColor }]}>
        <View style={s.hero}>
          <LinearGradient
            colors={isDark ? ['#07111F', '#0F2748', '#1A5DB3'] : ['#FFF8F2', '#F6D6C7', '#D97A4D']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={isDark ? ['rgba(3,9,20,0.08)', 'rgba(3,9,20,0.48)'] : ['rgba(255,255,255,0.04)', 'rgba(255,246,238,0.4)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={[s.glow, s.glowTop, { backgroundColor: isDark ? 'rgba(125, 227, 255, 0.18)' : 'rgba(235, 130, 61, 0.16)' }]} />
          <View style={[s.glow, s.glowBottom, { backgroundColor: isDark ? 'rgba(247, 183, 51, 0.18)' : 'rgba(194, 96, 64, 0.12)' }]} />

          <View style={s.topBar}>
            <Pressable
              style={[s.iconButton, { backgroundColor: glassColor, borderColor: chipBorder }]}
              onPress={onPressMenu}
            >
              <Ionicons name="grid-outline" size={20} color={titleColor} />
            </Pressable>

            <View style={s.brandBlock}>
              <Text style={[s.brandKicker, { color: metaColor }]}>Super App</Text>
              <Text style={[s.brandTitle, { color: titleColor }]}>Game Changer</Text>
            </View>

            <View style={s.topActions}>
              <Pressable
                style={[s.notificationButton, { backgroundColor: glassColor, borderColor: chipBorder }]}
                onPress={onPressNotifications}
              >
                <Ionicons name="notifications-outline" size={19} color={titleColor} />
                {notificationCount > 0 ? (
                  <View style={[s.notificationBadge, { backgroundColor: accentStrong }]}>
                    <Text style={[s.notificationBadgeText, { color: onAccent }]}>
                      {Math.min(notificationCount, 9)}
                    </Text>
                  </View>
                ) : null}
              </Pressable>

              <Pressable style={s.avatarButton} onPress={onPressProfile}>
                <LinearGradient
                  colors={isDark ? ['#7DE3FF', '#3277FF'] : ['#D97A4D', '#A84E2C']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={s.avatarCore}
                >
                  <Ionicons name="person" size={18} color="#FFFFFF" />
                </LinearGradient>
                <View style={[s.onlineDot, { borderColor: shellColor }]} />
              </Pressable>
            </View>
          </View>

          <View style={s.heroBody}>
            <View style={s.copyBlock}>
              <View style={[s.livePill, { backgroundColor: glassColor, borderColor: chipBorder }]}>
                <View style={[s.liveDot, { backgroundColor: accentStrong }]} />
                <Text style={[s.livePillText, { color: titleColor }]}>Live home</Text>
              </View>

              <Text style={[s.welcomeText, { color: metaColor }]}>Salut,</Text>
              <Text style={[s.nameText, { color: titleColor }]} numberOfLines={1}>
                {welcomeName}
              </Text>
              <Text style={[s.tagline, { color: metaColor }]}>
                Lance une partie, suis ton wallet et garde ton rythme de victoire.
              </Text>
            </View>

            <View style={[s.scoreCard, { backgroundColor: glassColor, borderColor: chipBorder }]}>
              <Text style={[s.scoreLabel, { color: metaColor }]}>Momentum</Text>
              <Text style={[s.scoreValue, { color: titleColor }]}>{Math.max(streakCount, 1)} jours</Text>

              <View style={s.metricRow}>
                <View style={[s.metricChip, { backgroundColor: badgeColors[0], borderColor: chipBorder }]}>
                  <Text style={[s.metricChipLabel, { color: metaColor }]}>Streak</Text>
                  <Text style={[s.metricChipValue, { color: accentStrong }]}>{Math.max(streakCount, 1)}d</Text>
                </View>

                <View style={[s.metricChip, { backgroundColor: badgeColors[1], borderColor: chipBorder }]}>
                  <Text style={[s.metricChipLabel, { color: metaColor }]}>Wallet</Text>
                  <Text style={[s.metricChipValue, { color: accent }]}>{formatBalance(balance)} XAF</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={s.footerStrip}>
            <View style={[s.footerBadge, { backgroundColor: glassColor, borderColor: chipBorder }]}>
              <Ionicons name="flash" size={14} color={accentStrong} />
              <Text style={[s.footerBadgeText, { color: titleColor }]}>Quick play ready</Text>
            </View>
            <View style={[s.footerBadge, { backgroundColor: glassColor, borderColor: chipBorder }]}>
              <Ionicons name="wallet-outline" size={14} color={accent} />
              <Text style={[s.footerBadgeText, { color: titleColor }]}>Wallet sync</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    marginBottom: 14,
  },
  shell: {
    borderRadius: 34,
    borderWidth: 1,
    padding: 8,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: 8,
    overflow: 'hidden',
  },
  hero: {
    borderRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  glow: {
    position: 'absolute',
    borderRadius: 999,
  },
  glowTop: {
    width: 180,
    height: 180,
    top: -56,
    right: -32,
  },
  glowBottom: {
    width: 160,
    height: 160,
    bottom: -72,
    left: -40,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBlock: {
    flex: 1,
    paddingHorizontal: 14,
  },
  brandKicker: {
    fontFamily: 'HankenGrotesk_600SemiBold',
    fontSize: 12,
    marginBottom: 2,
  },
  brandTitle: {
    fontFamily: 'Sora_700Bold',
    fontSize: 18,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  notificationButton: {
    width: 42,
    height: 42,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationBadgeText: {
    fontFamily: 'HankenGrotesk_800ExtraBold',
    fontSize: 10,
  },
  avatarButton: {
    position: 'relative',
  },
  avatarCore: {
    width: 42,
    height: 42,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineDot: {
    position: 'absolute',
    width: 11,
    height: 11,
    borderRadius: 999,
    backgroundColor: '#22C55E',
    right: -1,
    bottom: -1,
    borderWidth: 2,
  },
  heroBody: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'stretch',
  },
  copyBlock: {
    flex: 1.15,
    justifyContent: 'space-between',
  },
  livePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 14,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
  },
  livePillText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 12,
  },
  welcomeText: {
    fontFamily: 'HankenGrotesk_600SemiBold',
    fontSize: 16,
    marginBottom: 4,
  },
  nameText: {
    fontFamily: 'Sora_800ExtraBold',
    fontSize: 28,
    marginBottom: 8,
  },
  tagline: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 13,
    lineHeight: 19,
    maxWidth: 250,
  },
  scoreCard: {
    flex: 0.92,
    minHeight: 148,
    borderRadius: 24,
    borderWidth: 1,
    padding: 14,
    justifyContent: 'space-between',
  },
  scoreLabel: {
    fontFamily: 'HankenGrotesk_600SemiBold',
    fontSize: 12,
  },
  scoreValue: {
    fontFamily: 'Sora_700Bold',
    fontSize: 22,
    marginTop: 2,
  },
  metricRow: {
    gap: 10,
  },
  metricChip: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  metricChipLabel: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 11,
    marginBottom: 2,
  },
  metricChipValue: {
    fontFamily: 'Sora_700Bold',
    fontSize: 13,
  },
  footerStrip: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  footerBadge: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  footerBadgeText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 12,
  },
});
