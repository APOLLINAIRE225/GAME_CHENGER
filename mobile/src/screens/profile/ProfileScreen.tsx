import { useEffect, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as walletApi from '../../api/wallet';
import { AppPageHeader, AppPanel, AppScreen } from '../../components/theme/AppChrome';
import { hasAdminAccess } from '../../lib/access';
import { useAuthStore } from '../../store/authStore';
import { useAppTheme } from '../../theme/appTheme';
import { LeaderboardEntry, MatchHistory } from '../../types';

type Tab = 'leaderboard' | 'matches';

const LEVEL_COLORS: Record<string, string> = {
  V1: '#3B82F6', V2: '#8B5CF6', V3: '#F59E0B', V4: '#EF4444',
};

export default function ProfileScreen({ navigation }: any) {
  const theme = useAppTheme();
  const { user, logout } = useAuthStore();
  const [tab, setTab] = useState<Tab>('leaderboard');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [matches, setMatches] = useState<MatchHistory[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const [lbRes, mRes] = await Promise.all([
        walletApi.getLeaderboard(),
        walletApi.getMatchHistory(),
      ]);
      setLeaderboard((lbRes.data as any) ?? []);
      setMatches((mRes.data as any) ?? []);
    } catch {
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function confirmLogout() {
    Alert.alert('Deconnexion', 'Tu veux vraiment te deconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Deconnexion', style: 'destructive', onPress: logout },
    ]);
  }

  return (
    <AppScreen>
      <FlatList
        data={tab === 'leaderboard' ? leaderboard : matches}
        key={tab}
        keyExtractor={(item: any) => String(tab === 'leaderboard' ? item.rank : item.id)}
        renderItem={
          tab === 'leaderboard'
            ? ({ item }) => <LeaderboardRow item={item} currentUsername={user?.username} />
            : ({ item }) => <MatchRow item={item} />
        }
        contentContainerStyle={s.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.accent} />}
        ListHeaderComponent={
          <>
            <AppPageHeader
              eyebrow="Profile"
              title={user?.username || 'Player'}
              subtitle={user?.email || 'Compte GAME CHANGER'}
            />

            <AppPanel accent={theme.isDark ? ['#0D2545', '#11325C', '#0A1730'] : ['#F0C6AC', '#E59B74', '#CF6D46']}>
              <View style={s.userHero}>
                <View style={s.avatar}>
                  <Text style={s.avatarText}>{user?.username?.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={s.userHeroCopy}>
                  <Text style={s.userEyebrow}>Account overview</Text>
                  <Text style={s.userName}>{user?.username}</Text>
                  <Text style={s.userEmail}>{user?.email}</Text>
                </View>
              </View>

              <View style={s.actionRow}>
                {hasAdminAccess(user?.role) ? (
                  <TouchableOpacity style={s.heroAction} onPress={() => navigation.navigate('Admin')}>
                    <Text style={s.heroActionLabel}>Panel</Text>
                    <Text style={s.heroActionValue}>Admin</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity style={s.heroAction} onPress={confirmLogout}>
                  <Text style={s.heroActionLabel}>Session</Text>
                  <Text style={s.heroActionValue}>Deconnexion</Text>
                </TouchableOpacity>
              </View>
            </AppPanel>

            <AppPanel>
              <Text style={[s.legalHeading, { color: theme.text }]}>Legal</Text>
              <TouchableOpacity
                style={[s.legalRow, { borderColor: theme.border, backgroundColor: theme.surface }]}
                onPress={() => navigation.navigate('PrivacyPolicy')}
              >
                <View>
                  <Text style={[s.legalTitle, { color: theme.text }]}>Privacy Policy</Text>
                  <Text style={[s.legalCopy, { color: theme.textMuted }]}>
                    Data handling, Google access and YouTube-related usage.
                  </Text>
                </View>
                <Text style={[s.legalArrow, { color: theme.accent }]}>›</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.legalRow, { borderColor: theme.border, backgroundColor: theme.surface }]}
                onPress={() => navigation.navigate('TermsOfService')}
              >
                <View>
                  <Text style={[s.legalTitle, { color: theme.text }]}>Terms of Service</Text>
                  <Text style={[s.legalCopy, { color: theme.textMuted }]}>
                    Rules for account use, rewards, payments and integrations.
                  </Text>
                </View>
                <Text style={[s.legalArrow, { color: theme.accent }]}>›</Text>
              </TouchableOpacity>
            </AppPanel>

            <AppPanel>
              <View style={[s.tabs, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <TouchableOpacity
                  style={[s.tabBtn, tab === 'leaderboard' && { backgroundColor: theme.accent }]}
                  onPress={() => setTab('leaderboard')}
                >
                  <Text style={[s.tabText, { color: tab === 'leaderboard' ? '#FFFFFF' : theme.textMuted }]}>
                    Classement
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.tabBtn, tab === 'matches' && { backgroundColor: theme.accent }]}
                  onPress={() => setTab('matches')}
                >
                  <Text style={[s.tabText, { color: tab === 'matches' ? '#FFFFFF' : theme.textMuted }]}>
                    Mes parties
                  </Text>
                </TouchableOpacity>
              </View>
            </AppPanel>
          </>
        }
        ListEmptyComponent={!loading ? <Text style={[s.empty, { color: theme.textMuted }]}>{tab === 'leaderboard' ? 'Aucune donnee' : 'Aucune partie jouee'}</Text> : null}
      />
    </AppScreen>
  );
}

