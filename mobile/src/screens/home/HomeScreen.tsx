import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getApiErrorMessage } from '../../api/client';
import * as youtubeTasksApi from '../../api/youtubeTasks';
import LiveArenaStats from '../../components/superapp/LiveArenaStats';
import MissionCard from '../../components/superapp/MissionCard';
import ReferralCard from '../../components/superapp/ReferralCard';
import RiveQuickPlayCard from '../../components/superapp/RiveQuickPlayCard';
import RiveSpotlightCard from '../../components/superapp/RiveSpotlightCard';
import StorefrontCard from '../../components/superapp/StorefrontCard';
import SuperHeroHeader from '../../components/superapp/SuperHeroHeader';
import WalletSummaryCard from '../../components/superapp/WalletSummaryCard';
import { useGameSocket } from '../../hooks/useGameSocket';
import { useMarketplaceStore } from '../../store/marketplaceStore';
import { useAuthStore } from '../../store/authStore';
import { useSpinWheelStore } from '../../store/spinWheelStore';
import { useWalletStore } from '../../store/walletStore';
import { useAppTheme } from '../../theme/appTheme';
import { LiveFeedItem, LiveSnapshotPayload, YouTubeTask } from '../../types';

const AVATAR_RIVE_ASSET = require('../../../assets/rive/avatar-pack-use-case.riv');
const VEHICLES_RIVE_ASSET = require('../../../assets/rive/vehicles.riv');

