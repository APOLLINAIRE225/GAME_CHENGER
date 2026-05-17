import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as marketplaceApi from '../../api/marketplace';
import { getApiErrorMessage } from '../../api/client';
import { AppPageHeader, AppPanel, AppScreen } from '../../components/theme/AppChrome';
import { useMarketplaceSocket } from '../../hooks/useMarketplaceSocket';
import { useAppTheme } from '../../theme/appTheme';
import { MarketplaceOrderHistoryItem } from '../../types';
import {
  deriveOrderStage,
  getOrderItemCount,
  getOrderSearchText,
  getPrimaryImage,
  ORDER_STAGE_META,
  type OrderStage,
} from './orderTracking';

type StatusTab = 'all' | OrderStage;

const STATUS_TABS: Array<{ key: StatusTab; label: string }> = [
  { key: 'all', label: 'Tout' },
  { key: 'pending', label: 'En attente' },
  { key: 'preparing', label: 'En cours' },
  { key: 'ready', label: 'Pretes' },
  { key: 'delivered', label: 'Livrees' },
  { key: 'cancelled', label: 'Annulees' },
];

export default function MarketplaceOrdersScreen({ navigation }: any) {
  const theme = useAppTheme();
  const { socket } = useMarketplaceSocket();
  const [orders, setOrders] = useState<MarketplaceOrderHistoryItem[]>([]);
  const [syncMessage, setSyncMessage] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<StatusTab>('all');

  async function loadOrders(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const { data } = await marketplaceApi.getMarketplaceOrders();
      setOrders(data.orders);
      setSyncMessage(data.sync_message);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de charger les commandes marketplace.'));
    } finally {
      if (isRefresh) setRefreshing(false);
      else setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders().catch(() => {});
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadOrders(true).catch(() => {});
    }, []),
  );

  useEffect(() => {
    const handleStatusUpdate = (payload: {
      id: string;
      status: MarketplaceOrderHistoryItem['status'];
      staff_notes?: string | null;
      total?: number;
      currency?: string;
    }) => {
      setOrders((current) =>
        current.map((order) =>
          order.id === payload.id
            ? {
                ...order,
                status: payload.status,
                staff_notes: payload.staff_notes ?? order.staff_notes,
                total: typeof payload.total === 'number' ? payload.total : order.total,
                currency: payload.currency || order.currency,
              }
            : order,
        ),
      );
    };

    socket.on('marketplace_order_status_updated', handleStatusUpdate);
    return () => {
      socket.off('marketplace_order_status_updated', handleStatusUpdate);
    };
  }, [socket]);

  const counts = useMemo(() => {
    return orders.reduce(
      (acc, order) => {
        const stage = deriveOrderStage(order);
        acc[stage] += 1;
        return acc;
      },
      {
        pending: 0,
        paid: 0,
        preparing: 0,
        ready: 0,
        delivering: 0,
        delivered: 0,
        cancelled: 0,
      } as Record<OrderStage, number>,
    );
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      const stage = deriveOrderStage(order);
      const tabOk = activeTab === 'all' ? true : stage === activeTab;
      const searchOk = !q || getOrderSearchText(order).includes(q);
      return tabOk && searchOk;
    });
  }, [orders, query, activeTab]);

  return (
    <AppScreen>
      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadOrders(true)} tintColor={theme.accent} />}
      >
        <AppPageHeader
          eyebrow="Orders"
          title="Mes commandes"
          subtitle="Suivre mes achats, recompenses et livraisons"
          onBack={() => navigation.goBack()}
          rightAction={
            <View style={s.headerActions}>
              <Pressable style={[s.iconButton, { backgroundColor: theme.surface, borderColor: theme.border }]} onPress={() => setQuery('')}>
                <Ionicons name="search" size={18} color={theme.text} />
              </Pressable>
              <Pressable style={[s.iconButton, { backgroundColor: theme.surface, borderColor: theme.border }]} onPress={() => setActiveTab('all')}>
                <Ionicons name="options-outline" size={18} color={theme.text} />
              </Pressable>
            </View>
          }
        />

        <AppPanel accent={theme.isDark ? ['#0F2645', '#12345F', '#0B1930'] : ['#E8B794', '#DB8D65', '#C96F46']}>
          <View style={s.heroTop}>
            <View style={s.heroCount}>
              <Text style={s.heroCountValue}>{orders.length}</Text>
              <Text style={s.heroCountLabel}>commandes</Text>
            </View>
            <View style={s.heroMeta}>
              <QuickStat label="En cours" value={`${counts.preparing + counts.paid + counts.delivering}`} />
              <QuickStat label="Pretes" value={`${counts.ready}`} />
              <QuickStat label="Terminees" value={`${counts.delivered}`} />
            </View>
          </View>
        </AppPanel>

        <AppPanel>
          <View style={[s.searchBar, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
            <Ionicons name="search" size={18} color={theme.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Rechercher une commande..."
              placeholderTextColor={theme.inputPlaceholder}
              style={[s.searchInput, { color: theme.text }]}
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabsRow}>
            {STATUS_TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  style={[
                    s.tabChip,
                    {
                      backgroundColor: active ? theme.accent : theme.surface,
                      borderColor: active ? theme.accent : theme.border,
                    },
                  ]}
                  onPress={() => setActiveTab(tab.key)}
                >
                  <Text style={[s.tabChipText, { color: active ? '#FFFFFF' : theme.text }]}>{tab.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </AppPanel>

        {syncMessage ? (
          <AppPanel>
            <Text style={[s.syncMessage, { color: theme.textSoft }]}>{syncMessage}</Text>
          </AppPanel>
        ) : null}

        {loading ? (
          <View style={s.skeletonList}>
            {[0, 1, 2].map((item) => (
              <View key={item} style={[s.skeletonCard, { backgroundColor: theme.surface }]} />
            ))}
          </View>
        ) : error ? (
          <AppPanel>
            <View style={s.centerState}>
              <Text style={[s.stateTitle, { color: theme.text }]}>Impossible de charger vos commandes.</Text>
              <Pressable style={[s.retryButton, { backgroundColor: theme.accent }]} onPress={() => loadOrders()}>
                <Text style={s.retryButtonText}>Reessayer</Text>
              </Pressable>
            </View>
          </AppPanel>
        ) : filteredOrders.length === 0 ? (
          <AppPanel>
            <View style={s.centerState}>
              <Text style={[s.stateTitle, { color: theme.text }]}>Aucune commande pour le moment</Text>
              <Text style={[s.stateText, { color: theme.textMuted }]}>
                Joue, gagne des rewards et decouvre les offres partenaires.
              </Text>
              <Pressable style={[s.retryButton, { backgroundColor: theme.accent }]} onPress={() => navigation.navigate('ShopHome')}>
                <Text style={s.retryButtonText}>Voir la boutique</Text>
              </Pressable>
            </View>
          </AppPanel>
        ) : (
          filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onPress={() => navigation.navigate('MarketplaceOrderDetails', { order })}
            />
          ))
        )}
      </ScrollView>
    </AppScreen>
  );
}

