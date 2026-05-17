import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Fit, RiveView, useRiveFile } from '@rive-app/react-native';
import * as marketplaceApi from '../../api/marketplace';
import { getApiErrorMessage } from '../../api/client';
import { AppPageHeader, AppPanel, AppScreen } from '../../components/theme/AppChrome';
import { useMarketplaceStore } from '../../store/marketplaceStore';
import { useAuthStore } from '../../store/authStore';
import { useWalletStore } from '../../store/walletStore';
import { useAppTheme } from '../../theme/appTheme';
import { MarketplaceOffer } from '../../types';

const ORDER_RIVE_ASSET = require('../../../assets/rive/welcome-splash-animation.riv');

export default function MarketplaceCheckoutScreen({ navigation, route }: any) {
  const theme = useAppTheme();
  const snapshot = useMarketplaceStore((s) => s.snapshot);
  const user = useAuthStore((s) => s.user);
  const walletBalance = useWalletStore((s) => s.balance);
  const fetchWalletBalance = useWalletStore((s) => s.fetchBalance);
  const offerId = route.params?.offerId as string | undefined;
  const passedOffer = route.params?.offer as MarketplaceOffer | undefined;
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'external'>('wallet');
  const [customerName, setCustomerName] = useState(user?.username ?? '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone ?? '');
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { riveFile, error: riveError } = useRiveFile(ORDER_RIVE_ASSET);

  useEffect(() => {
    fetchWalletBalance().catch(() => {});
  }, [fetchWalletBalance]);

  const offer = useMemo(() => {
    if (passedOffer) return passedOffer;
    return snapshot?.featuredOffers.find((entry) => entry.id === offerId) ?? null;
  }, [offerId, passedOffer, snapshot?.featuredOffers]);

  if (!offer) {
    return (
      <AppScreen>
        <View style={s.centerWrap}>
          <Text style={[s.missingTitle, { color: theme.text }]}>Checkout indisponible</Text>
          <Text style={[s.missingText, { color: theme.textMuted }]}>Impossible de retrouver l'offre a commander.</Text>
          <Pressable style={[s.backButton, { backgroundColor: theme.surface }]} onPress={() => navigation.goBack()}>
            <Text style={[s.backButtonText, { color: theme.text }]}>Retour</Text>
          </Pressable>
        </View>
      </AppScreen>
    );
  }

  const selectedOffer = offer;
  const maxQuantity = Math.max(1, Math.min(selectedOffer.stock || 1, 10));
  const subtotal = selectedOffer.price * quantity;
  const walletEnough = walletBalance >= subtotal;

  async function submitOrder() {
    if (!customerName.trim()) {
      Alert.alert('Commande', 'Le nom du client est requis.');
      return;
    }

    if (!customerPhone.trim()) {
      Alert.alert('Commande', 'Le numero du client est requis.');
      return;
    }

    if (paymentMethod === 'wallet' && !walletEnough) {
      Alert.alert(
        'Solde insuffisant',
        'Le solde GAME CHANGER est insuffisant pour cette commande. Choisis un paiement externe ou recharge le wallet.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await marketplaceApi.createMarketplaceOrder(selectedOffer.store.slug, {
        payment_method: paymentMethod,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_email: customerEmail.trim() || undefined,
        notes: notes.trim() || undefined,
        currency: selectedOffer.currency,
        items: [
          {
            product_id: selectedOffer.product.id,
            product_name: selectedOffer.product.name,
            unit_price: selectedOffer.price,
            quantity,
            image_url: selectedOffer.imageUrl ?? selectedOffer.product.imageUrl ?? null,
          },
        ],
      });

      navigation.replace('MarketplaceCheckoutSuccess', {
        orderRef: data.order_number,
        quantity,
        offer: selectedOffer,
        total: data.total,
        message: data.message,
        paymentMethod: data.payment_method,
        walletBalance: data.wallet_balance,
      });

      if (typeof data.wallet_balance === 'number') {
        useWalletStore.setState({ balance: data.wallet_balance });
      }
    } catch (error) {
      Alert.alert(
        'Commande impossible',
        getApiErrorMessage(error, "La commande n'a pas pu etre transmise a la boutique."),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppScreen>
      <Modal visible={submitting} transparent animationType="fade">
        <View style={s.modalBackdrop}>
          <View style={[s.modalCard, { backgroundColor: theme.isDark ? 'rgba(12,18,30,0.96)' : 'rgba(255,248,244,0.98)', borderColor: theme.border }]}>
            <View style={s.modalRiveShell}>
              {riveFile && !riveError ? (
                <RiveView
                  file={riveFile}
                  artboardName="Main"
                  stateMachineName="State Machine 1"
                  fit={Fit.Cover}
                  autoPlay
                  style={s.modalRive}
                />
              ) : (
                <View style={[s.modalFallback, { backgroundColor: theme.accentSoft }]}>
                  <Ionicons name="sparkles" size={28} color={theme.accent} />
                </View>
              )}
            </View>
            <Text style={[s.modalTitle, { color: theme.text }]}>Placement de commande</Text>
            <Text style={[s.modalText, { color: theme.textSoft }]}>
              Envoi de la commande a la boutique et preparation de la confirmation.
            </Text>
          </View>
        </View>
      </Modal>

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <AppPageHeader
          eyebrow="Checkout"
          title="Commande boutique"
          subtitle="Valide l'offre avec un flow mobile plus court, plus lisible et plus centre sur l'action."
          onBack={() => navigation.goBack()}
        />

        <AppPanel>
          <View style={s.productCard}>
            {selectedOffer.imageUrl ? (
              <Image source={{ uri: selectedOffer.imageUrl }} style={s.image} resizeMode="cover" />
            ) : (
              <LinearGradient
                colors={theme.isDark ? ['#10213F', '#1D355D'] : ['#D9EAFE', '#B8D8F8']}
                style={s.imageFallback}
              >
                <Text style={s.imageFallbackText}>{selectedOffer.store.name.slice(0, 2).toUpperCase()}</Text>
              </LinearGradient>
            )}

            <View style={s.productInfo}>
              <View style={s.badgeRow}>
                <Chip text={selectedOffer.store.name} />
                <Chip text={`Stock ${selectedOffer.stock}`} muted />
              </View>
              <Text style={[s.productTitle, { color: theme.text }]}>{selectedOffer.title}</Text>
              <Text style={[s.productMeta, { color: theme.textSoft }]}>{selectedOffer.product.name}</Text>
              <Text style={[s.productPrice, { color: theme.accent }]}>
                {selectedOffer.price.toLocaleString()} {selectedOffer.currency}
              </Text>
            </View>
          </View>
        </AppPanel>

        <AppPanel>
          <SectionTitle title="Mode de paiement" />

          <Pressable
            style={[
              s.optionCard,
              {
                backgroundColor: paymentMethod === 'wallet' ? theme.accentSoft : theme.surface,
                borderColor: paymentMethod === 'wallet' ? theme.accent : theme.border,
              },
            ]}
            onPress={() => setPaymentMethod('wallet')}
          >
            <View style={s.optionCopy}>
              <Text style={[s.optionTitle, { color: theme.text }]}>Wallet GAME CHANGER</Text>
              <Text style={[s.optionText, { color: theme.textSoft }]}>
                Solde disponible: {walletBalance.toLocaleString()} XOF
              </Text>
              {!walletEnough ? (
                <Text style={[s.optionWarning, { color: theme.warning }]}>Solde insuffisant pour cette commande.</Text>
              ) : null}
            </View>
            <SelectionDot active={paymentMethod === 'wallet'} />
          </Pressable>

          <Pressable
            style={[
              s.optionCard,
              {
                backgroundColor: paymentMethod === 'external' ? theme.accentSoft : theme.surface,
                borderColor: paymentMethod === 'external' ? theme.accent : theme.border,
              },
            ]}
            onPress={() => setPaymentMethod('external')}
          >
            <View style={s.optionCopy}>
              <Text style={[s.optionTitle, { color: theme.text }]}>Paiement externe</Text>
              <Text style={[s.optionText, { color: theme.textSoft }]}>
                La commande part chez la boutique et le paiement se gere en dehors du wallet.
              </Text>
            </View>
            <SelectionDot active={paymentMethod === 'external'} />
          </Pressable>
        </AppPanel>

        <AppPanel>
          <SectionTitle title="Contact livraison" />
          <Field
            label="Nom du client"
            value={customerName}
            onChangeText={setCustomerName}
            placeholder="Ex: Apollinaire"
          />
          <Field
            label="Telephone"
            value={customerPhone}
            onChangeText={setCustomerPhone}
            placeholder="+225..."
            keyboardType="phone-pad"
          />
          <Field
            label="Email"
            value={customerEmail}
            onChangeText={setCustomerEmail}
            placeholder="Optionnel"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Field
            label="Note boutique"
            value={notes}
            onChangeText={setNotes}
            placeholder="Optionnel"
            multiline
          />
        </AppPanel>

        <AppPanel>
          <SectionTitle title="Quantite" />
          <View style={s.quantityCard}>
            <Pressable
              style={[s.qtyButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={() => setQuantity((prev) => Math.max(1, prev - 1))}
            >
              <Ionicons name="remove" size={18} color={theme.text} />
            </Pressable>
            <View style={[s.qtyValueWrap, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[s.qtyValue, { color: theme.text }]}>{quantity}</Text>
            </View>
            <Pressable
              style={[s.qtyButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={() => setQuantity((prev) => Math.min(maxQuantity, prev + 1))}
            >
              <Ionicons name="add" size={18} color={theme.text} />
            </Pressable>
          </View>
          <Text style={[s.stockHint, { color: theme.textMuted }]}>Stock disponible: {offer.stock}</Text>
        </AppPanel>

        <AppPanel accent={theme.isDark ? ['#0F2645', '#12345F', '#0B1930'] : ['#F0C6AC', '#E59B74', '#CF6D46']}>
          <SectionTitle title="Recapitulatif" light />
          <SummaryRow label="Boutique" value={offer.store.name} />
          <SummaryRow label="Prix unitaire" value={`${offer.price.toLocaleString()} ${offer.currency}`} />
          <SummaryRow label="Quantite" value={String(quantity)} />
          <View style={s.summaryDivider} />
          <SummaryRow label="Total" value={`${subtotal.toLocaleString()} ${offer.currency}`} strong />
        </AppPanel>

        <Pressable
          style={[s.primaryButton, { backgroundColor: theme.accent }, submitting && s.primaryButtonDisabled]}
          onPress={submitOrder}
          disabled={submitting}
        >
          <Text style={s.primaryButtonText}>
            {paymentMethod === 'wallet' ? 'Payer avec mon wallet' : 'Envoyer la commande'}
          </Text>
        </Pressable>
      </ScrollView>
    </AppScreen>
  );
}

function SectionTitle({ title, light }: { title: string; light?: boolean }) {
  const theme = useAppTheme();
  return (
    <Text style={[s.sectionTitle, { color: light ? '#FFFFFF' : theme.text }]}>{title}</Text>
  );
}

function Chip({ text, muted }: { text: string; muted?: boolean }) {
  const theme = useAppTheme();
  return (
    <View
      style={[
        s.chip,
        { backgroundColor: muted ? theme.surface : theme.accentSoft, borderColor: theme.border },
      ]}
    >
      <Text style={[s.chipText, { color: muted ? theme.textSoft : theme.accentText }]}>{text}</Text>
    </View>
  );
}

function SelectionDot({ active }: { active: boolean }) {
  const theme = useAppTheme();
  return (
    <View style={[s.radio, { borderColor: active ? theme.accent : theme.border }, active && { backgroundColor: theme.accent }]} />
  );
}

function Field({
  label,
  multiline,
  ...props
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: 'default' | 'phone-pad' | 'email-address';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  multiline?: boolean;
}) {
  const theme = useAppTheme();
  return (
    <View style={s.fieldWrap}>
      <Text style={[s.fieldLabel, { color: theme.textMuted }]}>{label}</Text>
      <TextInput
        {...props}
        multiline={multiline}
        placeholderTextColor={theme.inputPlaceholder}
        style={[
          s.input,
          multiline && s.textArea,
          { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.text },
        ]}
      />
    </View>
  );
}

function SummaryRow({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <View style={s.summaryRow}>
      <Text style={[s.summaryLabel, strong && s.summaryLabelStrong]}>{label}</Text>
      <Text style={[s.summaryValue, strong && s.summaryValueStrong]}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  content: { paddingBottom: 120 },
  centerWrap: { flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center' },
  missingTitle: { fontFamily: 'Sora_700Bold', fontSize: 22, marginBottom: 10 },
  missingText: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 14, lineHeight: 22, textAlign: 'center', marginBottom: 18 },
  backButton: { borderRadius: 16, paddingHorizontal: 18, paddingVertical: 12 },
  backButtonText: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 14 },
  productCard: { gap: 14 },
  image: { width: '100%', height: 220, borderRadius: 22 },
  imageFallback: { width: '100%', height: 220, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  imageFallbackText: { color: '#67E8F9', fontFamily: 'Sora_700Bold', fontSize: 40 },
  productInfo: {},
  badgeRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 14 },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1 },
  chipText: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 12 },
  productTitle: { fontFamily: 'Sora_700Bold', fontSize: 24, marginBottom: 6 },
  productMeta: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 13, marginBottom: 10 },
  productPrice: { fontFamily: 'Sora_700Bold', fontSize: 22 },
  sectionTitle: { fontFamily: 'Sora_600SemiBold', fontSize: 18, marginBottom: 12 },
  optionCard: {
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  optionCopy: { flex: 1 },
  optionTitle: { fontFamily: 'Sora_600SemiBold', fontSize: 15, marginBottom: 4 },
  optionText: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 12, lineHeight: 18 },
  optionWarning: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 12, marginTop: 6 },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2 },
  fieldWrap: { marginBottom: 12 },
  fieldLabel: { fontFamily: 'HankenGrotesk_700Bold', fontSize: 12, marginBottom: 6 },
  input: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderWidth: 1,
    fontSize: 14,
  },
  textArea: { minHeight: 96, textAlignVertical: 'top' },
  quantityCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qtyButton: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  qtyValueWrap: { minWidth: 84, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  qtyValue: { fontFamily: 'Sora_700Bold', fontSize: 18 },
  stockHint: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 12, marginTop: 8 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 5, gap: 12 },
  summaryLabel: { color: 'rgba(255,255,255,0.72)', fontFamily: 'HankenGrotesk_700Bold', fontSize: 13, flex: 1 },
  summaryValue: { color: '#FFFFFF', fontFamily: 'Sora_600SemiBold', fontSize: 14, flex: 1, textAlign: 'right' },
  summaryLabelStrong: { color: '#FFFFFF', fontSize: 15 },
  summaryValueStrong: { color: '#FFFFFF', fontSize: 18, fontFamily: 'Sora_700Bold' },
  summaryDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.12)', marginVertical: 10 },
  primaryButton: { borderRadius: 20, paddingVertical: 16, alignItems: 'center', marginBottom: 16 },
  primaryButtonDisabled: { opacity: 0.7 },
  primaryButtonText: { color: '#FFFFFF', fontFamily: 'HankenGrotesk_800ExtraBold', fontSize: 15 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5,10,20,0.46)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: { width: '100%', maxWidth: 360, borderRadius: 28, borderWidth: 1, padding: 18 },
  modalRiveShell: { height: 180, borderRadius: 22, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.08)', marginBottom: 16 },
  modalRive: { width: '100%', height: '100%' },
  modalFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  modalTitle: { fontSize: 20, fontWeight: '900', textAlign: 'center', marginBottom: 8 },
  modalText: { fontSize: 14, lineHeight: 21, textAlign: 'center' },
});
