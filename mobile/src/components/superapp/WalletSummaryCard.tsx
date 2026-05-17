import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../theme/appTheme';

export default function WalletSummaryCard({
  balance,
  coinsBalance,
  cashbackBalance,
  onDeposit,
  onWithdraw,
  onHistory,
  onTransfer,
  onBonus,
}: {
  balance: number;
  coinsBalance: number;
  cashbackBalance: number;
  onDeposit: () => void;
  onWithdraw: () => void;
  onHistory: () => void;
  onTransfer: () => void;
  onBonus: () => void;
}) {
  const theme = useAppTheme();
  const cardStyle = theme.isDark
    ? { backgroundColor: theme.surface, borderColor: theme.border }
    : {
        backgroundColor: 'rgba(255, 247, 242, 0.72)',
        borderColor: 'rgba(194, 96, 64, 0.14)',
        shadowColor: 'rgba(194, 96, 64, 0.12)',
      };
  const secondaryActionStyle = theme.isDark
    ? { backgroundColor: theme.surfaceAlt }
    : { backgroundColor: 'rgba(255,255,255,0.44)' };
  const labelColor = theme.isDark ? '#C1C6D7' : '#6B7280';
  const coinsColor = theme.isDark ? '#00DBE7' : '#0058BC';
  const cashbackColor = theme.isDark ? '#C1C6D7' : '#6B7280';

  return (
    <View style={[s.card, cardStyle]}>
      <View style={s.blurBlob} />
      
      <View style={s.topRow}>
        <View>
          <Text style={[s.label, { color: labelColor }]}>TOTAL BALANCE</Text>
          <Text style={[s.balance, { color: theme.accent }]}>{balance.toLocaleString()} XAF</Text>
        </View>
        <View style={s.rightMetrics}>
          <Pressable style={s.coinsPill} onPress={onBonus}>
            <Ionicons name="star" size={14} color={coinsColor} />
            <Text style={[s.coinsText, { color: coinsColor }]}>{coinsBalance.toLocaleString()} COINS</Text>
          </Pressable>
          <Text style={[s.cashbackText, { color: cashbackColor }]}>+{cashbackBalance.toLocaleString()} CASHBACK</Text>
        </View>
      </View>

      <View style={s.actionsRow}>
        <Pressable style={({ pressed }) => [s.primaryAction, pressed && s.pressed]} onPress={onDeposit}>
          <Ionicons name="add-circle" size={24} color="#FFFFFF" />
          <Text style={s.primaryActionText}>DEPOSIT</Text>
        </Pressable>
        <Pressable style={({ pressed }) => [s.secondaryAction, secondaryActionStyle, pressed && s.pressed]} onPress={onWithdraw}>
          <Ionicons name="wallet" size={24} color={theme.text} />
          <Text style={[s.secondaryActionText, { color: theme.text }]}>WITHDRAW</Text>
        </Pressable>
        <Pressable style={({ pressed }) => [s.secondaryAction, secondaryActionStyle, pressed && s.pressed]} onPress={onTransfer}>
          <Ionicons name="swap-horizontal" size={24} color={theme.text} />
          <Text style={[s.secondaryActionText, { color: theme.text }]}>TRANSFER</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: 32,
    padding: 24,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: 'rgba(0,0,0,0.1)',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 10,
    marginTop: 4,
    marginBottom: 24,
  },
  blurBlob: {
    position: 'absolute',
    top: -64,
    right: -64,
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: 'rgba(194, 96, 64, 0.12)',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  label: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 12,
    letterSpacing: 1,
    marginBottom: 4,
  },
  balance: {
    fontFamily: 'Sora_700Bold',
    fontSize: 32,
  },
  rightMetrics: {
    alignItems: 'flex-end',
    gap: 4,
  },
  coinsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  coinsText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 12,
  },
  cashbackText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  primaryAction: {
    flex: 1,
    backgroundColor: '#C26040',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    gap: 8,
  },
  primaryActionText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
    color: '#FFFFFF',
  },
  secondaryAction: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    gap: 8,
  },
  secondaryActionText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.9,
  },
});
