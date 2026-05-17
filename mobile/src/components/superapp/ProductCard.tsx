import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { MarketplaceOffer } from '../../types';
import { useAppTheme } from '../../theme/appTheme';

export default function ProductCard({
  offer,
  onPress,
}: {
  offer: MarketplaceOffer;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const isFlash = offer.type === 'flash_deal';
  const cardStyle = theme.isDark
    ? { backgroundColor: theme.surfaceAlt, borderColor: 'transparent' }
    : {
        backgroundColor: 'rgba(255, 248, 244, 0.7)',
        borderColor: 'rgba(194, 96, 64, 0.14)',
      };
  const fallbackColors = theme.isDark ? ['#E0E2ED', '#F1F3FE'] as const : ['#F8FAFC', '#EEF2FF'] as const;
  const fallbackText = theme.isDark ? '#A0AABF' : '#64748B';
  const imageContainerStyle = theme.isDark
    ? { backgroundColor: '#FFFFFF', shadowColor: 'rgba(0,0,0,0.18)' }
    : { backgroundColor: 'rgba(255,255,255,0.48)', shadowColor: 'rgba(194,96,64,0.08)' };

  return (
    <Pressable style={({ pressed }) => [s.wrap, pressed && s.pressed]} onPress={onPress}>
      <View style={[s.card, cardStyle]}>
        <View style={[s.imageContainer, imageContainerStyle]}>
          {offer.imageUrl ? (
            <Image source={{ uri: offer.imageUrl }} style={s.image} resizeMode="cover" />
          ) : (
            <LinearGradient colors={fallbackColors} style={s.imageFallback}>
              <Text style={[s.imageFallbackText, { color: fallbackText }]}>
                {offer.store.name.slice(0, 2).toUpperCase()}
              </Text>
            </LinearGradient>
          )}
          {isFlash && (
            <View style={s.flashBadge}>
              <Text style={s.flashText}>FLASH</Text>
            </View>
          )}
        </View>
        <View style={s.info}>
          <Text style={[s.title, { color: theme.text }]} numberOfLines={1}>{offer.title}</Text>
          <Text style={[s.price, { color: theme.accent }]}>{offer.price.toLocaleString()} {offer.currency}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { 
    width: '48%', // Approx half minus gap
    marginBottom: 16,
  },
  card: { 
    borderRadius: 24, 
    padding: 12, 
    flexDirection: 'column',
    gap: 12,
    borderWidth: 1,
  },
  imageContainer: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 16,
    backgroundColor: '#fff',
    overflow: 'hidden',
    shadowColor: 'rgba(0,0,0,0.05)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
    position: 'relative',
  },
  image: { 
    width: '100%', 
    height: '100%',
  },
  imageFallback: { 
    width: '100%', 
    height: '100%', 
    alignItems: 'center', 
    justifyContent: 'center',
  },
  imageFallbackText: { 
    fontSize: 24, 
    fontFamily: 'Sora_700Bold',
  },
  flashBadge: { 
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#ba1a1a', 
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  flashText: { 
    color: '#ffffff', 
    fontSize: 10, 
    fontFamily: 'HankenGrotesk_700Bold',
  },
  info: {
    gap: 4,
  },
  title: { 
    fontFamily: 'HankenGrotesk_700Bold', 
    fontSize: 14, 
  },
  price: { 
    fontFamily: 'HankenGrotesk_700Bold', 
    fontSize: 14, 
  },
  pressed: { 
    transform: [{ scale: 0.96 }], 
    opacity: 0.9,
  },
});
