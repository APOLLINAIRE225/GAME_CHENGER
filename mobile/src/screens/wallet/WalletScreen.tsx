import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as depositApi from '../../api/deposit';
import { AppPageHeader, AppPanel, AppScreen } from '../../components/theme/AppChrome';
import { useWalletStore } from '../../store/walletStore';
import { useAppTheme } from '../../theme/appTheme';
import { Deposit, WalletTransaction, Withdrawal } from '../../types';

const STATUS_STYLE: Record<string, { color: string; bg: string; label: string }> = {
  initiated: { color: '#60A5FA', bg: 'rgba(96,165,250,0.12)', label: 'A payer' },
  pending: { color: '#F59E0B', bg: 'rgba(245,158,11,0.12)', label: 'En attente' },
  pending_verification: { color: '#F59E0B', bg: 'rgba(245,158,11,0.12)', label: 'Verification' },
  approved: { color: '#10B981', bg: 'rgba(16,185,129,0.12)', label: 'Approuve' },
  rejected: { color: '#EF4444', bg: 'rgba(239,68,68,0.12)', label: 'Rejete' },
  cancelled: { color: '#94A3B8', bg: 'rgba(148,163,184,0.12)', label: 'Annule' },
  expired: { color: '#F97316', bg: 'rgba(249,115,22,0.12)', label: 'Expire' },
};

const TX_COLORS: Record<string, string> = {
  deposit: '#22C55E',
  deposit_approved: '#22C55E',
  deposit_cinetpay: '#22C55E',
  win: '#3B82F6',
  withdrawal: '#EF4444',
  withdrawal_request: '#EF4444',
  withdrawal_reversal: '#A78BFA',
  loss: '#EF4444',
  tournament_entry: '#F59E0B',
  refund: '#A78BFA',
};

export default function WalletScreen({ navigation }: any) {
  const theme = useAppTheme();
  const { balance, transactions, withdrawals, fetchBalance, fetchTransactions, fetchWithdrawals, loading } = useWalletStore();
  const [deposits, setDeposits] = useState<Deposit[]>([]);

  const loadAll = useCallback(async () => {
    await Promise.allSettled([fetchBalance(), fetchTransactions(), fetchWithdrawals()]);
    try {
      const { data } = await depositApi.getMyDeposits();
      setDeposits(data);
    } catch {}
  }, [fetchBalance, fetchTransactions, fetchWithdrawals]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const ongoingDeposits = deposits.filter((item) => ['initiated', 'pending_verification'].includes(item.status));
  const ongoingWithdrawals = withdrawals.filter((item) => item.status === 'pending');

  return (
    <AppScreen>
      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <TransactionRow item={item} />}
        contentContainerStyle={s.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadAll} tintColor={theme.accent} />}
        ListHeaderComponent={
          <>
            <AppPageHeader
              eyebrow="Wallet"
              title={`${Number(balance).toLocaleString()} XAF`}
              subtitle="Solde, mouvements, depots et retraits dans une meme lecture produit."
            />

            <AppPanel accent={theme.isDark ? ['#0E2341', '#13325B', '#09172D'] : ['#E8A37D', '#D97A4D', '#B85E3C']}>
              <View style={s.balanceHero}>
                <View style={s.balanceMetric}>
                  <Text style={s.balanceLabel}>Solde disponible</Text>
                  <Text style={s.balanceValue}>{Number(balance).toLocaleString()} XAF</Text>
                </View>
                <View style={s.balanceActions}>
                  <ActionTile
                    icon="arrow-down-circle-outline"
                    title="Deposer"
                    subtitle="Flow guide"
                    onPress={() => navigation.navigate('DepositAmount')}
                  />
                  <ActionTile
                    icon="arrow-up-circle-outline"
                    title="Retirer"
                    subtitle="Validation admin"
                    onPress={() => navigation.navigate('WithdrawalAmount')}
                  />
                </View>
              </View>
            </AppPanel>

            {ongoingDeposits.length > 0 ? (
              <AppPanel>
                <SectionHead title="Depots en cours" action="Voir tout" onPress={() => navigation.navigate('DepositHistory')} />
                {ongoingDeposits.slice(0, 2).map((item) => {
                  const style = STATUS_STYLE[item.status] ?? STATUS_STYLE.pending;
                  return (
                    <StatusRow
                      key={item.id}
                      title={`${Number(item.amount).toLocaleString()} XAF · ${(item.channel ?? item.method)?.toUpperCase()}`}
                      subtitle={item.reference ?? item.transaction_ref ?? 'Sans reference'}
                      label={style.label}
                      labelColor={style.color}
                      labelBg={style.bg}
                      onPress={() => navigation.navigate('DepositStatus', { depositId: item.id })}
                    />
                  );
                })}
              </AppPanel>
            ) : null}

            {withdrawals.length > 0 ? (
              <AppPanel>
                <SectionHead title="Retraits recents" action="Historique" onPress={() => navigation.navigate('WithdrawalHistory')} />
                {(ongoingWithdrawals.length > 0 ? ongoingWithdrawals : withdrawals).slice(0, 3).map((item: Withdrawal) => {
                  const style = STATUS_STYLE[item.status] ?? STATUS_STYLE.pending;
                  return (
                    <StatusRow
                      key={item.id}
                      title={`${Number(item.amount).toLocaleString()} XAF · ${item.method.toUpperCase()}`}
                      subtitle={`${item.payout_number} · ${new Date(item.created_at).toLocaleDateString('fr-FR')}`}
                      label={style.label}
                      labelColor={style.color}
                      labelBg={style.bg}
                      onPress={() => navigation.navigate('WithdrawalStatus', { withdrawalId: item.id })}
                    />
                  );
                })}
              </AppPanel>
            ) : null}

            <AppPanel>
              <SectionHead title="Transactions" action="Historique depots" onPress={() => navigation.navigate('DepositHistory')} />
            </AppPanel>
          </>
        }
        ListEmptyComponent={
          loading ? (
            <View style={s.empty}>
              <ActivityIndicator color={theme.accent} />
            </View>
          ) : (
            <Text style={[s.emptyText, { color: theme.textMuted }]}>Aucune transaction</Text>
          )
        }
      />
    </AppScreen>
  );
}

