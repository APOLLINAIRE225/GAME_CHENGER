import { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as marketplaceApi from '../../api/marketplace';
import { getApiErrorMessage } from '../../api/client';
import MarketplaceSection from '../../components/superapp/MarketplaceSection';
import { AppPageHeader, AppPanel, AppScreen } from '../../components/theme/AppChrome';
import { getStorefrontImage } from '../../lib/storefrontImages';
import { useMarketplaceStore } from '../../store/marketplaceStore';
import { useAppTheme } from '../../theme/appTheme';
import { MarketplaceOffer, MarketplaceStore, MarketplaceStoreDetails } from '../../types';

export default function StoreDetailsScreen({ navigation, route }: any) {
  const theme = useAppTheme();
  const snapshot = useMarketplaceStore((s) => s.snapshot);
  const storeId = route.params?.storeId as string | undefined;
  const passedStore = route.params?.store as MarketplaceStore | undefined;
  const [storeDetails, setStoreDetails] = useState<MarketplaceStoreDetails | null>(null);
  const [loading, setLoading] = useState(false);

  const store = useMemo(() => {
    if (passedStore) return passedStore;
    return snapshot?.stores.find((entry) => entry.id === storeId) ?? null;
  }, [passedStore, snapshot?.stores, storeId]);

  useEffect(() => {
    if (!store?.slug) {
      setStoreDetails(null);
      return;
    }

    let cancelled = false;
    setLoading(true);

    marketplaceApi
      .getMarketplaceStore(store.slug)
      .then(({ data }) => {
        if (!cancelled) setStoreDetails(data);
      })
      .catch((error) => {
        if (!cancelled) {
          setStoreDetails(null);
          Alert.alert('Boutique', getApiErrorMessage(error, 'Chargement des produits impossible.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [store?.slug]);

  const storeOffers = useMemo<MarketplaceOffer[]>(() => {
    if (!store || !storeDetails) return [];

    return storeDetails.products.map((product, index) => ({
      id: `${store.id}:${product.id}`,
      type: index === 0 ? 'flash_deal' : product.stockQuantity <= 3 ? 'low_stock' : 'featured_product',
      badge: index === 0 ? 'Flash Deal' : product.stockQuantity <= 3 ? 'Stock limite' : 'Produit boutique',
      title: product.name,
      subtitle: store.name,
      price: product.unitPrice,
      currency: 'XOF',
      stock: product.stockQuantity,
      imageUrl: product.imageUrl ?? null,
      store: {
        id: store.id,
        name: store.name,
        slug: store.slug,
      },
      product,
    }));
  }, [store, storeDetails]);

  const storefrontImage = getStorefrontImage(store?.sourceSlug || store?.slug);

  if (!store) {
    return (
      <AppScreen>
        <View style={s.centered}>
          <Text style={[s.missingTitle, { color: theme.text }]}>Boutique introuvable</Text>
          <Text style={[s.missingText, { color: theme.textSoft }]}>
            Cette boutique n'est plus presente dans le snapshot marketplace actuel.
          </Text>
          <Pressable style={[s.backButton, { backgroundColor: theme.surface }]} onPress={() => navigation.goBack()}>
            <Text style={[s.backButtonText, { color: theme.text }]}>Retour</Text>
          </Pressable>
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <AppPageHeader
          eyebrow="Store details"
          title={store.name}
          subtitle={store.address || 'Adresse partenaire non renseignee'}
          onBack={() => navigation.goBack()}
          rightAction={
            <Pressable
              style={[s.iconButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={() =>
                Alert.alert('Store', "Les actions boutique avancees arrivent a l'etape suivante.")
              }
            >
              <Ionicons name="ellipsis-horizontal" size={18} color={theme.text} />
            </Pressable>
          }
        />

        <AppPanel accent={theme.isDark ? ['#0D2545', '#12335C', '#0A1730'] : ['#F3C9AF', '#E7A786', '#D97A4D']}>
          <View style={s.heroCard}>
            {storefrontImage ? (
              <Image source={storefrontImage} style={s.heroBanner} resizeMode="cover" />
            ) : (
              <View style={s.heroFallback}>
                <Text style={s.logoText}>{store.name.slice(0, 2).toUpperCase()}</Text>
              </View>
            )}

            <View style={s.heroBody}>
              <Text style={s.heroMeta}>{store.productCount} produits disponibles</Text>
              <Text style={s.heroBodyText}>
                {store.heroProduct?.description ||
                  `${store.name} fait partie des boutiques partenaires disponibles dans le marketplace GAME CHANGER.`}
              </Text>
            </View>
          </View>
        </AppPanel>

        <AppPanel>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Store identity</Text>
          <View style={s.infoGrid}>
            <InfoCard label="Code" value={store.code || 'N/A'} />
            <InfoCard label="Slug" value={store.slug} />
            <InfoCard label="Source" value={store.sourceSlug || 'Marketplace'} />
          </View>
        </AppPanel>

        <AppPanel>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Offers from this store</Text>
          <MarketplaceSection
            offers={storeOffers}
            loading={loading}
            emptyText="Aucune offre liee a cette boutique pour le moment."
            onPressOffer={(offer) =>
              navigation.navigate('OfferDetails', { offerId: offer.id, offer })
            }
          />
        </AppPanel>
      </ScrollView>
    </AppScreen>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  const theme = useAppTheme();
  return (
    <View style={[s.infoCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[s.infoLabel, { color: theme.textMuted }]}>{label}</Text>
      <Text style={[s.infoValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  content: {
    paddingBottom: 36,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  missingTitle: {
    fontFamily: 'Sora_700Bold',
    fontSize: 22,
    marginBottom: 10,
  },
  missingText: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 18,
  },
  backButton: {
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  backButtonText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 14,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    gap: 14,
  },
  heroBanner: {
    width: '100%',
    height: 240,
    borderRadius: 24,
  },
  heroFallback: {
    width: '100%',
    height: 240,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: '#FFFFFF',
    fontFamily: 'Sora_700Bold',
    fontSize: 24,
  },
  heroBody: {
    flex: 1,
  },
  heroMeta: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 12,
    marginBottom: 8,
  },
  heroBodyText: {
    color: '#FFFFFF',
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 14,
    lineHeight: 21,
  },
  sectionTitle: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 18,
    marginBottom: 12,
  },
  infoGrid: {
    gap: 10,
  },
  infoCard: {
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
  },
  infoLabel: {
    fontFamily: 'HankenGrotesk_600SemiBold',
    fontSize: 12,
    marginBottom: 6,
  },
  infoValue: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 14,
  },
});
