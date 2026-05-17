import { useMemo } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppPageHeader, AppPanel, AppScreen } from '../../components/theme/AppChrome';
import { useMarketplaceStore } from '../../store/marketplaceStore';
import { useAppTheme } from '../../theme/appTheme';
import { MarketplaceOffer } from '../../types';

export default function OfferDetailsScreen({ navigation, route }: any) {
  const theme = useAppTheme();
  const snapshot = useMarketplaceStore((s) => s.snapshot);
  const offerId = route.params?.offerId as string | undefined;
  const passedOffer = route.params?.offer as MarketplaceOffer | undefined;

  const offer = useMemo(() => {
    if (passedOffer) return passedOffer;
    return snapshot?.featuredOffers.find((entry) => entry.id === offerId) ?? null;
  }, [offerId, passedOffer, snapshot?.featuredOffers]);

  if (!offer) {
    return (
      <AppScreen>
        <View style={s.centered}>
          <Text style={[s.missingTitle, { color: theme.text }]}>Offre introuvable</Text>
          <Text style={[s.missingText, { color: theme.textSoft }]}>
            Cette offre n'est plus disponible dans le snapshot actuel du marketplace.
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
          eyebrow="Offer details"
          title={offer.title}
          subtitle={offer.store.name}
          onBack={() => navigation.goBack()}
          rightAction={
            <Pressable
              style={[s.iconButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={() =>
                Alert.alert('Saved', 'Le flow favoris sera branche dans la prochaine passe.')
              }
            >
              <Ionicons name="heart-outline" size={18} color={theme.text} />
            </Pressable>
          }
        />

        <AppPanel>
          {offer.imageUrl ? (
            <Image source={{ uri: offer.imageUrl }} style={s.heroImage} resizeMode="cover" />
          ) : (
            <View style={[s.heroFallback, { backgroundColor: theme.accentSoft }]}>
              <Text style={[s.heroFallbackText, { color: theme.accent }]}>
                {offer.store.name.slice(0, 2).toUpperCase()}
              </Text>
            </View>
          )}

          <View style={s.badgeRow}>
            <Chip text={offer.badge} />
            <Chip text={`Stock ${offer.stock}`} muted />
          </View>

          <Text style={[s.price, { color: theme.accent }]}>
            {offer.price.toLocaleString()} {offer.currency}
          </Text>
          <Text style={[s.bodyText, { color: theme.textSoft }]}>
            {offer.subtitle || offer.product.description || 'Aucune description detaillee disponible pour cette offre.'}
          </Text>
        </AppPanel>

        <AppPanel>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Product snapshot</Text>
          <View style={s.infoGrid}>
            <InfoCard label="Produit" value={offer.product.name} />
            <InfoCard label="Unite" value={offer.product.unit} />
            <InfoCard
              label="Prix unitaire"
              value={`${offer.product.unitPrice.toLocaleString()} ${offer.currency}`}
            />
            <InfoCard label="Boutique" value={offer.product.store.name} />
          </View>
        </AppPanel>

        <Pressable
          style={[s.primaryButton, { backgroundColor: theme.accent }]}
          onPress={() => navigation.navigate('MarketplaceCheckout', { offerId: offer.id, offer })}
        >
          <Text style={s.primaryButtonText}>Acheter maintenant</Text>
        </Pressable>
      </ScrollView>
    </AppScreen>
  );
}

function Chip({ text, muted }: { text: string; muted?: boolean }) {
  const theme = useAppTheme();
  return (
    <View
      style={[
        s.chip,
        { backgroundColor: muted ? theme.surface : theme.accentSoft, borderColor: theme.border },
      ]}
    >
      <Text style={[s.chipText, { color: muted ? theme.textSoft : theme.accentText }]}>{text}</Text>
    </View>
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
  heroImage: {
    width: '100%',
    height: 250,
    borderRadius: 22,
    marginBottom: 16,
  },
  heroFallback: {
    width: '100%',
    height: 250,
    borderRadius: 22,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroFallbackText: {
    fontFamily: 'Sora_700Bold',
    fontSize: 44,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 14,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 12,
  },
  price: {
    fontFamily: 'Sora_700Bold',
    fontSize: 24,
    marginBottom: 12,
  },
  bodyText: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 14,
    lineHeight: 22,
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
    fontSize: 15,
  },
  primaryButton: {
    borderRadius: 20,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontFamily: 'HankenGrotesk_800ExtraBold',
    fontSize: 15,
  },
});
