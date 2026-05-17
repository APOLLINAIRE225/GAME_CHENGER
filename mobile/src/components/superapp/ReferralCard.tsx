import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../theme/appTheme';

export default function ReferralCard({
  title,
  subtitle,
  onPress,
}: {
  title: string;
  subtitle: string;
  onPress?: () => void;
}) {
  const theme = useAppTheme();
  const cardStyle = theme.isDark
    ? { backgroundColor: theme.surface, borderColor: theme.border }
    : { backgroundColor: 'rgba(255, 248, 244, 0.68)', borderColor: 'rgba(194, 96, 64, 0.14)' };
  const iconStyle = theme.isDark
    ? { backgroundColor: 'rgba(0, 88, 188, 0.1)' }
    : { backgroundColor: 'rgba(194, 96, 64, 0.12)' };
  const rewardColor = theme.isDark ? '#0058BC' : '#A14D34';

  return (
    <Pressable
      style={({ pressed }) => [
        s.card,
        cardStyle,
        pressed && s.pressed,
      ]}
      onPress={onPress}
    >
      <View style={[s.iconWrap, iconStyle]}>
        <Ionicons name="share-social" size={24} color={theme.isDark ? '#0058bc' : '#C26040'} />
      </View>
      <View style={s.body}>
        <Text style={[s.title, { color: theme.text }]} numberOfLines={2}>
          {title}
        </Text>
        <Text style={[s.subtitle, { color: theme.textMuted }]} numberOfLines={3}>
          {subtitle}
        </Text>
      </View>
      <Text style={[s.reward, { color: rewardColor }]} numberOfLines={1}>
        +100 COINS
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 156,
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  body: {
    gap: 2,
    flex: 1,
  },
  title: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 14,
    lineHeight: 18,
  },
  subtitle: {
    fontFamily: 'HankenGrotesk_400Regular',
    fontSize: 12,
    lineHeight: 16,
    marginTop: 6,
  },
  reward: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 12,
    marginTop: 12,
  },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.9 },
});
