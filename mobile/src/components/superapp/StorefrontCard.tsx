import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { MarketplaceStore } from '../../types';
import { useAppTheme } from '../../theme/appTheme';
import { getStorefrontImage } from '../../lib/storefrontImages';

export default function StorefrontCard({
  store,
  onPress,
}: {
  store: MarketplaceStore;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const isVerified = store.sourceSlug === 'esperanceh20-bingerville';
  const tint = theme.isDark ? 'dark' : 'light';
  const cardStyle = theme.isDark
    ? {
        backgroundColor: 'rgba(24, 28, 35, 0.72)',
        borderColor: 'rgba(239,68,68,0.22)',
      }
    : {
        backgroundColor: 'rgba(255, 247, 242, 0.64)',
        borderColor: 'rgba(194, 96, 64, 0.16)',
      };
  const logoStyle = theme.isDark
    ? { backgroundColor: 'rgba(239,68,68,0.14)' }
    : { backgroundColor: 'rgba(194, 96, 64, 0.10)' };
  const logoTextColor = theme.isDark ? '#F87171' : '#C26040';
  const titleColor = theme.isDark ? '#F8FAFF' : '#181C23';
  const metaColor = theme.isDark ? '#94A3B8' : '#6B7280';
  const badgeStyle = theme.isDark
    ? { backgroundColor: 'rgba(239,68,68,0.12)' }
    : { backgroundColor: 'rgba(194, 96, 64, 0.10)' };
  const badgeTextColor = theme.isDark ? '#FCA5A5' : '#A14D34';
  const shopPillStyle = theme.isDark
    ? { backgroundColor: 'rgba(239,68,68,0.18)' }
    : { backgroundColor: 'rgba(194, 96, 64, 0.14)' };
  const shopPillTextColor = theme.isDark ? '#FCA5A5' : '#A14D34';
  const verifiedColor = theme.isDark ? '#67E8F9' : '#C26040';
  const heroProduct = store.heroProduct;
  const storefrontImage = getStorefrontImage(store.sourceSlug || store.slug);

  return (
    <Pressable style={({ pressed }) => [pressed && s.pressed]} onPress={onPress}>
      <BlurView intensity={theme.isDark ? 22 : 28} tint={tint} style={[s.card, cardStyle]}>
        {storefrontImage ? (
          <Image source={storefrontImage} style={s.heroBanner} resizeMode="cover" />
        ) : (
          <View style={[s.heroFallback, logoStyle]}>
            <Text style={[s.logoText, { color: logoTextColor }]}>
              {store.name.slice(0, 2).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={s.body}>
          <View style={s.topRow}>
            <View style={s.titleRow}>
              <Text style={[s.name, { color: titleColor }]} numberOfLines={1}>
                {store.name}
              </Text>
              {isVerified ? <Ionicons name="checkmark-circle" size={16} color={verifiedColor} /> : null}
            </View>
            <View style={[s.shopPill, shopPillStyle]}>
              <Text style={[s.shopPillText, { color: shopPillTextColor }]}>Shop</Text>
            </View>
          </View>
          <Text style={[s.meta, { color: metaColor }]}>
            {store.address || 'Partner city'} · {store.productCount} produits
          </Text>
          <Text style={[s.productTitle, { color: titleColor }]}>
            {heroProduct?.name || 'Aucun produit public pour le moment'}
          </Text>
          <Text style={[s.productMeta, { color: metaColor }]}>
            {heroProduct
              ? `${heroProduct.unitPrice.toLocaleString()} XOF · ${heroProduct.stockQuantity} en stock`
              : 'Catalogue en preparation'}
          </Text>
          <View style={s.badges}>
            <View style={[s.badge, badgeStyle]}><Text style={[s.badgeText, { color: badgeTextColor }]}>Verified</Text></View>
            <View style={[s.badge, badgeStyle]}><Text style={[s.badgeText, { color: badgeTextColor }]}>Pickup</Text></View>
          </View>
        </View>
      </BlurView>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(239,68,68,0.22)', marginBottom: 12 },
  heroBanner: { width: '100%', height: 188 },
  heroFallback: { width: '100%', height: 188, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#F87171', fontSize: 16, fontWeight: '900' },
  body: { padding: 14 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  name: { color: '#F8FAFF', fontSize: 15, fontWeight: '900', flex: 1 },
  meta: { color: '#94A3B8', fontSize: 12, fontWeight: '700', marginBottom: 8 },
  productTitle: { fontSize: 14, fontWeight: '900', marginBottom: 4 },
  productMeta: { color: '#94A3B8', fontSize: 12, fontWeight: '700', marginBottom: 8 },
  badges: { flexDirection: 'row', gap: 8 },
  badge: { borderRadius: 999, backgroundColor: 'rgba(239,68,68,0.12)', paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { color: '#FCA5A5', fontSize: 10, fontWeight: '800' },
  shopPill: { borderRadius: 999, backgroundColor: 'rgba(239,68,68,0.18)', paddingHorizontal: 10, paddingVertical: 6 },
  shopPillText: { color: '#FCA5A5', fontSize: 11, fontWeight: '900' },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.94 },
});
