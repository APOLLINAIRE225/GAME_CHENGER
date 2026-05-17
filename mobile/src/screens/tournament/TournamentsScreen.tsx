import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Alert, ActivityIndicator, FlatList,
} from 'react-native';
import { AppPageHeader, AppPanel, AppScreen } from '../../components/theme/AppChrome';
import { getCurrentTournament } from '../../api/tournament';
import { useGameSocket } from '../../hooks/useGameSocket';
import { useAuthStore } from '../../store/authStore';
import { useWalletStore } from '../../store/walletStore';
import { useAppTheme } from '../../theme/appTheme';
import {
  TournamentLevel, LEVEL_CONFIG,
  JoinedPayload, LobbyUpdatePayload, CountdownPayload, RoundStartPayload,
} from '../../types';

type LobbyState = {
  tournamentId: string;
  prize: number;
  level: TournamentLevel;
  players: { username: string; userId: string }[];
  countdown: number | null;
};

const LEVEL_COLORS: Record<TournamentLevel, string> = {
  V1: '#3B82F6',
  V2: '#8B5CF6',
  V3: '#F59E0B',
  V4: '#EF4444',
  V5: '#22D3EE',
};

export default function TournamentsScreen({ navigation }: any) {
  const theme = useAppTheme();
  const balance = useWalletStore((s) => s.balance);
  const fetchBalance = useWalletStore((s) => s.fetchBalance);
  const user = useAuthStore((s) => s.user);

  const [joining, setJoining] = useState<TournamentLevel | null>(null);
  const [lobby, setLobby] = useState<LobbyState | null>(null);
  const [resumableTournamentId, setResumableTournamentId] = useState<string | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const handleSessionReplaced = useCallback(() => {
    setLobby(null);
    setJoining(null);
  }, []);

  const { socket, connect, joinTournament } = useGameSocket({ onSessionReplaced: handleSessionReplaced });

  useEffect(() => {
    getCurrentTournament()
      .then(({ data }: any) => {
        if (data?.id) setResumableTournamentId(data.id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    connect();

    const onJoined = (data: JoinedPayload) => {
      setJoining(null);
      setLobby({
        tournamentId: data.tournamentId,
        prize: data.prize,
        level: data.level as TournamentLevel,
        players: [],
        countdown: null,
      });
    };

    const onLobbyUpdate = (data: LobbyUpdatePayload) => {
      setLobby((prev) => prev ? { ...prev, players: data.players } : prev);
    };

    const onCountdown = (data: CountdownPayload) => {
      setLobby((prev) => prev ? { ...prev, countdown: data.seconds } : prev);
      if (countdownRef.current) clearInterval(countdownRef.current);
      let remaining = data.seconds;
      countdownRef.current = setInterval(() => {
        remaining -= 1;
        setLobby((prev) => prev ? { ...prev, countdown: remaining } : prev);
        if (remaining <= 0 && countdownRef.current) clearInterval(countdownRef.current);
      }, 1000);
    };

    const onRoundStart = (data: RoundStartPayload) => {
      if (countdownRef.current) clearInterval(countdownRef.current);
      const tournamentId = lobby?.tournamentId;
      const level = lobby?.level;
      setLobby(null);
      navigation.navigate('Game', { tournamentId, level, resumed: false });
    };

    const onError = (data: { message: string }) => {
      setJoining(null);
      Alert.alert('Erreur', data.message);
    };

    const onCancelled = () => {
      setLobby(null);
      setJoining(null);
      fetchBalance();
      Alert.alert('Tournoi annule', 'Pas assez de joueurs — rembourse.');
    };

    socket.on('joined', onJoined);
    socket.on('lobby_update', onLobbyUpdate);
    socket.on('countdown', onCountdown);
    socket.on('round_start', onRoundStart);
    socket.on('error', onError);
    socket.on('tournament_cancelled', onCancelled);

    return () => {
      socket.off('joined', onJoined);
      socket.off('lobby_update', onLobbyUpdate);
      socket.off('countdown', onCountdown);
      socket.off('round_start', onRoundStart);
      socket.off('error', onError);
      socket.off('tournament_cancelled', onCancelled);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [socket, lobby?.tournamentId, lobby?.level, navigation, connect, fetchBalance]);

  function handleJoin(level: TournamentLevel) {
    if (level === 'V4') {
      navigation.navigate('V4GameHub');
      return;
    }
    if (level === 'V5') {
      navigation.navigate('SpinWheelHome');
      return;
    }

    const config = LEVEL_CONFIG[level];
    if (balance < config.mise) {
      Alert.alert('Solde insuffisant', `Il te faut ${config.mise.toLocaleString()} XAF pour ce niveau.`);
      return;
    }
    setJoining(level);
    joinTournament(level);
  }

  function handleResume() {
    if (!resumableTournamentId) return;
    navigation.navigate('Game', { tournamentId: resumableTournamentId, resumed: true });
  }

  function handleLeaveLobby() {
    setLobby(null);
    setJoining(null);
    if (countdownRef.current) clearInterval(countdownRef.current);
  }

  if (lobby) {
    const config = LEVEL_CONFIG[lobby.level];
    return (
      <AppScreen>
        <View style={s.lobbyWrap}>
          <AppPageHeader
            eyebrow="Lobby"
            title={`Salle ${lobby.level}`}
            subtitle={`${lobby.players.length} / ${config.maxPlayers} joueurs · ${lobby.prize.toLocaleString()} XAF`}
          />

          <AppPanel accent={theme.isDark ? ['#12233C', '#172E4C', '#0A1628'] : ['#E9B798', '#DB8C64', '#C86A43']}>
            <View style={s.lobbyHero}>
              <Text style={[s.lobbyLevel, { color: '#FFFFFF' }]}>{lobby.level}</Text>
              {lobby.countdown !== null ? (
                <View style={s.countdownBox}>
                  <Text style={s.countdownLabel}>Depart dans</Text>
                  <Text style={s.countdownNum}>{lobby.countdown}s</Text>
                </View>
              ) : (
                <ActivityIndicator color="#FFFFFF" style={{ marginTop: 16 }} />
              )}
            </View>
          </AppPanel>

          <AppPanel>
            <FlatList
              data={lobby.players}
              keyExtractor={(p) => p.userId}
              renderItem={({ item, index }) => (
                <View style={[s.playerRow, { borderBottomColor: theme.border }]}>
                  <Text style={[s.playerNum, { color: theme.textMuted }]}>{index + 1}</Text>
                  <Text style={[s.playerName, { color: item.username === user?.username ? theme.accent : theme.text }]}>
                    {item.username}{item.username === user?.username ? ' (toi)' : ''}
                  </Text>
                </View>
              )}
              scrollEnabled={false}
              ListEmptyComponent={<Text style={[s.empty, { color: theme.textMuted }]}>En attente de joueurs...</Text>}
            />
          </AppPanel>

          <TouchableOpacity style={[s.leaveBtn, { backgroundColor: theme.surface, borderColor: theme.border }]} onPress={handleLeaveLobby}>
            <Text style={s.leaveBtnText}>Quitter la salle</Text>
          </TouchableOpacity>
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <ScrollView contentContainerStyle={s.content}>
        <AppPageHeader
          eyebrow="Tournament hub"
          title="Rejoindre un tournoi"
          subtitle={`Solde actuel : ${balance.toLocaleString()} XAF`}
        />

        {resumableTournamentId && (
          <AppPanel>
            <TouchableOpacity style={[s.resumeBtn, { backgroundColor: theme.accentSoft, borderColor: theme.border }]} onPress={handleResume}>
              <Text style={[s.resumeText, { color: theme.accentText }]}>Reprendre ma partie en cours</Text>
            </TouchableOpacity>
          </AppPanel>
        )}

        {(Object.keys(LEVEL_CONFIG) as TournamentLevel[]).map((level) => {
          const config = LEVEL_CONFIG[level];
          const canAfford = balance >= config.mise;
          const isJoining = joining === level;
          const color = LEVEL_COLORS[level];
          const isRouteMagic = level === 'V4';
          const isSpinWheel = level === 'V5';

          return (
            <AppPanel key={level}>
              <View style={s.levelHeader}>
                <Text style={[s.levelName, { color }]}>{level}</Text>
                <View style={[s.levelBadge, { backgroundColor: `${color}16` }]}>
                  <Text style={[s.levelBadgeText, { color }]}>
                    {isRouteMagic ? 'Solo V4' : isSpinWheel ? 'Daily Spin' : `${config.maxPlayers} joueurs max`}
                  </Text>
                </View>
              </View>

              <View style={s.levelStats}>
                <View style={s.levelStat}>
                  <Text style={[s.levelStatLabel, { color: theme.textMuted }]}>Mise</Text>
                  <Text style={[s.levelStatVal, { color: theme.text }]}>{config.mise.toLocaleString()} XAF</Text>
                </View>
                <View style={s.levelStat}>
                  <Text style={[s.levelStatLabel, { color: theme.textMuted }]}>{isRouteMagic || isSpinWheel ? 'Mode' : 'Prize'}</Text>
                  <Text style={[s.levelStatVal, { color }]}>
                    {isRouteMagic ? 'Route Magic' : isSpinWheel ? 'Spin & Win' : `${config.prize.toLocaleString()} XAF`}
                  </Text>
                </View>
              </View>

              {isRouteMagic ? (
                <TouchableOpacity style={[s.altBtn, { backgroundColor: 'rgba(220,38,38,0.10)', borderColor: 'rgba(220,38,38,0.18)' }]} onPress={() => navigation.navigate('RouteMagicIntro')}>
                  <Text style={[s.altBtnText, { color: '#DC2626' }]}>Choisir mon jeu V4</Text>
                </TouchableOpacity>
              ) : isSpinWheel ? (
                <TouchableOpacity style={[s.altBtn, { backgroundColor: 'rgba(34,211,238,0.10)', borderColor: 'rgba(34,211,238,0.18)' }]} onPress={() => navigation.navigate('SpinWheelHome')}>
                  <Text style={[s.altBtnText, { color: '#0891B2' }]}>Ouvrir V5 Spin & Win</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[s.joinBtn, { backgroundColor: canAfford ? color : '#94A3B8' }]}
                  onPress={() => handleJoin(level)}
                  disabled={!canAfford || joining !== null}
                >
                  {isJoining
                    ? <ActivityIndicator color="#fff" />
                    : <Text style={s.joinBtnText}>{canAfford ? 'Rejoindre' : 'Solde insuffisant'}</Text>}
                </TouchableOpacity>
              )}
            </AppPanel>
          );
        })}
      </ScrollView>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  content: {
    paddingBottom: 36,
  },
  lobbyWrap: {
    flex: 1,
  },
  lobbyHero: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  lobbyLevel: {
    fontFamily: 'Sora_700Bold',
    fontSize: 34,
    marginBottom: 6,
  },
  countdownBox: {
    marginTop: 20,
    alignItems: 'center',
  },
  countdownLabel: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  countdownNum: {
    color: '#FBBF24',
    fontFamily: 'Sora_700Bold',
    fontSize: 54,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  playerNum: {
    width: 24,
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 13,
  },
  playerName: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 15,
  },
  empty: {
    textAlign: 'center',
    marginTop: 20,
    fontFamily: 'HankenGrotesk_500Medium',
  },
  leaveBtn: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    marginBottom: 18,
  },
  leaveBtnText: {
    color: '#DC2626',
    fontFamily: 'HankenGrotesk_800ExtraBold',
  },
  resumeBtn: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
  },
  resumeText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 14,
  },
  levelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  levelName: {
    fontFamily: 'Sora_700Bold',
    fontSize: 22,
  },
  levelBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  levelBadgeText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
  },
  levelStats: {
    flexDirection: 'row',
    gap: 24,
    marginBottom: 16,
  },
  levelStat: {},
  levelStatLabel: {
    fontFamily: 'HankenGrotesk_600SemiBold',
    fontSize: 11,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  levelStatVal: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 16,
  },
  joinBtn: {
    borderRadius: 16,
    padding: 15,
    alignItems: 'center',
  },
  joinBtnText: {
    color: '#fff',
    fontFamily: 'HankenGrotesk_800ExtraBold',
    fontSize: 15,
  },
  altBtn: {
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
  },
  altBtnText: {
    fontFamily: 'HankenGrotesk_800ExtraBold',
    fontSize: 14,
  },
});