function OrderCard({
  order,
  onPress,
}: {
  order: MarketplaceOrderHistoryItem;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const stage = deriveOrderStage(order);
  const meta = ORDER_STAGE_META[stage];
  const itemCount = getOrderItemCount(order);
  const imageUrl = getPrimaryImage(order);

  return (
    <AppPanel>
      <Pressable onPress={onPress}>
        <View style={s.orderCardTop}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={s.orderImage} />
          ) : (
            <View style={[s.orderImageFallback, { backgroundColor: theme.accentSoft }]}>
              <Ionicons name="bag-handle-outline" size={24} color={theme.accent} />
            </View>
          )}

          <View style={s.orderMain}>
            <Text style={[s.orderNumber, { color: theme.text }]}>{order.order_number}</Text>
            <Text style={[s.orderStore, { color: theme.accent }]}>{order.store_slug.toUpperCase()}</Text>
            <Text style={[s.orderMeta, { color: theme.textSoft }]}>
              {formatDate(order.created_at)} · {itemCount} article{itemCount > 1 ? 's' : ''}
            </Text>
            <Text style={[s.orderTotal, { color: theme.text }]}>
              Total : {Number(order.total).toLocaleString()} {order.currency}
            </Text>
          </View>

          <View style={[s.badge, { backgroundColor: meta.bg }]}>
            <Text style={[s.badgeText, { color: meta.color }]}>{meta.label}</Text>
          </View>
        </View>

        <View style={s.metaRow}>
          <MiniPill text={`Paiement : ${order.payment_method === 'wallet' ? 'Wallet' : 'Cash'}`} />
          <MiniPill text="Mode : Pickup" />
        </View>

        <View style={s.actionRow}>
          {getOrderActions(stage).map((action) => (
            <Pressable key={action} style={[s.actionButton, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[s.actionButtonText, { color: theme.text }]}>{action}</Text>
            </Pressable>
          ))}
        </View>

        <View style={s.rewardStrip}>
          <Text style={s.rewardText}>🎁 +50 coins gagnes avec cette commande</Text>
          <Text style={s.rewardText}>🔥 Mission “Buy item” completee</Text>
        </View>
      </Pressable>
    </AppPanel>
  );
}

function QuickStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.quickStat}>
      <Text style={s.quickStatValue}>{value}</Text>
      <Text style={s.quickStatLabel}>{label}</Text>
    </View>
  );
}

function MiniPill({ text }: { text: string }) {
  const theme = useAppTheme();
  return (
    <View style={[s.miniPill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[s.miniPillText, { color: theme.textSoft }]}>{text}</Text>
    </View>
  );
}

function getOrderActions(stage: OrderStage) {
  switch (stage) {
    case 'pending':
      return ['Payer', 'Annuler', 'Details'];
    case 'paid':
    case 'preparing':
      return ['Details', 'Contacter boutique'];
    case 'ready':
      return ['Code pickup', 'Contacter boutique'];
    case 'delivering':
      return ['Suivre livraison', 'Voir details'];
    case 'delivered':
      return ['Racheter', 'Voir recu'];
    case 'cancelled':
      return ['Commander encore', 'Voir raison'];
  }
}

function formatDate(value?: string | null) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

const s = StyleSheet.create({
  content: { paddingBottom: 36 },
  headerActions: { flexDirection: 'row', gap: 8 },
  iconButton: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  heroCount: { width: 84, height: 84, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  heroCountValue: { color: '#FFFFFF', fontFamily: 'Sora_700Bold', fontSize: 28 },
  heroCountLabel: { color: 'rgba(255,255,255,0.82)', fontFamily: 'HankenGrotesk_700Bold', fontSize: 11, textTransform: 'uppercase' },
  heroMeta: { flex: 1, flexDirection: 'row', gap: 10 },
  quickStat: { flex: 1, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.12)', padding: 12 },
  quickStatValue: { color: '#FFFFFF', fontFamily: 'Sora_700Bold', fontSize: 18, marginBottom: 4 },
  quickStatLabel: { color: 'rgba(255,255,255,0.8)', fontFamily: 'HankenGrotesk_700Bold', fontSize: 11 },
  searchBar: { borderRadius: 18, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, marginBottom: 14 },
  searchInput: { flex: 1, height: 46, marginLeft: 8, fontFamily: 'HankenGrotesk_500Medium' },
  tabsRow: { gap: 10 },
  tabChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, borderWidth: 1 },
  tabChipText: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 12 },
  syncMessage: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 13, lineHeight: 20 },
  skeletonList: { gap: 14 },
  skeletonCard: { height: 210, borderRadius: 28, opacity: 0.65 },
  centerState: { alignItems: 'center', paddingVertical: 24 },
  stateTitle: { fontFamily: 'Sora_600SemiBold', fontSize: 18, textAlign: 'center', marginBottom: 8 },
  stateText: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 14, lineHeight: 21, textAlign: 'center', marginBottom: 14 },
  retryButton: { borderRadius: 18, paddingVertical: 12, paddingHorizontal: 18 },
  retryButtonText: { color: '#FFFFFF', fontFamily: 'HankenGrotesk_800ExtraBold', fontSize: 14 },
  orderCardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 14 },
  orderImage: { width: 82, height: 82, borderRadius: 22 },
  orderImageFallback: { width: 82, height: 82, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  orderMain: { flex: 1 },
  orderNumber: { fontFamily: 'Sora_600SemiBold', fontSize: 16, marginBottom: 4 },
  orderStore: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 12, marginBottom: 6 },
  orderMeta: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 12, marginBottom: 6 },
  orderTotal: { fontFamily: 'HankenGrotesk_800ExtraBold', fontSize: 14 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  badgeText: { fontFamily: 'HankenGrotesk_800ExtraBold', fontSize: 12 },
  metaRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 12 },
  miniPill: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6 },
  miniPillText: { fontFamily: 'HankenGrotesk_600SemiBold', fontSize: 11 },
  actionRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 12 },
  actionButton: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10 },
  actionButtonText: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 12 },
  rewardStrip: { gap: 4 },
  rewardText: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 12, color: '#C26040' },
});