export default function HomeScreen({ navigation }: any) {
  const theme = useAppTheme();
  const user = useAuthStore((s) => s.user);

  const wallet = useWalletStore();
  const marketplace = useMarketplaceStore();

  const spinStatus = useSpinWheelStore((s) => s.status);
  const fetchSpinStatus = useSpinWheelStore((s) => s.fetchStatus);

  const { socket, connect, subscribeLiveDashboard } = useGameSocket();

  const [liveSnapshot, setLiveSnapshot] =
    useState<LiveSnapshotPayload | null>(null);
  const [youtubeTasks, setYouTubeTasks] = useState<YouTubeTask[]>([]);

  useEffect(() => {
    wallet.fetchBalance().catch(() => {});

    marketplace.fetchSnapshot().catch((error) => {
      Alert.alert(
        'Marketplace',
        getApiErrorMessage(error, 'Chargement des offres impossible.')
      );
    });

    fetchSpinStatus().catch(() => {});

    youtubeTasksApi.getYouTubeTasks().then(({ data }) => {
      setYouTubeTasks(Array.isArray(data) ? data : []);
    }).catch(() => {});

    connect();
    subscribeLiveDashboard();

    const onSnapshot = (data: LiveSnapshotPayload) => {
      setLiveSnapshot(data);
    };

    const onFeed = (item: LiveFeedItem) => {
      setLiveSnapshot((prev) => {
        if (!prev) return prev;

        const feed = [
          item,
          ...prev.feed.filter((entry) => entry.id !== item.id),
        ].slice(0, 10);

        return { ...prev, feed };
      });
    };

    socket.on('live_snapshot', onSnapshot);
    socket.on('live_feed', onFeed);

    return () => {
      socket.off('live_snapshot', onSnapshot);
      socket.off('live_feed', onFeed);
    };
  }, []);

  const refreshing = wallet.loading || marketplace.loading;
  const streakCount = spinStatus?.streakCount ?? 1;
  const motionUnlocked = wallet.balance > 0 || streakCount >= 3;
  const motionStatusLabel = motionUnlocked
    ? `LIVE • ${Math.max(streakCount, 1)} DAY STREAK`
    : 'PAUSED • BUILD YOUR STREAK';

  const topStores = marketplace.snapshot?.stores?.slice(0, 3) ?? [];
  const activePlayers = liveSnapshot?.stats?.activePlayers ?? 124;
  const livePayout = liveSnapshot?.stats?.livePayout ?? 12492;
  const homeTitle = user?.username?.trim() || 'player';

  async function onRefresh() {
    await Promise.allSettled([
      wallet.fetchBalance(),
      marketplace.fetchSnapshot(),
      fetchSpinStatus(),
      youtubeTasksApi.getYouTubeTasks().then(({ data }) => setYouTubeTasks(Array.isArray(data) ? data : [])),
    ]);

    subscribeLiveDashboard();
  }

  return (
    <SafeAreaView style={[s.screen, { backgroundColor: theme.background }]} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.accent}
          />
        }
      >
        <View style={s.page}>
          <SuperHeroHeader
            username={homeTitle}
            streakCount={streakCount}
            balance={wallet.balance}
            onPressMenu={() => Alert.alert('Menu', 'Menu super app')}
            onPressNotifications={() =>
              Alert.alert('Notifications', 'Centre de notifications')
            }
            onPressProfile={() => navigation.navigate('Profile')}
          />

          <LinearGradient
            colors={
              theme.isDark
                ? ['#132848', '#0B1830', '#08111D']
                : ['#E58C61', '#D9754D', '#BF5C3D']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.heroBand}
          >
            <View style={s.heroBandTop}>
              <View style={s.heroCopy}>
                <Text style={s.heroEyebrow}>HOME CONTROL</Text>
                <Text style={s.heroHeadline}>Une home plus claire pour jouer, suivre et convertir.</Text>
                <Text style={s.heroBody}>
                  Ton espace met en avant le momentum, les jeux actifs et les offres utiles sans casser le flow.
                </Text>
              </View>
              <View style={s.heroAside}>
                <Text style={s.heroAsideLabel}>Live payout</Text>
                <Text style={s.heroAsideValue}>{livePayout.toLocaleString()} XAF</Text>
                <Text style={s.heroAsideMeta}>{activePlayers} joueurs actifs</Text>
              </View>
            </View>

            <View style={s.heroStatsRow}>
              <InsightCard
                label="Wallet"
                value={`${wallet.balance.toLocaleString()} XAF`}
                tone="light"
              />
              <InsightCard
                label="Streak"
                value={`${Math.max(streakCount, 1)} jours`}
                tone="warm"
              />
              <InsightCard
                label="Stores"
                value={`${topStores.length} connectes`}
                tone="light"
              />
            </View>
          </LinearGradient>

          <WalletSummaryCard
            balance={wallet.balance}
            coinsBalance={0}
            cashbackBalance={0}
            onDeposit={() =>
              navigation.navigate('Wallet', { screen: 'DepositAmount' })
            }
            onWithdraw={() =>
              navigation.navigate('Wallet', { screen: 'WithdrawalAmount' })
            }
            onHistory={() =>
              navigation.navigate('Wallet', { screen: 'DepositHistory' })
            }
            onTransfer={() =>
              Alert.alert(
                'Transfert',
                'Le module de transfert arrive dans une prochaine passe.'
              )
            }
            onBonus={() =>
              navigation.navigate('Play', { screen: 'SpinWheelHome' })
            }
          />

          <SectionShell
            title="Play Deck"
            meta="Live arcade"
            subtitle="Les experiences les plus visibles sont regroupees ici pour declencher l'action rapidement."
          >
            <RiveSpotlightCard
              riveSource={AVATAR_RIVE_ASSET}
              artboardName="Avatar 1"
              stateMachineName="avatar"
              onPress={() => navigation.navigate('Play', { screen: 'SpinWheelHome' })}
            />

            <View style={s.gameGrid}>
              <RiveQuickPlayCard
                title="Route Magic"
                subtitle="Runner motion scales with your wallet momentum."
                badge="RIVE RUNNER"
                colors={['#22D3EE', '#2563EB']}
                riveSource={VEHICLES_RIVE_ASSET}
                stateMachineName="bumpy"
                active={wallet.balance >= 1000 || streakCount >= 5}
                numericInputValue={Math.min(100, Math.max(0, wallet.balance / 100))}
                booleanInputs={['active', 'isActive', 'enabled']}
                numberInputs={['speed', 'progress', 'level', 'amount']}
                statusLabel={
                  wallet.balance >= 1000 || streakCount >= 5
                    ? 'BOOSTED • RUNNER HOT'
                    : 'IDLE • TOP UP OR STREAK'
                }
                onPress={() => navigation.navigate('Play', { screen: 'V4GameHub' })}
              />

              <RiveQuickPlayCard
                title="Spin & Win"
                subtitle="Rive motion reacts to your wallet and streak."
                badge="RIVE STATE"
                colors={['#F59E0B', '#FB7185']}
                riveSource={VEHICLES_RIVE_ASSET}
                stateMachineName="bumpy"
                active={motionUnlocked}
                numericInputValue={Math.min(100, Math.max(0, streakCount * 10))}
                booleanInputs={['active', 'isActive', 'enabled']}
                numberInputs={['speed', 'progress', 'level', 'amount']}
                statusLabel={motionStatusLabel}
                onPress={() =>
                  navigation.navigate('Play', { screen: 'SpinWheelHome' })
                }
              />
            </View>
          </SectionShell>

          <SectionShell
            title="Live Pulse"
            meta="Realtime arena"
            subtitle="Vue immediate de l'activite live, utile pour donner de l'energie au home."
          >
            <View style={s.pulseGrid}>
              <MiniMetric
                label="Arena live"
                value={`${activePlayers}`}
                hint="active players"
                accent={theme.isDark ? '#7DE3FF' : '#B85E3C'}
              />
              <MiniMetric
                label="Momentum"
                value={`${Math.max(streakCount, 1)}d`}
                hint="current streak"
                accent={theme.isDark ? '#F7B733' : '#D97706'}
              />
            </View>
            <LiveArenaStats snapshot={liveSnapshot} />
          </SectionShell>

          <SectionShell
            title="Rewards Marketplace"
            meta={
              marketplace.snapshot?.connected
                ? 'Heartbeat connected'
                : 'Awaiting shops'
            }
            subtitle="Chaque boutique garde sa propre card et son propre produit phare pour eviter de melanger les catalogues."
          >
            <View style={s.storeList}>
              {topStores.length > 0 ? (
                topStores.map((store) => (
                  <StorefrontCard
                    key={store.id}
                    store={store}
                    onPress={() =>
                      navigation.navigate('Shop', {
                        screen: 'StoreDetails',
                        params: { storeId: store.id, store },
                      })
                    }
                  />
                ))
              ) : (
                <Text style={[s.storeEmpty, { color: theme.textMuted, borderColor: theme.border }]}>
                  Les boutiques partenaires apparaitront ici apres configuration
                  du gateway.
                </Text>
              )}
            </View>
          </SectionShell>

          <SectionShell
            title="Growth Layer"
            meta="Missions"
            subtitle="La retention et la conversion sont traitees comme une vraie couche produit, pas comme des cartes perdues en bas de page."
          >
            <View style={s.growthHero}>
              <Text style={[s.growthHeroTitle, { color: theme.text }]}>
                Accelere ta progression avec des actions courtes et visibles.
              </Text>
              <Text style={[s.growthHeroBody, { color: theme.textSoft }]}>
                Missions, bonus et referral se regroupent dans un meme bloc pour rendre la progression plus concrete.
              </Text>
            </View>

            <View style={s.growthRow}>
              {youtubeTasks.slice(0, 2).map((task) => (
                <View key={task.id} style={s.growthCard}>
                  <MissionCard
                    title={task.title}
                    reward={`${Number(task.reward_amount).toLocaleString()} XAF`}
                    onPress={() => navigation.navigate('YouTubeTask', { taskId: task.id, task })}
                  />
                </View>
              ))}
              {youtubeTasks.length === 0 ? (
                <Text style={[s.storeEmpty, { color: theme.textMuted, borderColor: theme.border }]}>
                  Aucune mission YouTube active pour le moment.
                </Text>
              ) : null}
              <View style={s.growthCard}>
                <MissionCard title="Buy item" reward="cashback 5%" />
              </View>
              <View style={s.growthCard}>
                <ReferralCard
                  title="Invite a friend"
                  subtitle="Earn 500 XAF bonus and track referral rewards."
                />
              </View>
            </View>
          </SectionShell>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionShell({
  title,
  meta,
  subtitle,
  children,
}: {
  title: string;
  meta: string;
  subtitle: string;
  children: ReactNode;
}) {
  const theme = useAppTheme();
  const cardStyle = theme.isDark
    ? {
        backgroundColor: 'rgba(24, 28, 35, 0.72)',
        borderColor: 'rgba(255,255,255,0.08)',
      }
    : {
        backgroundColor: 'rgba(255, 250, 246, 0.74)',
        borderColor: 'rgba(194, 96, 64, 0.10)',
      };

  return (
    <View style={[s.sectionShell, cardStyle]}>
      <View style={s.sectionHeader}>
        <View style={s.sectionTitleBlock}>
          <Text style={[s.sectionTitle, { color: theme.text }]}>{title}</Text>
          <Text style={[s.sectionSubtitle, { color: theme.textSoft }]}>
            {subtitle}
          </Text>
        </View>
        <Text style={[s.sectionMeta, { color: theme.accent }]}>{meta.toUpperCase()}</Text>
      </View>
      {children}
    </View>
  );
}

function InsightCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'light' | 'warm';
}) {
  return (
    <View
      style={[
        s.insightCard,
        tone === 'warm' ? s.insightCardWarm : s.insightCardLight,
      ]}
    >
      <Text style={s.insightLabel}>{label}</Text>
      <Text style={s.insightValue}>{value}</Text>
    </View>
  );
}

function MiniMetric({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  accent: string;
}) {
  const theme = useAppTheme();
  return (
    <View
      style={[
        s.miniMetric,
        {
          backgroundColor: theme.isDark
            ? 'rgba(8, 17, 29, 0.88)'
            : 'rgba(255,255,255,0.72)',
          borderColor: theme.border,
        },
      ]}
    >
      <Text style={[s.miniMetricLabel, { color: theme.textMuted }]}>{label}</Text>
      <Text style={[s.miniMetricValue, { color: accent }]}>{value}</Text>
      <Text style={[s.miniMetricHint, { color: theme.textSoft }]}>{hint}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingBottom: 132,
  },
  page: {
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  heroBand: {
    borderRadius: 32,
    padding: 22,
    marginBottom: 22,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 24,
    elevation: 8,
  },
  heroBandTop: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 16,
  },
  heroCopy: {
    flex: 1.2,
  },
  heroEyebrow: {
    color: '#FFE7D8',
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  heroHeadline: {
    color: '#FFFFFF',
    fontFamily: 'Sora_700Bold',
    fontSize: 24,
    lineHeight: 32,
    marginBottom: 8,
  },
  heroBody: {
    color: 'rgba(255,255,255,0.8)',
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 14,
    lineHeight: 21,
  },
  heroAside: {
    width: 118,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    padding: 14,
    justifyContent: 'space-between',
  },
  heroAsideLabel: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'HankenGrotesk_600SemiBold',
    fontSize: 11,
    marginBottom: 8,
  },
  heroAsideValue: {
    color: '#FFFFFF',
    fontFamily: 'Sora_700Bold',
    fontSize: 18,
    lineHeight: 24,
  },
  heroAsideMeta: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'HankenGrotesk_600SemiBold',
    fontSize: 12,
    marginTop: 8,
  },
  heroStatsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  insightCard: {
    flex: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  insightCardLight: {
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  insightCardWarm: {
    backgroundColor: 'rgba(255,231,216,0.18)',
  },
  insightLabel: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'HankenGrotesk_600SemiBold',
    fontSize: 11,
    marginBottom: 5,
  },
  insightValue: {
    color: '#FFFFFF',
    fontFamily: 'Sora_700Bold',
    fontSize: 14,
    lineHeight: 18,
  },
  sectionShell: {
    borderRadius: 30,
    borderWidth: 1,
    padding: 18,
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  sectionTitleBlock: {
    flex: 1,
  },
  sectionTitle: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 22,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 13,
    lineHeight: 20,
  },
  sectionMeta: {
    fontFamily: 'HankenGrotesk_800ExtraBold',
    fontSize: 11,
    letterSpacing: 1,
    textAlign: 'right',
    maxWidth: 110,
  },
  gameGrid: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 4,
  },
  pulseGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  miniMetric: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
  },
  miniMetricLabel: {
    fontFamily: 'HankenGrotesk_600SemiBold',
    fontSize: 11,
    marginBottom: 6,
  },
  miniMetricValue: {
    fontFamily: 'Sora_700Bold',
    fontSize: 22,
    marginBottom: 4,
  },
  miniMetricHint: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 12,
  },
  storeList: {
    gap: 10,
  },
  storeEmpty: {
    fontFamily: 'HankenGrotesk_400Regular',
    fontSize: 14,
    lineHeight: 22,
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.34)',
  },
  growthHero: {
    marginBottom: 14,
  },
  growthHeroTitle: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 18,
    lineHeight: 26,
    marginBottom: 6,
  },
  growthHeroBody: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 13,
    lineHeight: 20,
  },
  growthRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
    paddingBottom: 6,
  },
  growthCard: {
    width: '50%',
    paddingHorizontal: 6,
    paddingBottom: 12,
  },
});
