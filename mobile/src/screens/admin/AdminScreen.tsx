import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import * as adminApi from '../../api/admin';
import { getApiErrorMessage } from '../../api/client';
import { AdminStats, AdminUser, AdminUserSummary, Deposit, Withdrawal } from '../../types';
import { walletColors } from '../wallet/walletTheme';

type AdminTab = 'deposits' | 'withdrawals' | 'users' | 'stats';
type HistoryFilter = 'all' | 'approved' | 'rejected' | 'pending_verification' | 'pending';

const STATUS_STYLE: Record<string, { color: string; bg: string; label: string }> = {
  initiated: { color: '#60A5FA', bg: 'rgba(96,165,250,0.12)', label: 'A payer' },
  pending: { color: '#F59E0B', bg: 'rgba(245,158,11,0.12)', label: 'En attente' },
  pending_verification: { color: '#F59E0B', bg: 'rgba(245,158,11,0.12)', label: 'Verification' },
  approved: { color: '#10B981', bg: 'rgba(16,185,129,0.12)', label: 'Approuve' },
  rejected: { color: '#EF4444', bg: 'rgba(239,68,68,0.12)', label: 'Rejete' },
  cancelled: { color: '#94A3B8', bg: 'rgba(148,163,184,0.12)', label: 'Annule' },
  expired: { color: '#F97316', bg: 'rgba(249,115,22,0.12)', label: 'Expire' },
};

const TABS: { id: AdminTab; label: string }[] = [
  { id: 'deposits', label: 'Depots' },
  { id: 'withdrawals', label: 'Retraits' },
  { id: 'users', label: 'Utilisateurs' },
  { id: 'stats', label: 'Stats' },
];

const HISTORY_FILTERS: { id: HistoryFilter; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'approved', label: 'Approuves' },
  { id: 'rejected', label: 'Rejetes' },
  { id: 'pending_verification', label: 'Verification' },
];

const WITHDRAWAL_FILTERS: { id: HistoryFilter; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'approved', label: 'Approuves' },
  { id: 'rejected', label: 'Rejetes' },
  { id: 'pending', label: 'En attente' },
];

function formatMoney(amount: number | string | null | undefined) {
  return `${Number(amount ?? 0).toLocaleString('fr-FR')} XAF`;
}

function formatDate(value?: string | null) {
  if (!value) return '-';
  return new Date(value).toLocaleString('fr-FR');
}

function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.pending;
  return (
    <View style={[s.badge, { backgroundColor: style.bg }]}>
      <Text style={[s.badgeText, { color: style.color }]}>{style.label}</Text>
    </View>
  );
}

function CopyRow({ label, value }: { label: string; value?: string | null }) {
  async function handleCopy() {
    if (!value) return;
    await Clipboard.setStringAsync(value);
    Alert.alert('Copié', `${label} copié.`);
  }

  return (
    <TouchableOpacity
      style={[s.copyRow, !value && s.copyRowDisabled]}
      disabled={!value}
      onPress={handleCopy}
    >
      <Text style={s.copyLabel}>{label}</Text>
      <View style={s.copyValueRow}>
        <Text style={[s.copyValue, !value && s.copyValueDisabled]} numberOfLines={1}>
          {value ?? '-'}
        </Text>
        <Ionicons name="copy-outline" size={16} color={value ? walletColors.textSoft : walletColors.textMuted} />
      </View>
    </TouchableOpacity>
  );
}

