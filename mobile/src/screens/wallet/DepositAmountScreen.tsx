import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as depositApi from '../../api/deposit';
import { TournamentLevel } from '../../types';
import { walletColors, walletStyles } from './walletTheme';

const OPERATORS = [
  { key: 'mtn', label: 'MTN Money', color: '#F59E0B' },
  { key: 'moov', label: 'MOOV Money', color: '#3B82F6' },
  { key: 'orange', label: 'Orange Money', color: '#F97316' },
] as const;

const TIERS: { key: TournamentLevel; amount: number; gain: string }[] = [
  { key: 'V1', amount: 500, gain: '2 500' },
  { key: 'V2', amount: 2000, gain: '10 000' },
  { key: 'V3', amount: 5000, gain: '25 000' },
  { key: 'V4', amount: 10000, gain: '60 000' },
];

export default function DepositAmountScreen({ navigation }: any) {
  const [tier, setTier] = useState<TournamentLevel>('V1');
  const [method, setMethod] = useState<'mtn' | 'moov' | 'orange'>('mtn');
  const [loading, setLoading] = useState(false);

  async function handleContinue() {
    const selectedTier = TIERS.find((item) => item.key === tier);
    if (!selectedTier) return;

    setLoading(true);
    try {
      const { data } = await depositApi.createDeposit({
        amount: selectedTier.amount,
        method,
        tier,
        provider: 'manual',
      });
      navigation.replace('DepositInstructions', {
        deposit: data.deposit,
      });
    } catch (error: any) {
      Alert.alert('Erreur', error?.response?.data?.message || "Impossible de créer la demande");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={walletStyles.screen}>
      <ScrollView contentContainerStyle={walletStyles.content}>
        <TouchableOpacity style={s.backRow} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={20} color={walletColors.textSoft} />
          <Text style={s.backText}>Retour wallet</Text>
        </TouchableOpacity>

        <Text style={walletStyles.title}>Déposer</Text>
        <Text style={walletStyles.subtitle}>
          Choisis un niveau, puis on te donne directement les instructions de paiement.
        </Text>

        <View style={[walletStyles.panel, s.heroCard]}>
          <Text style={s.heroLabel}>Validation manuelle, expérience guidée</Text>
          <Text style={s.heroValue}>Montant exact, numéro exact, référence unique.</Text>
        </View>

        <Text style={s.sectionLabel}>Choisir un niveau</Text>
        <View style={s.tierList}>
          {TIERS.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={[s.tierCard, tier === item.key && s.tierCardActive]}
              onPress={() => setTier(item.key)}
            >
              <View>
                <Text style={[s.tierTitle, tier === item.key && s.tierTitleActive]}>{item.key}</Text>
                <Text style={s.tierAmount}>{item.amount.toLocaleString()} XAF</Text>
              </View>
              <Text style={s.tierGain}>Gain visé: {item.gain} XAF</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.sectionLabel}>Opérateur</Text>
        <View style={s.operatorList}>
          {OPERATORS.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={[
                s.operatorCard,
                method === item.key && { borderColor: item.color, backgroundColor: `${item.color}1F` },
              ]}
              onPress={() => setMethod(item.key)}
            >
              <Text style={[s.operatorText, method === item.key && { color: item.color }]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={[walletStyles.button, s.bottomButton]} onPress={handleContinue} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={walletStyles.buttonText}>Continuer</Text>}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  backText: {
    color: walletColors.textSoft,
    fontSize: 14,
    fontWeight: '600',
  },
  heroCard: {
    padding: 18,
    marginTop: 22,
    marginBottom: 24,
  },
  heroLabel: {
    color: '#60A5FA',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
    marginBottom: 8,
  },
  heroValue: {
    color: walletColors.text,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
  },
  sectionLabel: {
    color: walletColors.textSoft,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  tierList: {
    gap: 12,
    marginBottom: 24,
  },
  tierCard: {
    backgroundColor: walletColors.panel,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: walletColors.panelBorder,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tierCardActive: {
    borderColor: walletColors.blue,
    backgroundColor: '#13233D',
  },
  tierTitle: {
    color: walletColors.textSoft,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  tierTitleActive: {
    color: '#93C5FD',
  },
  tierAmount: {
    color: walletColors.text,
    fontSize: 20,
    fontWeight: '900',
  },
  tierGain: {
    color: walletColors.textMuted,
    fontSize: 12,
    maxWidth: 92,
    textAlign: 'right',
  },
  operatorList: {
    gap: 10,
  },
  operatorCard: {
    minHeight: 54,
    backgroundColor: walletColors.panel,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: walletColors.panelBorder,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  operatorText: {
    color: walletColors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  bottomButton: {
    marginTop: 28,
  },
});
