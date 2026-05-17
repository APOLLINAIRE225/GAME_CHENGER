import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import * as walletApi from '../../api/wallet';
import { useWalletStore } from '../../store/walletStore';
import { Withdrawal } from '../../types';
import { walletColors, walletStyles } from './walletTheme';

const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente admin',
  approved: 'Paye',
  rejected: 'Rejete',
  cancelled: 'Annule',
};

const STATUS_COLORS: Record<string, string> = {
  pending: '#F59E0B',
  approved: '#10B981',
  rejected: '#EF4444',
  cancelled: '#94A3B8',
};

type TimelineStep = {
  key: string;
  title: string;
  subtitle: string;
  active: boolean;
  done: boolean;
  failed?: boolean;
};

function formatDate(value?: string | null) {
  return value ? new Date(value).toLocaleString('fr-FR') : null;
}

export default function WithdrawalStatusScreen({ navigation, route }: any) {
  const withdrawalId = route.params?.withdrawalId as string;
  const { fetchBalance, fetchWithdrawals, fetchTransactions } = useWalletStore();
  const [withdrawal, setWithdrawal] = useState<Withdrawal | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  const loadWithdrawal = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { data } = await walletApi.getWithdrawal(withdrawalId);
      setWithdrawal(data);
    } catch (error: any) {
      if (!silent) {
        Alert.alert('Erreur', error?.response?.data?.message || 'Impossible de charger le retrait');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [withdrawalId]);

  useEffect(() => {
    loadWithdrawal();
  }, [loadWithdrawal]);

  useEffect(() => {
    if (!withdrawal || withdrawal.status !== 'pending') return;
    const interval = setInterval(() => {
      loadWithdrawal(true);
    }, 12000);
    return () => clearInterval(interval);
  }, [withdrawal, loadWithdrawal]);

  const timeline = useMemo<TimelineStep[]>(() => {
    if (!withdrawal) return [];

    return [
      {
        key: 'created',
        title: 'Demande envoyee',
        subtitle: formatDate(withdrawal.created_at) ?? 'Cree',
        active: withdrawal.status === 'pending',
        done: true,
      },
      {
        key: 'review',
        title: 'Validation admin',
        subtitle: withdrawal.status === 'pending' ? 'En attente de traitement' : 'Traite',
        active: withdrawal.status === 'pending',
        done: ['approved', 'rejected', 'cancelled'].includes(withdrawal.status),
      },
      {
        key: 'final',
        title:
          withdrawal.status === 'approved'
            ? 'Paiement confirme'
            : withdrawal.status === 'rejected'
              ? 'Retrait rejete'
              : withdrawal.status === 'cancelled'
                ? 'Retrait annule'
                : 'Cloture',
        subtitle: formatDate(withdrawal.updated_at) ?? 'En attente',
        active: ['approved', 'rejected', 'cancelled'].includes(withdrawal.status),
        done: withdrawal.status === 'approved',
        failed: ['rejected', 'cancelled'].includes(withdrawal.status),
      },
    ];
  }, [withdrawal]);

  const summaryText = useMemo(() => {
    if (!withdrawal) return '';
    switch (withdrawal.status) {
      case 'pending':
        return "La demande est en file d'attente. Le wallet sera débité seulement quand l'admin validera le retrait.";
      case 'approved':
        return "Le retrait a ete valide. Le paiement externe doit arriver sur le numero indique.";
      case 'rejected':
        return "Le retrait a ete rejete. Aucun debit wallet n'a ete applique.";
      case 'cancelled':
        return "Tu as annule cette demande avant traitement. Aucun debit wallet n'a ete applique.";
      default:
        return 'Suis la progression du retrait ici.';
    }
  }, [withdrawal]);

  async function handleCancel() {
    if (!withdrawal || withdrawal.status !== 'pending') return;
    setActing(true);
    try {
      await walletApi.cancelWithdrawal(withdrawal.id);
      await Promise.allSettled([fetchBalance(), fetchWithdrawals(), fetchTransactions()]);
      await loadWithdrawal();
    } catch (error: any) {
      Alert.alert('Erreur', error?.response?.data?.message || "Impossible d'annuler ce retrait");
    } finally {
      setActing(false);
    }
  }

  async function handleCopy(value?: string | null, label?: string) {
    if (!value) return;
    await Clipboard.setStringAsync(value);
    if (label) {
      Alert.alert('Copié', `${label} copié.`);
    }
  }

  return (
    <SafeAreaView style={walletStyles.screen}>
      <ScrollView
        contentContainerStyle={walletStyles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => loadWithdrawal()} tintColor="#fff" />}
      >
        <TouchableOpacity style={s.backRow} onPress={() => navigation.popToTop()}>
          <Ionicons name="chevron-back" size={20} color={walletColors.textSoft} />
          <Text style={s.backText}>Retour wallet</Text>
        </TouchableOpacity>

        <Text style={walletStyles.title}>Statut du retrait</Text>
        <Text style={walletStyles.subtitle}>
          Le retrait suit une validation manuelle. Tu peux surveiller son avancement ici.
        </Text>

        {!withdrawal ? (
          <View style={s.centerBox}>
            <ActivityIndicator color="#fff" />
          </View>
        ) : (
          <>
            <View style={[walletStyles.panel, s.heroCard]}>
              <Text style={[s.statusLabel, { color: STATUS_COLORS[withdrawal.status] ?? '#F59E0B' }]}>
                {STATUS_LABELS[withdrawal.status] ?? withdrawal.status}
              </Text>
              <Text style={s.amount}>{Number(withdrawal.amount).toLocaleString('fr-FR')} XAF</Text>
              <Text style={s.summary}>{summaryText}</Text>
            </View>

            <View style={[walletStyles.panel, s.infoCard]}>
              <Text style={s.cardTitle}>Details du retrait</Text>
              <Text style={s.meta}>Operateur: {withdrawal.method.toUpperCase()}</Text>
              <Text style={[s.meta, { marginTop: 10 }]}>Numero a crediter</Text>
              <TouchableOpacity style={s.copyRow} onPress={() => handleCopy(withdrawal.payout_number, 'Le numéro')}>
                <Text style={s.copyValue}>{withdrawal.payout_number}</Text>
                <Ionicons name="copy-outline" size={18} color={walletColors.textSoft} />
              </TouchableOpacity>
              <Text style={s.meta}>Cree le: {formatDate(withdrawal.created_at) ?? '-'}</Text>
              {withdrawal.updated_at ? <Text style={s.meta}>Mis a jour: {formatDate(withdrawal.updated_at)}</Text> : null}
              {withdrawal.transaction_ref ? <Text style={s.meta}>Reference externe: {withdrawal.transaction_ref}</Text> : null}
              {withdrawal.admin_note ? <Text style={s.meta}>Note: {withdrawal.admin_note}</Text> : null}
            </View>

            <View style={[walletStyles.panel, s.timelineCard]}>
              <Text style={s.cardTitle}>Progression</Text>
              <View style={s.timeline}>
                {timeline.map((step, index) => {
                  const color = step.failed
                    ? walletColors.red
                    : step.done
                      ? walletColors.green
                      : step.active
                        ? walletColors.orange
                        : '#334155';

                  return (
                    <View key={step.key} style={s.timelineRow}>
                      <View style={s.timelineRail}>
                        <View style={[s.timelineDot, { borderColor: color, backgroundColor: step.done || step.active || step.failed ? color : 'transparent' }]} />
                        {index < timeline.length - 1 ? <View style={[s.timelineLine, { backgroundColor: step.done ? walletColors.green : '#243246' }]} /> : null}
                      </View>
                      <View style={s.timelineContent}>
                        <Text style={s.timelineTitle}>{step.title}</Text>
                        <Text style={s.timelineSubtitle}>{step.subtitle}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          </>
        )}

        <TouchableOpacity style={[walletStyles.button, s.bottomButton]} onPress={() => loadWithdrawal()} disabled={loading || acting}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={walletStyles.buttonText}>Actualiser</Text>}
        </TouchableOpacity>

        {withdrawal?.status === 'pending' ? (
          <TouchableOpacity style={[walletStyles.secondaryButton, s.secondaryAction]} onPress={handleCancel} disabled={acting}>
            <Text style={walletStyles.secondaryButtonText}>{acting ? 'Annulation...' : 'Annuler cette demande'}</Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity style={[walletStyles.secondaryButton, s.secondaryAction]} onPress={() => navigation.navigate('WithdrawalHistory')}>
          <Text style={walletStyles.secondaryButtonText}>Voir l'historique des retraits</Text>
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
  centerBox: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    padding: 20,
    marginTop: 24,
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
    marginBottom: 8,
  },
  amount: {
    color: walletColors.text,
    fontSize: 28,
    fontWeight: '900',
    marginBottom: 14,
  },
  summary: {
    color: walletColors.textSoft,
    fontSize: 14,
    lineHeight: 22,
  },
  infoCard: {
    padding: 18,
    marginTop: 16,
  },
  timelineCard: {
    padding: 18,
    marginTop: 16,
  },
  cardTitle: {
    color: walletColors.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 14,
  },
  meta: {
    color: walletColors.textSoft,
    fontSize: 13,
    lineHeight: 21,
  },
  copyRow: {
    marginTop: 8,
    marginBottom: 8,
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
  timeline: {
    gap: 4,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineRail: {
    width: 18,
    alignItems: 'center',
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    marginTop: 4,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 44,
    marginTop: 4,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 18,
  },
  timelineTitle: {
    color: walletColors.text,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  timelineSubtitle: {
    color: walletColors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  bottomButton: {
    marginTop: 20,
  },
  secondaryAction: {
    marginTop: 12,
  },
});
