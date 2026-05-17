import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import * as depositApi from '../../api/deposit';
import { Deposit } from '../../types';
import { walletColors, walletStyles } from './walletTheme';

export default function DepositInstructionsScreen({ navigation, route }: any) {
  const initialDeposit = route.params?.deposit as Deposit;
  const [deposit, setDeposit] = useState<Deposit>(initialDeposit);
  const [payerPhone, setPayerPhone] = useState('');
  const [transactionCode, setTransactionCode] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleCopy(value?: string | null, label?: string) {
    if (!value) return;
    await Clipboard.setStringAsync(value);
    if (label) {
      Alert.alert('Copié', `${label} copié.`);
    }
  }

  async function handleSubmit() {
    setLoading(true);
    try {
      const { data } = await depositApi.submitManualDeposit(deposit.id, {
        payer_phone: payerPhone.trim() || undefined,
        transaction_code: transactionCode.trim() || undefined,
      });
      setDeposit(data.deposit);
      navigation.replace('DepositStatus', { depositId: deposit.id });
    } catch (error: any) {
      Alert.alert('Erreur', error?.response?.data?.message || "Impossible d'envoyer la confirmation");
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel() {
    setLoading(true);
    try {
      await depositApi.cancelDeposit(deposit.id);
      navigation.popToTop();
    } catch (error: any) {
      Alert.alert('Erreur', error?.response?.data?.message || "Impossible d'annuler cette demande");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={walletStyles.screen}>
      <ScrollView contentContainerStyle={walletStyles.content}>
        <TouchableOpacity style={s.backRow} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={20} color={walletColors.textSoft} />
          <Text style={s.backText}>Retour</Text>
        </TouchableOpacity>

        <Text style={walletStyles.title}>Instructions</Text>
        <Text style={walletStyles.subtitle}>
          Envoie le montant exact puis confirme le paiement. Tout est déjà préparé pour toi.
        </Text>

        <View style={[walletStyles.panel, s.card]}>
          <Text style={s.cardLabel}>Montant à payer</Text>
          <Text style={s.amount}>{Number(deposit.amount).toLocaleString()} XAF</Text>

          <Text style={[s.cardLabel, { marginTop: 16 }]}>Numéro destinataire</Text>
          <TouchableOpacity style={s.copyRow} onPress={() => handleCopy(deposit.recipient_phone, 'Le numéro')}>
            <Text style={s.copyValue}>{deposit.recipient_phone ?? '—'}</Text>
            <Ionicons name="copy-outline" size={18} color={walletColors.textSoft} />
          </TouchableOpacity>

          <Text style={[s.cardLabel, { marginTop: 16 }]}>Référence unique</Text>
          <TouchableOpacity style={s.copyRow} onPress={() => handleCopy(deposit.reference, 'La référence')}>
            <Text style={s.copyValue}>{deposit.reference ?? '—'}</Text>
            <Ionicons name="copy-outline" size={18} color={walletColors.textSoft} />
          </TouchableOpacity>
        </View>

        <Text style={s.sectionLabel}>Téléphone payeur (optionnel)</Text>
        <TextInput
          style={walletStyles.input}
          placeholder="+2250700000000"
          placeholderTextColor="#64748B"
          keyboardType="phone-pad"
          value={payerPhone}
          onChangeText={setPayerPhone}
        />

        <Text style={s.sectionLabel}>Code transaction (optionnel)</Text>
        <TextInput
          style={walletStyles.input}
          placeholder="Ex: TXN123456"
          placeholderTextColor="#64748B"
          value={transactionCode}
          onChangeText={setTransactionCode}
          autoCapitalize="characters"
        />

        <TouchableOpacity style={[walletStyles.button, s.primaryAction]} onPress={handleSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={walletStyles.buttonText}>J'ai effectué le paiement</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={walletStyles.secondaryButton} onPress={handleCancel} disabled={loading}>
          <Text style={walletStyles.secondaryButtonText}>Annuler cette demande</Text>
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
  card: {
    padding: 18,
    marginTop: 22,
    marginBottom: 22,
  },
  cardLabel: {
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  amount: {
    color: walletColors.text,
    fontSize: 28,
    fontWeight: '900',
    marginTop: 10,
  },
  copyRow: {
    marginTop: 8,
    minHeight: 54,
    borderRadius: 18,
    backgroundColor: walletColors.panelSoft,
    borderWidth: 1,
    borderColor: walletColors.panelBorder,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  copyValue: {
    color: walletColors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  sectionLabel: {
    color: walletColors.textSoft,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
    marginTop: 8,
  },
  primaryAction: {
    marginTop: 22,
    marginBottom: 12,
  },
});
