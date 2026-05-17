import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as walletApi from '../../api/wallet';
import { useWalletStore } from '../../store/walletStore';
import { walletColors, walletStyles } from './walletTheme';

const OPERATORS = [
  { key: 'mtn', label: 'MTN Money', color: '#F59E0B' },
  { key: 'moov', label: 'MOOV Money', color: '#3B82F6' },
  { key: 'orange', label: 'Orange Money', color: '#F97316' },
] as const;

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000];

export default function WithdrawalAmountScreen({ navigation }: any) {
  const { balance, fetchBalance, fetchWithdrawals } = useWalletStore();
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'mtn' | 'moov' | 'orange'>('mtn');
  const [payoutNumber, setPayoutNumber] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchBalance().catch(() => {});
  }, [fetchBalance]);

  const amountNumber = useMemo(() => Number(amount || 0), [amount]);

  async function handleContinue() {
    if (!payoutNumber.trim()) {
      Alert.alert('Retrait', 'Le numéro à créditer est requis.');
      return;
    }
    if (!Number.isFinite(amountNumber) || amountNumber < 100) {
      Alert.alert('Retrait', 'Le montant minimum est de 100 XAF.');
      return;
    }
    if (amountNumber > balance) {
      Alert.alert('Retrait', 'Le montant dépasse ton solde disponible.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await walletApi.requestWithdrawal({
        amount: amountNumber,
        method,
        payout_number: payoutNumber.trim(),
        note: note.trim() || undefined,
      });
      await Promise.allSettled([fetchBalance(), fetchWithdrawals()]);
      navigation.replace('WithdrawalStatus', { withdrawalId: data.withdrawal.id });
    } catch (error: any) {
      Alert.alert('Erreur', error?.response?.data?.message || 'Impossible de créer la demande de retrait');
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

        <Text style={walletStyles.title}>Retirer</Text>
        <Text style={walletStyles.subtitle}>
          Saisis le montant et le numéro à créditer. Le wallet sera débité uniquement après validation admin.
        </Text>

        <View style={[walletStyles.panel, s.heroCard]}>
          <Text style={s.heroLabel}>Solde retirable</Text>
          <Text style={s.heroValue}>{Number(balance).toLocaleString('fr-FR')} XAF</Text>
          <Text style={s.heroNote}>La demande part en validation. Le débit réel n'arrive qu'au moment de l'approbation admin.</Text>
        </View>

        <Text style={s.sectionLabel}>Montant</Text>
        <TextInput
          style={walletStyles.input}
          placeholder="Ex: 5000"
          placeholderTextColor="#64748B"
          keyboardType="number-pad"
          value={amount}
          onChangeText={setAmount}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.quickRow}>
          {QUICK_AMOUNTS.map((value) => (
            <TouchableOpacity key={value} style={s.quickChip} onPress={() => setAmount(String(value))}>
              <Text style={s.quickText}>{value.toLocaleString('fr-FR')} XAF</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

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
              <Text style={[s.operatorText, method === item.key && { color: item.color }]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.sectionLabel}>Numéro à créditer</Text>
        <TextInput
          style={walletStyles.input}
          placeholder="+2250700000000"
          placeholderTextColor="#64748B"
          keyboardType="phone-pad"
          value={payoutNumber}
          onChangeText={setPayoutNumber}
        />

        <Text style={s.sectionLabel}>Note admin (optionnel)</Text>
        <TextInput
          style={[walletStyles.input, s.noteInput]}
          placeholder="Précision utile pour le paiement"
          placeholderTextColor="#64748B"
          value={note}
          onChangeText={setNote}
          multiline
        />

        <TouchableOpacity style={[walletStyles.button, s.bottomButton]} onPress={handleContinue} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={walletStyles.buttonText}>Confirmer le retrait</Text>}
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
    color: '#F59E0B',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
    marginBottom: 8,
  },
  heroValue: {
    color: walletColors.text,
    fontSize: 28,
    fontWeight: '900',
    marginBottom: 10,
  },
  heroNote: {
    color: walletColors.textSoft,
    fontSize: 13,
    lineHeight: 20,
  },
  sectionLabel: {
    color: walletColors.textSoft,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
    marginTop: 8,
  },
  quickRow: {
    gap: 10,
    paddingTop: 12,
    paddingBottom: 8,
  },
  quickChip: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: walletColors.panel,
    borderWidth: 1,
    borderColor: walletColors.panelBorder,
    justifyContent: 'center',
  },
  quickText: {
    color: walletColors.textSoft,
    fontSize: 13,
    fontWeight: '700',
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
  noteInput: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  bottomButton: {
    marginTop: 24,
  },
});
