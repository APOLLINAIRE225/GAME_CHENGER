import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Fit, RiveView, useRiveFile } from '@rive-app/react-native';
import * as marketplaceApi from '../../api/marketplace';
import { AppPanel, AppScreen } from '../../components/theme/AppChrome';
import { useWalletStore } from '../../store/walletStore';
import { useAppTheme } from '../../theme/appTheme';
import { MarketplaceLoyaltyStatus } from '../../types';

const SUCCESS_RIVE_ASSET = require('../../../assets/rive/welcome-splash-animation.riv');

export default function MarketplaceCheckoutSuccessScreen({ navigation, route }: any) {
  const theme = useAppTheme();
  const { orderRef, quantity, offer, total, message, paymentMethod, walletBalance } = route.params ?? {};
  const fetchWalletBalance = useWalletStore((s) => s.fetchBalance);
  const [loyalty, setLoyalty] = useState<MarketplaceLoyaltyStatus | null>(null);
  const { riveFile, error } = useRiveFile(SUCCESS_RIVE_ASSET);

  useEffect(() => {
    let mounted = true;
    marketplaceApi
      .getMarketplaceLoyaltyStatus()
      .then(({ data }) => {
        if (!mounted) return;
        setLoyalty(data);
        if (data.newly_granted?.length) {
          fetchWalletBalance().catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [fetchWalletBalance]);

  return (
    <AppScreen>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <AppPanel accent={theme.isDark ? ['#0F2645', '#12345F', '#0B1930'] : ['#E8B794', '#DB8D65', '#C96F46']}>
          <View style={s.heroCenter}>
            <View style={[s.illustration, { backgroundColor: theme.isDark ? '#161D2A' : '#FDF0EA' }]}>
              <View style={[s.glowBlob, s.glowTR, { backgroundColor: theme.isDark ? 'rgba(194,96,64,0.18)' : 'rgba(194,96,64,0.12)' }]} />
              <View style={[s.glowBlob, s.glowBL, { backgroundColor: theme.isDark ? 'rgba(216,138,114,0.12)' : 'rgba(216,138,114,0.1)' }]} />

              {riveFile && !error ? (
                <RiveView
                  file={riveFile}
                  artboardName="Main"
                  stateMachineName="State Machine 1"
                  fit={Fit.Cover}
                  autoPlay
                  style={s.rive}
                />
              ) : (
                <View style={s.fallbackWrap}>
                  <Ionicons name="checkmark" size={34} color={theme.accent} />
                </View>
              )}

              <View
                style={[
                  s.liveBadge,
                  {
                    backgroundColor: theme.isDark ? 'rgba(224,92,42,0.15)' : 'rgba(224,92,42,0.1)',
                    borderColor: theme.isDark ? 'rgba(224,92,42,0.3)' : 'rgba(224,92,42,0.22)',
                  },
                ]}
              >
                <View style={s.liveDot} />
                <Text style={[s.liveText, { color: theme.isDark ? '#FF7A4D' : '#C24A20' }]}>ORDER LIVE</Text>
              </View>

              <View
                style={[
                  s.prizeBadge,
                  {
                    backgroundColor: theme.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(194,96,64,0.08)',
                    borderColor: theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(194,96,64,0.15)',
                  },
                ]}
              >
                <Text style={s.prizeEmoji}>✓</Text>
                <Text style={[s.prizeText, { color: theme.isDark ? '#D88A72' : '#C26040' }]}>CONFIRMED</Text>
              </View>

              <LinearGradient
                colors={
                  theme.isDark
                    ? ['transparent', 'rgba(22,29,42,0.7)', 'rgba(22,29,42,0.97)']
                    : ['transparent', 'rgba(253,240,234,0.7)', 'rgba(253,240,234,0.98)']
                }
                style={s.bottomGradient}
              >
                <View style={s.heroStats}>
                  <HeroStat value={String(quantity || 1)} label="Items" />
                  <View style={[s.statDivider, { backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(194,96,64,0.1)' }]} />
                  <HeroStat value={paymentMethod === 'wallet' ? 'Wallet' : 'External'} label="Mode" />
                  <View style={[s.statDivider, { backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(194,96,64,0.1)' }]} />
                  <HeroStat value="Done" label="Status" />
                </View>
              </LinearGradient>
            </View>
            <Text style={s.title}>Commande enregistree</Text>
            <Text style={s.subtitle}>
              {message || 'La commande a ete transmise directement a la boutique concernee dans The Heartbeat.'}
            </Text>
          </View>
        </AppPanel>

        <AppPanel>
          <Row label="Reference" value={orderRef || 'GC-MKT'} />
          <Row label="Offre" value={offer?.title || 'Marketplace item'} />
          <Row label="Paiement" value={paymentMethod === 'wallet' ? 'Wallet GAME CHANGER' : 'Paiement externe'} />
          <Row label="Quantite" value={String(quantity || 1)} />
          <Row label="Total" value={total ? `${Number(total).toLocaleString()} ${offer?.currency || ''}` : '-'} />
          {paymentMethod === 'wallet' && typeof walletBalance === 'number' ? (
            <Row label="Nouveau solde" value={`${Number(walletBalance).toLocaleString()} XOF`} />
          ) : null}
        </AppPanel>

        {loyalty ? (
          <AppPanel>
            <Text style={[s.loyaltyEyebrow, { color: theme.accent }]}>Fidelite marketplace</Text>
            <Text style={[s.loyaltyTitle, { color: theme.text }]}>{loyalty.eligible_orders} commandes validees</Text>
            {loyalty.newly_granted?.length ? (
              <Text style={s.loyaltyHighlight}>
                Bonus credite: {loyalty.newly_granted.map((reward) => `${reward.reward_amount} ${loyalty.reward_currency}`).join(' + ')}
              </Text>
            ) : null}
            {loyalty.next_reward ? (
              <Text style={[s.loyaltyText, { color: theme.textSoft }]}>
                Prochain palier: {loyalty.next_reward.milestone} commandes pour {loyalty.next_reward.rewardAmount} {loyalty.reward_currency}.
              </Text>
            ) : (
              <Text style={[s.loyaltyText, { color: theme.textSoft }]}>Tous les paliers de lancement ont deja ete debloques.</Text>
            )}
            {loyalty.sync_message ? <Text style={[s.loyaltyHint, { color: theme.textMuted }]}>{loyalty.sync_message}</Text> : null}
          </AppPanel>
        ) : null}

        <Pressable style={[s.primaryButton, { backgroundColor: theme.accent }]} onPress={() => navigation.navigate('ShopHome')}>
          <Text style={s.primaryButtonText}>Retour au marketplace</Text>
        </Pressable>

        <Pressable style={[s.secondaryButton, { backgroundColor: theme.surface, borderColor: theme.border }]} onPress={() => navigation.getParent()?.navigate('Home')}>
          <Text style={[s.secondaryButtonText, { color: theme.text }]}>Retour a l'accueil</Text>
        </Pressable>
      </ScrollView>
    </AppScreen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const theme = useAppTheme();
  return (
    <View style={s.row}>
      <Text style={[s.rowLabel, { color: theme.textMuted }]}>{label}</Text>
      <Text style={[s.rowValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

function HeroStat({ value, label }: { value: string; label: string }) {
  return (
    <View style={s.heroStat}>
      <Text style={s.heroStatValue}>{value}</Text>
      <Text style={s.heroStatLabel}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  content: { paddingTop: 8, paddingBottom: 28 },
  heroCenter: { alignItems: 'center' },
  illustration: {
    width: '100%',
    height: 356,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(194, 96, 64, 0.14)',
    marginBottom: 18,
    position: 'relative',
  },
  rive: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  fallbackWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowBlob: {
    position: 'absolute',
    borderRadius: 999,
    pointerEvents: 'none',
  },
  glowTR: {
    top: -40,
    right: -30,
    width: 180,
    height: 180,
  },
  glowBL: {
    bottom: -40,
    left: -30,
    width: 160,
    height: 160,
  },
  liveBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FF7A4D',
  },
  liveText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  prizeBadge: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  prizeEmoji: { fontSize: 12, fontWeight: '900' },
  prizeText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 16,
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroStat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  heroStatValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#D88A72',
    letterSpacing: 0.2,
  },
  heroStatLabel: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.55)',
  },
  statDivider: {
    width: 1,
    height: 28,
    marginHorizontal: 4,
  },
  title: { color: '#FFFFFF', fontFamily: 'Sora_700Bold', fontSize: 28, marginBottom: 10, textAlign: 'center' },
  subtitle: { color: 'rgba(255,255,255,0.82)', fontFamily: 'HankenGrotesk_500Medium', fontSize: 14, lineHeight: 22, textAlign: 'center', maxWidth: 300 },
  row: { marginBottom: 10 },
  rowLabel: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 12, marginBottom: 4 },
  rowValue: { fontFamily: 'Sora_600SemiBold', fontSize: 15 },
  loyaltyEyebrow: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 6 },
  loyaltyTitle: { fontFamily: 'Sora_600SemiBold', fontSize: 18, marginBottom: 8 },
  loyaltyHighlight: { color: '#10B981', fontFamily: 'HankenGrotesk_700Bold', fontSize: 14, marginBottom: 8 },
  loyaltyText: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 13, lineHeight: 20 },
  loyaltyHint: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 12, lineHeight: 18, marginTop: 8 },
  primaryButton: { borderRadius: 20, paddingVertical: 16, alignItems: 'center', marginBottom: 10 },
  primaryButtonText: { color: '#FFFFFF', fontFamily: 'HankenGrotesk_800ExtraBold', fontSize: 15 },
  secondaryButton: { borderRadius: 20, paddingVertical: 16, alignItems: 'center', borderWidth: 1 },
  secondaryButtonText: { fontFamily: 'HankenGrotesk_800ExtraBold', fontSize: 15 },
});