function FilterRow({
  items,
  active,
  onChange,
}: {
  items: { id: string; label: string }[];
  active: string;
  onChange: (value: string) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
      {items.map((item) => {
        const selected = item.id === active;
        return (
          <TouchableOpacity
            key={item.id}
            style={[s.filterPill, selected && s.filterPillActive]}
            onPress={() => onChange(item.id)}
          >
            <Text style={[s.filterText, selected && s.filterTextActive]}>{item.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export default function AdminScreen({ navigation }: any) {
  const [activeTab, setActiveTab] = useState<AdminTab>('deposits');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);

  const [pendingDeposits, setPendingDeposits] = useState<Deposit[]>([]);
  const [depositHistory, setDepositHistory] = useState<Deposit[]>([]);
  const [depositFilter, setDepositFilter] = useState<HistoryFilter>('all');

  const [pendingWithdrawals, setPendingWithdrawals] = useState<Withdrawal[]>([]);
  const [withdrawalHistory, setWithdrawalHistory] = useState<Withdrawal[]>([]);
  const [withdrawalFilter, setWithdrawalFilter] = useState<HistoryFilter>('all');

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [openedUserId, setOpenedUserId] = useState<string | null>(null);
  const [userSummary, setUserSummary] = useState<AdminUserSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const [rejectTarget, setRejectTarget] = useState<{ type: 'deposit' | 'withdrawal'; id: string } | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadCore = useCallback(async () => {
    const [depositsRes, withdrawalsRes] = await Promise.all([
      adminApi.getPendingDeposits(),
      adminApi.getPendingWithdrawals(),
    ]);
    setPendingDeposits(depositsRes.data);
    setPendingWithdrawals(withdrawalsRes.data);
  }, []);

  const loadDepositHistory = useCallback(async () => {
    const response = await adminApi.getDepositHistory(depositFilter);
    setDepositHistory(response.data);
  }, [depositFilter]);

  const loadWithdrawalHistory = useCallback(async () => {
    const response = await adminApi.getWithdrawalHistory(withdrawalFilter);
    setWithdrawalHistory(response.data);
  }, [withdrawalFilter]);

  const loadUsers = useCallback(async () => {
    const response = await adminApi.getUsers();
    setUsers(response.data);
  }, []);

  const loadStats = useCallback(async () => {
    const response = await adminApi.getStats();
    setStats(response.data);
  }, []);

  const loadForTab = useCallback(async () => {
    if (activeTab === 'deposits') {
      await Promise.all([loadCore(), loadDepositHistory()]);
      return;
    }
    if (activeTab === 'withdrawals') {
      await Promise.all([loadCore(), loadWithdrawalHistory()]);
      return;
    }
    if (activeTab === 'users') {
      await loadUsers();
      return;
    }
    await loadStats();
  }, [activeTab, loadCore, loadDepositHistory, loadStats, loadUsers, loadWithdrawalHistory]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await loadForTab();
      } catch (error) {
        if (mounted) {
          Alert.alert('Admin', getApiErrorMessage(error, 'Chargement impossible.'));
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadForTab]);

  useEffect(() => {
    if (loading || activeTab !== 'deposits') return;
    loadDepositHistory().catch(() => {});
  }, [depositFilter, activeTab, loadDepositHistory, loading]);

  useEffect(() => {
    if (loading || activeTab !== 'withdrawals') return;
    loadWithdrawalHistory().catch(() => {});
  }, [withdrawalFilter, activeTab, loadWithdrawalHistory, loading]);

  async function refreshCurrentTab() {
    setRefreshing(true);
    try {
      await loadForTab();
    } catch (error) {
      Alert.alert('Admin', getApiErrorMessage(error, 'Actualisation impossible.'));
    } finally {
      setRefreshing(false);
    }
  }

  async function handleApproveDeposit(id: string) {
    setActingId(id);
    try {
      await adminApi.approveDeposit(id);
      setPendingDeposits((current) => current.filter((item) => item.id !== id));
      await loadDepositHistory();
    } catch (error) {
      Alert.alert('Depot', getApiErrorMessage(error, "L'approbation a echoue."));
    } finally {
      setActingId(null);
    }
  }

  async function handleApproveWithdrawal(id: string) {
    setActingId(id);
    try {
      await adminApi.approveWithdrawal(id);
      setPendingWithdrawals((current) => current.filter((item) => item.id !== id));
      await loadWithdrawalHistory();
    } catch (error) {
      Alert.alert('Retrait', getApiErrorMessage(error, "L'approbation a echoue."));
    } finally {
      setActingId(null);
    }
  }

  async function submitReject() {
    if (!rejectTarget || !rejectReason.trim()) return;
    setActingId(rejectTarget.id);
    try {
      if (rejectTarget.type === 'deposit') {
        await adminApi.rejectDeposit(rejectTarget.id, rejectReason.trim());
        setPendingDeposits((current) => current.filter((item) => item.id !== rejectTarget.id));
        await loadDepositHistory();
      } else {
        await adminApi.rejectWithdrawal(rejectTarget.id, rejectReason.trim());
        setPendingWithdrawals((current) => current.filter((item) => item.id !== rejectTarget.id));
        await loadWithdrawalHistory();
      }
      setRejectTarget(null);
      setRejectReason('');
    } catch (error) {
      Alert.alert('Admin', getApiErrorMessage(error, 'Le rejet a echoue.'));
    } finally {
      setActingId(null);
    }
  }

  async function toggleUserSummary(userId: string) {
    if (openedUserId === userId) {
      setOpenedUserId(null);
      setUserSummary(null);
      return;
    }
    setOpenedUserId(userId);
    setSummaryLoading(true);
    try {
      const response = await adminApi.getUserSummary(userId);
      setUserSummary(response.data);
    } catch (error) {
      Alert.alert('Utilisateur', getApiErrorMessage(error, 'Impossible de charger le resume.'));
      setOpenedUserId(null);
      setUserSummary(null);
    } finally {
      setSummaryLoading(false);
    }
  }

  const filteredUsers = users.filter((item) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return item.username.toLowerCase().includes(q) || item.email.toLowerCase().includes(q);
  });

  function renderActionRow(
    item: Deposit | Withdrawal,
    type: 'deposit' | 'withdrawal',
    onApprove: (id: string) => Promise<void>,
  ) {
    const rejecting = rejectTarget?.id === item.id && rejectTarget.type === type;
    return (
      <View>
        <View style={s.actionButtons}>
          <TouchableOpacity
            style={[s.actionButton, s.approveButton]}
            disabled={actingId === item.id}
            onPress={() => onApprove(item.id)}
          >
            <Text style={s.actionButtonText}>{actingId === item.id ? 'Traitement...' : 'Approuver'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.actionButton, s.rejectButton]}
            disabled={actingId === item.id}
            onPress={() => {
              setRejectTarget({ type, id: item.id });
              setRejectReason('');
            }}
          >
            <Text style={s.actionButtonText}>Rejeter</Text>
          </TouchableOpacity>
        </View>

        {rejecting && (
          <View style={s.rejectPanel}>
            <TextInput
              value={rejectReason}
              onChangeText={setRejectReason}
              placeholder="Motif du rejet"
              placeholderTextColor={walletColors.textMuted}
              style={s.input}
              multiline
            />
            <View style={s.actionButtons}>
              <TouchableOpacity
                style={[s.actionButton, s.cancelButton]}
                onPress={() => {
                  setRejectTarget(null);
                  setRejectReason('');
                }}
              >
                <Text style={s.actionButtonText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.actionButton, s.rejectButton]}
                disabled={actingId === item.id || !rejectReason.trim()}
                onPress={submitReject}
              >
                <Text style={s.actionButtonText}>{actingId === item.id ? 'En cours...' : 'Confirmer'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    );
  }

  function renderDepositCard(item: Deposit, withActions = false) {
    return (
      <View key={item.id} style={s.card}>
        <View style={s.cardTop}>
          <View style={{ flex: 1 }}>
            <Text style={s.cardTitle}>{formatMoney(item.amount)}</Text>
            <Text style={s.cardMeta}>
              {(item.channel ?? item.method ?? '-').toUpperCase()} · {item.provider ?? 'manual'}
            </Text>
          </View>
          <StatusBadge status={item.status} />
        </View>
        <Text style={s.cardLine}>Ref: {item.reference ?? item.transaction_ref ?? '-'}</Text>
        <Text style={s.cardLine}>Code: {item.transaction_code ?? '-'}</Text>
        <CopyRow label="Numero payeur" value={item.payer_phone} />
        <CopyRow label={`Recepteur ${item.recipient_name ?? ''}`.trim()} value={item.recipient_phone} />
        <Text style={s.cardLine}>Client: {item.profile?.username ?? '-'} · {item.profile?.phone ?? '-'}</Text>
        <Text style={s.cardLine}>Cree le {formatDate(item.created_at)}</Text>
        {item.submitted_at ? <Text style={s.cardLine}>Soumis le {formatDate(item.submitted_at)}</Text> : null}
        {item.admin_note ? <Text style={s.cardNote}>Note: {item.admin_note}</Text> : null}
        {item.rejection_reason ? <Text style={s.cardNote}>Motif: {item.rejection_reason}</Text> : null}
        {withActions ? renderActionRow(item, 'deposit', handleApproveDeposit) : null}
      </View>
    );
  }

  function renderWithdrawalCard(item: Withdrawal, withActions = false) {
    return (
      <View key={item.id} style={s.card}>
        <View style={s.cardTop}>
          <View style={{ flex: 1 }}>
            <Text style={s.cardTitle}>{formatMoney(item.amount)}</Text>
            <Text style={s.cardMeta}>{item.method.toUpperCase()}</Text>
          </View>
          <StatusBadge status={item.status} />
        </View>
        <CopyRow label="Numero a crediter" value={item.payout_number} />
        <Text style={s.cardLine}>Client: {item.profile?.username ?? '-'} · {item.profile?.phone ?? '-'}</Text>
        <Text style={s.cardLine}>Demande le {formatDate(item.created_at)}</Text>
        {item.transaction_ref ? <Text style={s.cardLine}>Reference: {item.transaction_ref}</Text> : null}
        {item.admin_note ? <Text style={s.cardNote}>Note: {item.admin_note}</Text> : null}
        {withActions ? renderActionRow(item, 'withdrawal', handleApproveWithdrawal) : null}
      </View>
    );
  }

  function renderUsersSection() {
    return (
      <View>
        <TextInput
          value={userSearch}
          onChangeText={setUserSearch}
          placeholder="Rechercher un utilisateur"
          placeholderTextColor={walletColors.textMuted}
          style={[s.input, { marginBottom: 14 }]}
        />
        {filteredUsers.map((item) => {
          const expanded = openedUserId === item.id;
          return (
            <View key={item.id} style={s.card}>
              <TouchableOpacity style={s.userRow} onPress={() => toggleUserSummary(item.id)}>
                <View style={s.userAvatar}>
                  <Text style={s.userAvatarText}>{item.username.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.cardTitle}>{item.username}</Text>
                  <Text style={s.cardLine}>{item.email}</Text>
                  <Text style={s.cardLine}>{formatMoney(item.balance)} · {item.role}</Text>
                </View>
                <Text style={s.expandText}>{expanded ? 'Masquer' : 'Ouvrir'}</Text>
              </TouchableOpacity>
              {expanded && summaryLoading ? (
                <View style={s.summaryLoading}>
                  <ActivityIndicator color={walletColors.text} />
                </View>
              ) : null}
              {expanded && userSummary?.profile.id === item.id ? (
                <View style={s.summaryBox}>
                  <View style={s.summaryGrid}>
                    <View style={s.summaryStat}>
                      <Text style={s.summaryValue}>{formatMoney(userSummary.balance)}</Text>
                      <Text style={s.summaryLabel}>Solde</Text>
                    </View>
                    <View style={s.summaryStat}>
                      <Text style={s.summaryValue}>{userSummary.deposits.count}</Text>
                      <Text style={s.summaryLabel}>Depots</Text>
                    </View>
                    <View style={s.summaryStat}>
                      <Text style={s.summaryValue}>{userSummary.withdrawals.count}</Text>
                      <Text style={s.summaryLabel}>Retraits</Text>
                    </View>
                    <View style={s.summaryStat}>
                      <Text style={s.summaryValue}>{userSummary.tournaments.played}</Text>
                      <Text style={s.summaryLabel}>Parties</Text>
                    </View>
                  </View>
                  <Text style={s.cardLine}>Total depose: {formatMoney(userSummary.deposits.total)}</Text>
                  <Text style={s.cardLine}>Total retire: {formatMoney(userSummary.withdrawals.total)}</Text>
                  <Text style={s.cardLine}>Total mises: {formatMoney(userSummary.tournaments.total_mise)}</Text>
                  <Text style={s.cardLine}>Total gagne: {formatMoney(userSummary.tournaments.total_won)}</Text>
                  <Text style={[s.cardMeta, { marginTop: 10 }]}>Transactions recentes</Text>
                  {userSummary.recent_transactions.slice(0, 4).map((tx) => (
                    <View key={tx.id} style={s.transactionRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.txTitle}>{tx.description ?? tx.type}</Text>
                        <Text style={s.txDate}>{formatDate(tx.created_at)}</Text>
                      </View>
                      <Text style={[s.txAmount, { color: tx.direction === 'credit' ? walletColors.green : walletColors.red }]}>
                        {tx.direction === 'credit' ? '+' : '-'}{formatMoney(tx.amount)}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    );
  }

  function renderStatsSection() {
    if (!stats) {
      return (
        <View style={s.emptyBox}>
          <Text style={s.emptyText}>Aucune statistique disponible.</Text>
        </View>
      );
    }
    return (
      <View>
        <View style={s.summaryGrid}>
          <View style={s.statCard}>
            <Text style={s.summaryValue}>{formatMoney(stats.total_balance_in_wallets)}</Text>
            <Text style={s.summaryLabel}>Wallets</Text>
          </View>
          <View style={s.statCard}>
            <Text style={s.summaryValue}>{stats.user_count}</Text>
            <Text style={s.summaryLabel}>Utilisateurs</Text>
          </View>
          <View style={s.statCard}>
            <Text style={s.summaryValue}>{stats.deposits.pending_count}</Text>
            <Text style={s.summaryLabel}>Depots pending</Text>
          </View>
          <View style={s.statCard}>
            <Text style={s.summaryValue}>{stats.withdrawals.pending_count}</Text>
            <Text style={s.summaryLabel}>Retraits pending</Text>
          </View>
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>Depots</Text>
          <Text style={s.cardLine}>Total approuve: {formatMoney(stats.deposits.approved_total)}</Text>
          <Text style={s.cardLine}>Nombre approuve: {stats.deposits.approved_count}</Text>
          <Text style={s.cardLine}>En attente: {stats.deposits.pending_count}</Text>
          <Text style={s.cardLine}>Rejetes: {stats.deposits.rejected_count}</Text>
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>Retraits</Text>
          <Text style={s.cardLine}>Total approuve: {formatMoney(stats.withdrawals.approved_total)}</Text>
          <Text style={s.cardLine}>Nombre approuve: {stats.withdrawals.approved_count}</Text>
          <Text style={s.cardLine}>En attente: {stats.withdrawals.pending_count}</Text>
          <Text style={s.cardLine}>Rejetes: {stats.withdrawals.rejected_count}</Text>
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>Activite</Text>
          <Text style={s.cardLine}>Total parties jouees: {stats.total_matches_played}</Text>
        </View>
      </View>
    );
  }

  function renderBody() {
    if (loading) {
      return (
        <View style={s.loadingBox}>
          <ActivityIndicator color={walletColors.text} />
        </View>
      );
    }

    if (activeTab === 'deposits') {
      return (
        <View>
          <Text style={s.sectionTitle}>Depots a valider</Text>
          {pendingDeposits.length === 0 ? <Text style={s.emptyText}>Aucun depot en attente.</Text> : null}
          {pendingDeposits.map((item) => renderDepositCard(item, true))}
          <Text style={[s.sectionTitle, { marginTop: 8 }]}>Historique</Text>
          <FilterRow items={HISTORY_FILTERS} active={depositFilter} onChange={(value) => setDepositFilter(value as HistoryFilter)} />
          {depositHistory.length === 0 ? <Text style={s.emptyText}>Aucun depot dans ce filtre.</Text> : null}
          {depositHistory.slice(0, 12).map((item) => renderDepositCard(item))}
        </View>
      );
    }

    if (activeTab === 'withdrawals') {
      return (
        <View>
          <Text style={s.sectionTitle}>Retraits a valider</Text>
          {pendingWithdrawals.length === 0 ? <Text style={s.emptyText}>Aucun retrait en attente.</Text> : null}
          {pendingWithdrawals.map((item) => renderWithdrawalCard(item, true))}
          <Text style={[s.sectionTitle, { marginTop: 8 }]}>Historique</Text>
          <FilterRow items={WITHDRAWAL_FILTERS} active={withdrawalFilter} onChange={(value) => setWithdrawalFilter(value as HistoryFilter)} />
          {withdrawalHistory.length === 0 ? <Text style={s.emptyText}>Aucun retrait dans ce filtre.</Text> : null}
          {withdrawalHistory.slice(0, 12).map((item) => renderWithdrawalCard(item))}
        </View>
      );
    }

    if (activeTab === 'users') {
      return renderUsersSection();
    }

    return renderStatsSection();
  }

  return (
    <SafeAreaView style={s.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshCurrentTab} tintColor="#fff" />}
        contentContainerStyle={s.content}
      >
        <Text style={s.title}>Panel Admin</Text>
        <Text style={s.subtitle}>Validation des flux financiers et supervision rapide depuis le mobile.</Text>
        <TouchableOpacity style={s.youtubeButton} onPress={() => navigation.navigate('YouTubeTasksAdmin')}>
          <Text style={s.youtubeButtonText}>Missions YouTube</Text>
        </TouchableOpacity>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabs}>
          {TABS.map((tab) => {
            const selected = tab.id === activeTab;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[s.tab, selected && s.tabActive]}
                onPress={() => setActiveTab(tab.id)}
              >
                <Text style={[s.tabText, selected && s.tabTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {renderBody()}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: walletColors.bg,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 40,
  },
  title: {
    color: walletColors.text,
    fontSize: 28,
    fontWeight: '900',
  },
  subtitle: {
    color: walletColors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 12,
  },
  youtubeButton: {
    backgroundColor: '#B45309',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignSelf: 'flex-start',
    marginBottom: 18,
  },
  youtubeButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  tabs: {
    gap: 10,
    paddingBottom: 18,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: walletColors.panelSoft,
    borderWidth: 1,
    borderColor: walletColors.panelBorder,
  },
  tabActive: {
    backgroundColor: walletColors.blue,
    borderColor: '#2563EB',
  },
  tabText: {
    color: walletColors.textSoft,
    fontSize: 14,
    fontWeight: '700',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  sectionTitle: {
    color: walletColors.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  card: {
    backgroundColor: walletColors.panel,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: walletColors.panelBorder,
    padding: 16,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
  },
  cardTitle: {
    color: walletColors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  cardMeta: {
    color: walletColors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  cardLine: {
    color: walletColors.textSoft,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  copyRow: {
    marginTop: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: walletColors.panelBorder,
    backgroundColor: walletColors.panelSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  copyRowDisabled: {
    opacity: 0.65,
  },
  copyLabel: {
    color: walletColors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  copyValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  copyValue: {
    flex: 1,
    color: walletColors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  copyValueDisabled: {
    color: walletColors.textMuted,
  },
  cardNote: {
    color: '#FDE68A',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  actionButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  approveButton: {
    backgroundColor: '#157347',
  },
  rejectButton: {
    backgroundColor: '#B91C1C',
  },
  cancelButton: {
    backgroundColor: '#334155',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  rejectPanel: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: walletColors.panelBorder,
    paddingTop: 12,
  },
  input: {
    backgroundColor: walletColors.panelSoft,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: walletColors.panelBorder,
    color: walletColors.text,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 14,
    minHeight: 50,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 12,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: walletColors.panelBorder,
    backgroundColor: walletColors.panelSoft,
  },
  filterPillActive: {
    backgroundColor: '#1D4ED8',
    borderColor: '#2563EB',
  },
  filterText: {
    color: walletColors.textSoft,
    fontSize: 12,
    fontWeight: '700',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: walletColors.textMuted,
    fontSize: 14,
    marginBottom: 14,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  userAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#1D4ED8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
  expandText: {
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '700',
  },
  summaryLoading: {
    paddingTop: 14,
  },
  summaryBox: {
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: walletColors.panelBorder,
    paddingTop: 14,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  summaryStat: {
    width: '47%',
    backgroundColor: walletColors.panelSoft,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: walletColors.panelBorder,
    padding: 12,
  },
  statCard: {
    width: '47%',
    backgroundColor: walletColors.panel,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: walletColors.panelBorder,
    padding: 14,
  },
  summaryValue: {
    color: walletColors.text,
    fontSize: 16,
    fontWeight: '900',
  },
  summaryLabel: {
    color: walletColors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: walletColors.panelBorder,
  },
  txTitle: {
    color: walletColors.textSoft,
    fontSize: 13,
    fontWeight: '700',
  },
  txDate: {
    color: walletColors.textMuted,
    fontSize: 11,
    marginTop: 3,
  },
  txAmount: {
    fontSize: 13,
    fontWeight: '800',
  },
  emptyBox: {
    backgroundColor: walletColors.panel,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: walletColors.panelBorder,
    padding: 18,
  },
});
