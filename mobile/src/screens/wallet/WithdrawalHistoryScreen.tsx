import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as walletApi from '../../api/wallet';
import { AppPageHeader, AppPanel, AppScreen } from '../../components/theme/AppChrome';
import { useAppTheme } from '../../theme/appTheme';
import { Withdrawal } from '../../types';

const FILTERS = [
  { key: 'all', label: 'Tous' },
  { key: 'pending', label: 'En attente' },
  { key: 'approved', label: 'Payes' },
  { key: 'rejected', label: 'Rejetes' },
  { key: 'cancelled', label: 'Annules' },
] as const;

const STATUS_STYLE: Record<string, { color: string; bg: string; label: string }> = {
  pending: { color: '#D97706', bg: 'rgba(245,158,11,0.12)', label: 'En attente' },
  approved: { color: '#10B981', bg: 'rgba(16,185,129,0.12)', label: 'Paye' },
  rejected: { color: '#EF4444', bg: 'rgba(239,68,68,0.12)', label: 'Rejete' },
  cancelled: { color: '#94A3B8', bg: 'rgba(148,163,184,0.12)', label: 'Annule' },
};

export default function WithdrawalHistoryScreen({ navigation }: any) {
  const theme = useAppTheme();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>('all');
  const [items, setItems] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);

  const loadWithdrawals = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await walletApi.getWithdrawals();
      setItems(filter === 'all' ? data : data.filter((item) => item.status === filter));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadWithdrawals();
  }, [loadWithdrawals]);

  return (
    <AppScreen>
      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadWithdrawals} tintColor={theme.accent} />}
      >
        <AppPageHeader
          eyebrow="Withdrawals"
          title="Historique des retraits"
          subtitle="Retrouve tes demandes, le numero beneficiaire et le statut reel du paiement."
          onBack={() => navigation.goBack()}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
          {FILTERS.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={[
                s.filterChip,
                {
                  borderColor: filter === item.key ? theme.accent : theme.border,
                  backgroundColor: filter === item.key ? theme.accent : theme.surface,
                },
              ]}
              onPress={() => setFilter(item.key)}
            >
              <Text style={[s.filterText, { color: filter === item.key ? '#FFFFFF' : theme.text }]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loading && items.length === 0 ? (
          <View style={s.centerBox}>
            <ActivityIndicator color={theme.accent} />
          </View>
        ) : items.length === 0 ? (
          <AppPanel>
            <Text style={[s.emptyText, { color: theme.textMuted }]}>Aucun retrait pour ce filtre.</Text>
          </AppPanel>
        ) : (
          items.map((item) => {
            const status = STATUS_STYLE[item.status] ?? STATUS_STYLE.pending;
            return (
              <AppPanel key={item.id}>
                <TouchableOpacity onPress={() => navigation.navigate('WithdrawalStatus', { withdrawalId: item.id })}>
                  <View style={s.itemTop}>
                    <View>
                      <Text style={[s.amount, { color: theme.text }]}>{Number(item.amount).toLocaleString('fr-FR')} XAF</Text>
                      <Text style={[s.meta, { color: theme.textSoft }]}>{item.method.toUpperCase()} · {item.payout_number}</Text>
                    </View>
                    <View style={[s.badge, { backgroundColor: status.bg }]}>
                      <Text style={[s.badgeText, { color: status.color }]}>{status.label}</Text>
                    </View>
                  </View>
                  <Text style={[s.reference, { color: theme.accent }]}>{item.transaction_ref ?? item.admin_note ?? 'Validation manuelle en cours'}</Text>
                  <Text style={[s.date, { color: theme.textMuted }]}>{new Date(item.created_at).toLocaleString('fr-FR')}</Text>
                </TouchableOpacity>
              </AppPanel>
            );
          })
        )}
      </ScrollView>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  content: { paddingBottom: 36 },
  filterRow: { gap: 10, paddingBottom: 8, marginBottom: 12 },
  filterChip: {
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
  },
  filterText: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 13 },
  centerBox: { minHeight: 220, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 14, textAlign: 'center' },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  amount: { fontFamily: 'Sora_700Bold', fontSize: 20, marginBottom: 4 },
  meta: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 13 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, alignSelf: 'flex-start' },
  badgeText: { fontFamily: 'HankenGrotesk_800ExtraBold', fontSize: 12 },
  reference: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 13, marginTop: 14, marginBottom: 4 },
  date: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 12 },
});
