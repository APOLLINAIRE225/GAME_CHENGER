import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppPageHeader, AppPanel, AppScreen } from '../../components/theme/AppChrome';
import { useAppTheme } from '../../theme/appTheme';
import { MarketplaceOrderHistoryItem } from '../../types';
import { deriveOrderStage, getPrimaryImage, ORDER_STAGE_META, type OrderStage } from './orderTracking';

export default function MarketplaceOrderDetailsScreen({ navigation, route }: any) {
  const theme = useAppTheme();
  const order = route.params?.order as MarketplaceOrderHistoryItem;
  const stage = deriveOrderStage(order);
  const meta = ORDER_STAGE_META[stage];

  return (
    <AppScreen>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <AppPageHeader
          eyebrow="Tracking"
          title={`Commande ${order.order_number}`}
          subtitle={`Statut actuel : ${meta.label}`}
          onBack={() => navigation.goBack()}
        />

        <AppPanel>
          <View style={s.heroRow}>
            {getPrimaryImage(order) ? (
              <Image source={{ uri: getPrimaryImage(order)! }} style={s.heroImage} />
            ) : (
              <View style={[s.heroImage, { backgroundColor: theme.accentSoft }]} />
            )}
            <View style={s.heroCopy}>
              <Text style={[s.storeName, { color: theme.accent }]}>{order.store_slug.toUpperCase()}</Text>
              <Text style={[s.heroTotal, { color: theme.text }]}>{Number(order.total).toLocaleString()} {order.currency}</Text>
              <View style={[s.badge, { backgroundColor: meta.bg }]}>
                <Text style={[s.badgeText, { color: meta.color }]}>{meta.label}</Text>
              </View>
            </View>
          </View>
        </AppPanel>

        <AppPanel>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Timeline</Text>
          {getTimeline(stage).map((item) => (
            <View key={item.label} style={s.timelineRow}>
              <Text style={s.timelineIcon}>{item.done ? '✅' : item.active ? '🔄' : '⏳'}</Text>
              <Text style={[s.timelineText, { color: item.done || item.active ? theme.text : theme.textMuted }]}>{item.label}</Text>
            </View>
          ))}
        </AppPanel>

        <AppPanel>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Articles</Text>
          {(order.items ?? []).map((item, index) => (
            <View key={`${item.product_id || item.product_name}-${index}`} style={s.itemRow}>
              {item.image_url ? (
                <Image source={{ uri: item.image_url }} style={s.itemImage} />
              ) : (
                <View style={[s.itemImage, { backgroundColor: theme.surface }]} />
              )}
              <View style={s.itemCopy}>
                <Text style={[s.itemName, { color: theme.text }]}>{item.product_name}</Text>
                <Text style={[s.itemMeta, { color: theme.textSoft }]}>
                  {Number(item.unit_price).toLocaleString()} XOF x {item.quantity}
                </Text>
              </View>
              <Text style={[s.itemTotal, { color: theme.text }]}>{Number(item.line_total || 0).toLocaleString()} XOF</Text>
            </View>
          ))}
        </AppPanel>

        <AppPanel>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Paiement</Text>
          <InfoRow label="Methode" value={order.payment_method === 'wallet' ? 'Wallet' : 'Cash'} />
          <InfoRow label="Montant paye" value={`${Number(order.total).toLocaleString()} ${order.currency}`} />
          <InfoRow label="Reference transaction" value={order.order_number} />
          <InfoRow label="Statut paiement" value={stage === 'pending' ? 'En attente' : 'Confirme'} />
          <Text style={s.bonusText}>🎁 +50 coins gagnes avec cette commande</Text>
          <Text style={s.bonusText}>🔥 Mission “Buy item” completee</Text>
        </AppPanel>

        <AppPanel>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Livraison / Pickup</Text>
          <InfoRow label="Mode" value="Pickup" />
          <InfoRow label="Boutique" value={order.store_slug.toUpperCase()} />
          <InfoRow label="Code pickup" value={order.order_number.replace(/[^0-9A-Z]/g, '').slice(-6) || 'GC2026'} />
          <InfoRow label="Instructions" value="Presente ton numero de commande a la boutique." />
        </AppPanel>

        <AppPanel>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Boutique</Text>
          <InfoRow label="Nom" value={order.store_slug.toUpperCase()} />
          <InfoRow label="Contact" value={order.customer_phone || '+225...' } />
          <View style={s.actionRow}>
            <Action text="Appeler" />
            <Action text="WhatsApp" />
            <Action text="Ouvrir boutique" />
          </View>
        </AppPanel>

        <AppPanel>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Recu</Text>
          <View style={s.actionRow}>
            <Action text="Voir recu" />
            <Action text="Partager" />
            {stage === 'delivered' ? <Action text="Racheter" /> : null}
          </View>
        </AppPanel>
      </ScrollView>
    </AppScreen>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const theme = useAppTheme();
  return (
    <View style={s.infoRow}>
      <Text style={[s.infoLabel, { color: theme.textMuted }]}>{label}</Text>
      <Text style={[s.infoValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

function Action({ text }: { text: string }) {
  const theme = useAppTheme();
  return (
    <Pressable style={[s.actionButton, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[s.actionButtonText, { color: theme.text }]}>{text}</Text>
    </Pressable>
  );
}

function getTimeline(stage: OrderStage) {
  const flow: OrderStage[] = ['pending', 'paid', 'preparing', 'ready', 'delivering', 'delivered'];
  const labels: Record<OrderStage, string> = {
    pending: 'Commande creee',
    paid: 'Paiement confirme',
    preparing: 'Preparation en cours',
    ready: 'Prete pour pickup',
    delivering: 'En route',
    delivered: 'Livree',
    cancelled: 'Annulee',
  };
  if (stage === 'cancelled') {
    return [
      { label: labels.pending, done: true },
      { label: labels.cancelled, active: true },
    ];
  }
  const currentIndex = flow.indexOf(stage);
  return flow.map((entry, index) => ({
    label: labels[entry],
    done: index < currentIndex,
    active: index === currentIndex,
  }));
}

const s = StyleSheet.create({
  content: { paddingBottom: 36 },
  heroRow: { flexDirection: 'row', gap: 14 },
  heroImage: { width: 96, height: 96, borderRadius: 24 },
  heroCopy: { flex: 1 },
  storeName: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 12, marginBottom: 8 },
  heroTotal: { fontFamily: 'Sora_700Bold', fontSize: 24, marginBottom: 10 },
  badge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  badgeText: { fontFamily: 'HankenGrotesk_800ExtraBold', fontSize: 12 },
  sectionTitle: { fontFamily: 'Sora_600SemiBold', fontSize: 18, marginBottom: 12 },
  timelineRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  timelineIcon: { fontSize: 18 },
  timelineText: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 14 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  itemImage: { width: 62, height: 62, borderRadius: 18 },
  itemCopy: { flex: 1 },
  itemName: { fontFamily: 'Sora_600SemiBold', fontSize: 14, marginBottom: 4 },
  itemMeta: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 12 },
  itemTotal: { fontFamily: 'HankenGrotesk_800ExtraBold', fontSize: 13 },
  infoRow: { marginBottom: 10 },
  infoLabel: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 12, marginBottom: 4 },
  infoValue: { fontFamily: 'Sora_600SemiBold', fontSize: 14 },
  bonusText: { color: '#C26040', fontFamily: 'HankenGrotesk_700Bold', fontSize: 12, marginTop: 4 },
  actionRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  actionButton: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10 },
  actionButtonText: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 12 },
});
