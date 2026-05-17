import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../theme/appTheme';

export default function MissionCard({
  title,
  reward,
  onPress,
}: {
  title: string;
  reward: string;
  onPress?: () => void;
}) {
  const theme = useAppTheme();
  const cardStyle = theme.isDark
    ? { backgroundColor: theme.surface, borderColor: theme.border }
    : { backgroundColor: 'rgba(255, 248, 244, 0.68)', borderColor: 'rgba(194, 96, 64, 0.14)' };

  return (
    <Pressable
      style={({ pressed }) => [
        s.card,
        cardStyle,
        pressed && s.pressed,
      ]}
      onPress={onPress}
    >
      <View style={[s.iconWrap, { backgroundColor: theme.accentSoft }]}>
        <Ionicons name="play-circle" size={24} color={theme.accent} />
      </View>
      <View style={s.body}>
        <Text style={[s.title, { color: theme.text }]} numberOfLines={2}>
          {title}
        </Text>
        <Text style={[s.subtitle, { color: theme.textMuted }]} numberOfLines={2}>
          Earn by discovering new gear
        </Text>
      </View>
      <Text style={[s.reward, { color: theme.accent }]} numberOfLines={1}>
        {reward}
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