function ActionTile({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={s.actionTile} onPress={onPress}>
      <Ionicons name={icon} size={22} color="#FFFFFF" />
      <Text style={s.actionTitle}>{title}</Text>
      <Text style={s.actionSubtitle}>{subtitle}</Text>
    </TouchableOpacity>
  );
}

function SectionHead({
  title,
  action,
  onPress,
}: {
  title: string;
  action: string;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  return (
    <View style={s.sectionHead}>
      <Text style={[s.sectionTitle, { color: theme.text }]}>{title}</Text>
      <TouchableOpacity onPress={onPress}>
        <Text style={[s.sectionAction, { color: theme.accent }]}>{action}</Text>
      </TouchableOpacity>
    </View>
  );
}

function StatusRow({
  title,
  subtitle,
  label,
  labelColor,
  labelBg,
  onPress,
}: {
  title: string;
  subtitle: string;
  label: string;
  labelColor: string;
  labelBg: string;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  return (
    <TouchableOpacity style={[s.statusRow, { backgroundColor: theme.surface, borderColor: theme.border }]} onPress={onPress}>
      <View style={{ flex: 1 }}>
        <Text style={[s.statusTitle, { color: theme.text }]}>{title}</Text>
        <Text style={[s.statusSubtitle, { color: theme.textMuted }]}>{subtitle}</Text>
      </View>
      <View style={[s.badge, { backgroundColor: labelBg }]}>
        <Text style={[s.badgeText, { color: labelColor }]}>{label}</Text>
      </View>
    </TouchableOpacity>
  );
}

function TransactionRow({ item }: { item: WalletTransaction }) {
  const theme = useAppTheme();
  const positive = item.direction === 'credit';
  return (
    <View style={[s.txRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={[s.dot, { backgroundColor: TX_COLORS[item.type] ?? '#64748B' }]} />
      <View style={{ flex: 1 }}>
        <Text style={[s.txDesc, { color: theme.text }]}>{item.description ?? item.type}</Text>
        <Text style={[s.txDate, { color: theme.textMuted }]}>{new Date(item.created_at).toLocaleString('fr-FR')}</Text>
      </View>
      <Text style={[s.txAmount, { color: positive ? '#22C55E' : '#EF4444' }]}>
        {positive ? '+' : '-'}
        {Number(item.amount).toLocaleString()} XAF
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  list: {
    paddingBottom: 36,
  },
  balanceHero: {
    gap: 16,
  },
  balanceMetric: {
    marginBottom: 2,
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 12,
    marginBottom: 8,
  },
  balanceValue: {
    color: '#FFFFFF',
    fontFamily: 'Sora_700Bold',
    fontSize: 28,
  },
  balanceActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionTile: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 20,
    padding: 14,
  },
  actionTitle: {
    color: '#FFFFFF',
    fontFamily: 'Sora_600SemiBold',
    fontSize: 16,
    marginTop: 16,
    marginBottom: 5,
  },
  actionSubtitle: {
    color: 'rgba(255,255,255,0.8)',
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 12,
  },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 18,
  },
  sectionAction: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  statusTitle: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 14,
  },
  statusSubtitle: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 12,
    marginTop: 4,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  badgeText: {
    fontFamily: 'HankenGrotesk_800ExtraBold',
    fontSize: 12,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },
  txDesc: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 14,
  },
  txDate: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 12,
    marginTop: 4,
  },
  txAmount: {
    fontFamily: 'HankenGrotesk_800ExtraBold',
    fontSize: 14,
  },
  empty: {
    paddingTop: 40,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 40,
    fontFamily: 'HankenGrotesk_500Medium',
  },
});