function LeaderboardRow({
  item,
  currentUsername,
}: {
  item: LeaderboardEntry;
  currentUsername?: string;
}) {
  const theme = useAppTheme();
  const isMe = item.username === currentUsername;
  return (
    <View style={[s.row, { backgroundColor: theme.surface, borderColor: theme.border }, isMe && { borderColor: theme.accent }]}>
      <Text style={[s.rank, { color: item.rank <= 3 ? theme.accent : theme.textMuted }]}>
        {item.rank === 1 ? '🥇' : item.rank === 2 ? '🥈' : item.rank === 3 ? '🥉' : `#${item.rank}`}
      </Text>
      <Text style={[s.username, { color: isMe ? theme.accent : theme.text }]}>
        {item.username}{isMe ? ' (moi)' : ''}
      </Text>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={s.won}>{Number(item.total_won).toLocaleString()} XAF</Text>
        <Text style={[s.wins, { color: theme.textMuted }]}>{item.wins} victoire{item.wins !== 1 ? 's' : ''}</Text>
      </View>
    </View>
  );
}

function MatchRow({ item }: { item: MatchHistory }) {
  const theme = useAppTheme();
  const isWin = item.result === 'win';
  const levelColor = LEVEL_COLORS[item.level] ?? '#64748B';

  return (
    <View style={[s.row, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={[s.levelPill, { backgroundColor: `${levelColor}18`, borderColor: `${levelColor}40` }]}>
        <Text style={[s.levelPillText, { color: levelColor }]}>{item.level}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.matchMain, { color: theme.text }]}>Rang #{item.rank} · Score {item.score} pts</Text>
        <Text style={[s.matchMeta, { color: theme.textMuted }]}>
          Mise {Number(item.mise).toLocaleString()} XAF · {new Date(item.created_at).toLocaleDateString('fr-FR')}
        </Text>
      </View>
      <View style={[s.resultPill, { backgroundColor: isWin ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)' }]}>
        <Text style={[s.resultText, { color: isWin ? '#10B981' : '#EF4444' }]}>
          {isWin ? `+${Number(item.prize).toLocaleString()}` : 'Perdu'}
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  list: {
    paddingBottom: 36,
  },
  userHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 14,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontFamily: 'Sora_700Bold',
    fontSize: 28,
  },
  userHeroCopy: {
    flex: 1,
  },
  userEyebrow: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
    letterSpacing: 1.2,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  userName: {
    color: '#FFFFFF',
    fontFamily: 'Sora_700Bold',
    fontSize: 22,
    marginBottom: 4,
  },
  userEmail: {
    color: 'rgba(255,255,255,0.82)',
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 13,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  legalHeading: {
    fontFamily: 'Sora_700Bold',
    fontSize: 18,
    marginBottom: 12,
  },
  legalRow: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  legalTitle: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 15,
    marginBottom: 4,
  },
  legalCopy: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 12,
    maxWidth: 240,
  },
  legalArrow: {
    fontFamily: 'Sora_700Bold',
    fontSize: 28,
    lineHeight: 28,
  },
  heroAction: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 18,
    padding: 14,
  },
  heroActionLabel: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
    marginBottom: 8,
  },
  heroActionValue: {
    color: '#FFFFFF',
    fontFamily: 'Sora_700Bold',
    fontSize: 17,
  },
  tabs: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
  tabText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 10,
  },
  rank: {
    width: 40,
    fontFamily: 'HankenGrotesk_800ExtraBold',
    fontSize: 16,
  },
  username: {
    flex: 1,
    fontFamily: 'Sora_600SemiBold',
    fontSize: 15,
  },
  won: {
    color: '#10B981',
    fontFamily: 'HankenGrotesk_800ExtraBold',
    fontSize: 14,
  },
  wins: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 12,
  },
  levelPill: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  levelPillText: {
    fontFamily: 'HankenGrotesk_800ExtraBold',
    fontSize: 12,
  },
  matchMain: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 14,
  },
  matchMeta: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 12,
    marginTop: 4,
  },
  resultPill: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  resultText: {
    fontFamily: 'HankenGrotesk_800ExtraBold',
    fontSize: 12,
  },
  empty: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 28,
  },
});
