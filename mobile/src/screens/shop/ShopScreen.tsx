import { useEffect } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import StorefrontCard from '../../components/superapp/StorefrontCard';
import { AppPageHeader, AppPanel, AppScreen } from '../../components/theme/AppChrome';
import { getApiErrorMessage } from '../../api/client';
import { useMarketplaceStore } from '../../store/marketplaceStore';
import { useAppTheme } from '../../theme/appTheme';

export default function ShopScreen({ navigation }: any) {
  const theme = useAppTheme();
  const snapshot = useMarketplaceStore((s) => s.snapshot);
  const loading = useMarketplaceStore((s) => s.loading);
  const fetchSnapshot = useMarketplaceStore((s) => s.fetchSnapshot);

  useEffect(() => {
    fetchSnapshot().catch((error) => {
      Alert.alert('Shop', getApiErrorMessage(error, 'Chargement de la boutique impossible.'));
    });
  }, [fetchSnapshot]);

  return (
    <AppScreen>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <AppPageHeader
          eyebrow="Marketplace"
          title="Rewards marketplace"
          subtitle="Offres, boutiques partenaires et suivi commande avec un langage visuel commun au reste de l'app."
        />

        <AppPanel accent={theme.isDark ? ['#0D2545', '#11325C', '#0A1730'] : ['#E58C61', '#D9754D', '#BF5C3D']}>
          <View style={s.heroRow}>
            <View style={s.heroCopy}>
              <Text style={s.heroEyebrow}>Orders</Text>
              <Text style={s.heroTitle}>Suis tes commandes marketplace depuis un seul point.</Text>
              <Text style={s.heroBody}>
                Consulte les commandes envoyees aux boutiques, leur statut et les prochaines actions utiles.
              </Text>
            </View>

            <Pressable style={s.heroAction} onPress={() => navigation.navigate('MarketplaceOrders')}>
              <Text style={s.heroActionLabel}>Open</Text>
              <Text style={s.heroActionValue}>Mes commandes</Text>
            </Pressable>
          </View>
        </AppPanel>

        <AppPanel>
          <SectionTitle title="Partner storefronts" meta={`${snapshot?.stores?.length ?? 0} stores`} />
          <View style={s.storeList}>
            {(snapshot?.stores ?? []).map((store) => (
              <StorefrontCard
                key={store.id}
                store={store}
                onPress={() =>
                  navigation.navigate('StoreDetails', { storeId: store.id, store })
                }
              />
            ))}
            {loading ? (
              <Text style={[s.emptyText, { color: theme.textMuted }]}>Chargement des storefronts...</Text>
            ) : null}
            {!loading && (snapshot?.stores?.length ?? 0) === 0 ? (
              <Text style={[s.emptyText, { color: theme.textMuted }]}>Aucune boutique connectee.</Text>
            ) : null}
          </View>
        </AppPanel>
      </ScrollView>
    </AppScreen>
  );
}

function SectionTitle({ title, meta }: { title: string; meta: string }) {
  const theme = useAppTheme();
  return (
    <View style={s.sectionHead}>
      <Text style={[s.sectionTitle, { color: theme.text }]}>{title}</Text>
      <Text style={[s.sectionMeta, { color: theme.accent }]}>{meta.toUpperCase()}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  content: {
    paddingBottom: 36,
  },
  heroRow: {
    flexDirection: 'row',
    gap: 12,
  },
  heroCopy: {
    flex: 1,
  },
  heroEyebrow: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
    letterSpacing: 1.2,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontFamily: 'Sora_700Bold',
    fontSize: 22,
    lineHeight: 29,
    marginBottom: 8,
  },
  heroBody: {
    color: 'rgba(255,255,255,0.82)',
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 13,
    lineHeight: 20,
  },
  heroAction: {
    width: 122,
    borderRadius: 20,
    padding: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    justifyContent: 'space-between',
  },
  heroActionLabel: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
  },
  heroActionValue: {
    color: '#FFFFFF',
    fontFamily: 'Sora_700Bold',
    fontSize: 17,
    lineHeight: 22,
  },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 20,
    flex: 1,
  },
  sectionMeta: {
    fontFamily: 'HankenGrotesk_800ExtraBold',
    fontSize: 11,
    letterSpacing: 1,
  },
  storeList: {
    marginTop: 2,
  },
  emptyText: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 13,
  },
});
