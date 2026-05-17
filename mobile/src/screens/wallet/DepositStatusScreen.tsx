import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as depositApi from '../../api/deposit';
import { Deposit } from '../../types';
import { walletColors, walletStyles } from './walletTheme';

const STATUS_LABELS: Record<string, string> = {
  initiated: 'À payer',
  pending_verification: 'Vérification en cours',
  approved: 'Crédité',
  rejected: 'Rejeté',
  cancelled: 'Annulé',
  expired: 'Expiré',
  pending: 'En attente',
};

const STATUS_COLORS: Record<string, string> = {
  initiated: '#60A5FA',
  pending_verification: '#F59E0B',
  approved: '#10B981',
  rejected: '#EF4444',
  cancelled: '#94A3B8',
  expired: '#F97316',
  pending: '#F59E0B',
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

export default function DepositStatusScreen({ navigation, route }: any) {
  const depositId = route.params?.depositId as string;
  const [deposit, setDeposit] = useState<Deposit | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDeposit = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
    }
    try {
      const { data } = await depositApi.getDeposit(depositId);
      setDeposit(data);
    } catch (error: any) {
      if (!silent) {
        Alert.alert('Erreur', error?.response?.data?.message || 'Impossible de charger le dépôt');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [depositId]);

  useEffect(() => {
    loadDeposit();
  }, [loadDeposit]);

  useEffect(() => {
    if (!deposit || !['initiated', 'pending_verification', 'pending'].includes(deposit.status)) {
      return;
    }

    const interval = setInterval(() => {
      loadDeposit(true);
    }, 12000);

    return () => clearInterval(interval);
  }, [deposit, loadDeposit]);

  const timeline = useMemo<TimelineStep[]>(() => {
    if (!deposit) return [];

    const createdLabel = formatDate(deposit.created_at) ?? 'Créé';
    const submittedLabel = formatDate(deposit.submitted_at) ?? 'En attente de signalement';
    const finalLabel = deposit.status === 'approved'
      ? formatDate(deposit.approved_at) ?? 'Crédité'
      : deposit.status === 'rejected'
        ? formatDate(deposit.rejected_at) ?? 'Rejeté'
        : deposit.status === 'cancelled'
          ? 'Annulé par toi'
          : deposit.status === 'expired'
            ? 'Demande expirée'
            : 'En attente';

    return [
      {
        key: 'created',
        title: 'Demande créée',
        subtitle: createdLabel,
        active: deposit.status === 'initiated',
        done: true,
      },
      {
        key: 'submitted',
        title: 'Paiement signalé',
        subtitle: submittedLabel,
        active: deposit.status === 'pending_verification' || deposit.status === 'pending',
        done: Boolean(deposit.submitted_at) || ['approved', 'rejected'].includes(deposit.status),
      },
      {
        key: 'final',
        title:
          deposit.status === 'approved'
            ? 'Wallet crédité'
            : deposit.status === 'rejected'
              ? 'Vérification rejetée'
              : deposit.status === 'cancelled'
                ? 'Demande annulée'
                : deposit.status === 'expired'
                  ? 'Demande expirée'
                  : 'Validation finale',
        subtitle: finalLabel,
        active: ['approved', 'rejected', 'cancelled', 'expired'].includes(deposit.status),
        done: ['approved'].includes(deposit.status),
        failed: ['rejected', 'cancelled', 'expired'].includes(deposit.status),
      },
    ];
  }, [deposit]);

  const summaryText = useMemo(() => {
    if (!deposit) return '';
    switch (deposit.status) {
      case 'initiated':
        return "Ton dépôt est prêt. Effectue le paiement exact puis confirme-le depuis l'écran précédent si nécessaire.";
      case 'pending_verification':
      case 'pending':
        return 'Nous vérifions ton paiement. Le wallet sera crédité automatiquement dès validation.';
      case 'approved':
        return 'Le montant a été validé et crédité sur ton wallet.';
      case 'rejected':
        return 'Le dépôt a été rejeté. Vérifie la référence ou contacte le support si besoin.';
      case 'cancelled':
        return 'Cette demande a été annulée. Tu peux créer un nouveau dépôt quand tu veux.';
      case 'expired':
        return 'Cette demande a expiré. Repars sur une nouvelle demande pour continuer.';
      default:
        return 'Suis la progression du dépôt ici.';
    }
  }, [deposit]);

  return (
    <SafeAreaView style={walletStyles.screen}>
      <ScrollView
        contentContainerStyle={walletStyles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => loadDeposit()} tintColor="#fff" />}
      >
        <TouchableOpacity style={s.backRow} onPress={() => navigation.popToTop()}>
          <Ionicons name="chevron-back" size={20} color={walletColors.textSoft} />
          <Text style={s.backText}>Retour wallet</Text>
        </TouchableOpacity>

        <Text style={walletStyles.title}>Statut du dépôt</Text>
        <Text style={walletStyles.subtitle}>
          Suis la progression en temps réel. Quand le serveur valide, ton wallet est crédité.
        </Text>

        {!deposit ? (
          <View style={s.centerBox}>
            <ActivityIndicator color="#fff" />
          </View>
        ) : (
          <>
            <View style={[walletStyles.panel, s.heroCard]}>
              <Text style={[s.statusLabel, { color: STATUS_COLORS[deposit.status] ?? '#60A5FA' }]}>
                {STATUS_LABELS[deposit.status] ?? deposit.status}
              </Text>
              <Text style={s.amount}>{Number(deposit.amount).toLocaleString()} XAF</Text>
              <Text style={s.summary}>{summaryText}</Text>
            </View>

            <View style={[walletStyles.panel, s.infoCard]}>
              <Text style={s.cardTitle}>Détails du dépôt</Text>
              <Text style={s.meta}>Référence: {deposit.reference ?? '—'}</Text>
              <Text style={s.meta}>Opérateur: {(deposit.channel ?? deposit.method)?.toUpperCase()}</Text>
              <Text style={s.meta}>Créé le: {formatDate(deposit.created_at) ?? '—'}</Text>
              {deposit.submitted_at ? <Text style={s.meta}>Paiement signalé: {formatDate(deposit.submitted_at)}</Text> : null}
              {deposit.approved_at ? <Text style={s.meta}>Approuvé: {formatDate(deposit.approved_at)}</Text> : null}
              {deposit.rejected_at ? <Text style={s.meta}>Rejeté: {formatDate(deposit.rejected_at)}</Text> : null}
              {deposit.recipient_phone ? <Text style={s.meta}>Numéro bénéficiaire: {deposit.recipient_phone}</Text> : null}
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
                        {index < timeline.length - 1 ? (
                          <View style={[s.timelineLine, { backgroundColor: step.done ? walletColors.green : '#243246' }]} />
                        ) : null}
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

        <TouchableOpacity style={[walletStyles.button, s.bottomButton]} onPress={() => loadDeposit()} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={walletStyles.buttonText}>Actualiser</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={[walletStyles.secondaryButton, s.secondaryAction]} onPress={() => navigation.navigate('DepositHistory')}>
          <Text style={walletStyles.secondaryButtonText}>Voir l'historique des dépôts</Text>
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
    marginBottom: 12,
  },
  meta: {
    color: walletColors.textSoft,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 4,
  },
  timeline: {
    marginTop: 6,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 14,
  },
  timelineRail: {
    alignItems: 'center',
    width: 18,
  },
  timelineDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    marginTop: 2,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 34,
    marginVertical: 4,
    borderRadius: 999,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 16,
  },
  timelineTitle: {
    color: walletColors.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  timelineSubtitle: {
    color: walletColors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  bottomButton: {
    marginTop: 24,
  },
  secondaryAction: {
    marginTop: 12,
  },
});
