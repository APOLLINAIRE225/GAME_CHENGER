import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { MarketplaceOffer } from '../../types';
import ProductCard from './ProductCard';
import { useAppTheme } from '../../theme/appTheme';

const CATEGORIES = ['Featured', 'Drinks', 'Digital', 'Flash Deals', 'Nearby'] as const;

export default function MarketplaceSection({
  offers,
  loading,
  emptyText,
  onPressOffer,
}: {
  offers: MarketplaceOffer[];
  loading?: boolean;
  emptyText: string;
  onPressOffer: (offer: MarketplaceOffer) => void;
}) {
  const theme = useAppTheme();
  const [activeCategory, setActiveCategory] = useState<(typeof CATEGORIES)[number]>('Featured');

  const filtered = useMemo(() => {
    if (activeCategory === 'Featured') return offers;
    if (activeCategory === 'Flash Deals') return offers.filter((offer) => offer.type === 'flash_deal');
    if (activeCategory === 'Drinks') return offers.filter((offer) => /bb|drink|jus|vin|canette|bottle|boisson/i.test(offer.title));
    if (activeCategory === 'Digital') return offers.filter((offer) => /coupon|voucher|digital|code/i.test(offer.title));
    return offers;
  }, [activeCategory, offers]);

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.categoryRow}>
        {CATEGORIES.map((category) => {
          const selected = activeCategory === category;
          return (
            <Pressable 
              key={category} 
              style={[
                s.categoryPill, 
                { backgroundColor: selected ? theme.accentSoft : 'transparent', borderColor: selected ? theme.accent : theme.border }
              ]} 
              onPress={() => setActiveCategory(category)}
            >
              <Text style={[
                s.categoryText, 
                { color: selected ? theme.accentText : theme.textMuted }
              ]}>{category}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading ? (
        <View style={s.productsGrid}>
          {Array.from({ length: 4 }).map((_, index) => <View key={index} style={[s.skeletonCard, { backgroundColor: theme.surfaceAlt }]} />)}
        </View>
      ) : filtered.length > 0 ? (
        <View style={s.productsGrid}>
          {filtered.map((offer) => <ProductCard key={offer.id} offer={offer} onPress={() => onPressOffer(offer)} />)}
        </View>
      ) : (
        <Text style={[s.emptyText, { color: theme.textMuted }]}>{emptyText}</Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  categoryRow: { 
    gap: 8, 
    paddingBottom: 16,
  },
  categoryPill: { 
    borderRadius: 999, 
    paddingHorizontal: 16, 
    paddingVertical: 8,
    borderWidth: 1,
  },
  categoryText: { 
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 13, 
    letterSpacing: 0.5,
  },
  productsGrid: { 
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  skeletonCard: { 
    width: '48%', 
    height: 200, 
    borderRadius: 24, 
    marginBottom: 16,
  },
  emptyText: { 
    fontFamily: 'HankenGrotesk_400Regular',
    fontSize: 14, 
    lineHeight: 22, 
  },
});
