import { LinearGradient } from 'expo-linear-gradient';
import { ImageSourcePropType, ImageBackground, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../theme/appTheme';

export default function QuickPlayCard({
  title,
  subtitle,
  cta, // Not used in new design, but kept for compatibility
  colors,
  image,
  onPress,
}: {
  title: string;
  subtitle: string;
  cta: string;
  colors: readonly [string, string, ...string[]];
  image?: ImageSourcePropType;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  // Determine if it's arcade or chance based on title to map to new design
  const isArcade = title.includes('Magic');
  
  const categoryBg = isArcade ? '#00f1fe' : '#e2dfff'; // secondary-container vs tertiary-fixed
  const categoryColor = isArcade ? '#006a70' : '#0c006a'; // on-secondary-container vs on-tertiary-fixed
  const categoryText = isArcade ? 'ARCADE' : 'CHANCE';
  
  const gradientColors = isArcade 
    ? ['transparent', 'rgba(0, 88, 188, 0.8)'] // from-transparent to-primary/80
    : ['transparent', 'rgba(76, 74, 202, 0.8)']; // from-transparent to-tertiary/80
  const cardBorder = theme.isDark ? 'transparent' : 'rgba(15,23,42,0.08)';

  return (
    <Pressable style={({ pressed }) => [s.wrap, pressed && s.pressed]} onPress={onPress}>
      <View style={[s.card, { borderColor: cardBorder }]}>
        {image ? (
          <ImageBackground source={image} style={StyleSheet.absoluteFill} imageStyle={s.bgImage} resizeMode="cover">
            <LinearGradient
              colors={gradientColors as any}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
            />
          </ImageBackground>
        ) : (
          <LinearGradient colors={colors} style={StyleSheet.absoluteFill} />
        )}
        
        <View style={s.bottom}>
          <View style={[s.badge, { backgroundColor: categoryBg }]}>
            <Text style={[s.badgeText, { color: categoryColor }]}>{categoryText}</Text>
          </View>
          <Text style={s.title}>{title}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { 
    flex: 1,
  },
  card: {
    height: 180,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: 'rgba(0,0,0,0.1)',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 1,
    shadowRadius: 15,
    elevation: 8,
    position: 'relative',
    backgroundColor: '#fff',
    borderWidth: 1,
  },
  bgImage: {
    borderRadius: 24,
  },
  bottom: {
    position: 'absolute',
    bottom: 16,
    left: 16,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    marginBottom: 4,
  },
  badgeText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 10,
    letterSpacing: 0.5,
  },
  title: {
    fontFamily: 'Sora_600SemiBold',
    color: '#FFFFFF',
    fontSize: 20,
  },
  pressed: { 
    transform: [{ scale: 0.96 }], 
    opacity: 0.9 
  },
});
