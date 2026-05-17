import { useEffect, useRef, useState } from 'react';
import { AppState, Alert, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Accelerometer } from 'expo-sensors';
import { AppPageHeader, AppPanel, AppScreen } from '../../components/theme/AppChrome';
import { getApiErrorMessage } from '../../api/client';
import * as youtubeTasksApi from '../../api/youtubeTasks';
import { buildMissionBehaviorPayload, collectMissionDeviceContext, MissionBehaviorState } from '../../lib/youtubeMissionSecurity';
import { useWalletStore } from '../../store/walletStore';
import { YouTubeTask } from '../../types';
import { useAppTheme } from '../../theme/appTheme';

export default function YouTubeTaskScreen({ navigation, route }: any) {
  const theme = useAppTheme();
  const fetchBalance = useWalletStore((s) => s.fetchBalance);
  const taskId = route.params?.taskId as string;
  const [task, setTask] = useState<YouTubeTask | null>(route.params?.task ?? null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [opening, setOpening] = useState(false);
  const [openToken, setOpenToken] = useState<string | null>(route.params?.task?.claim?.open_token ?? null);
  const [heartbeatCount, setHeartbeatCount] = useState<number>(route.params?.task?.claim?.heartbeat_count ?? 0);
  const behaviorRef = useRef<MissionBehaviorState>({
    touchCount: 0,
    motionEvents: 0,
    foregroundMs: 0,
    backgroundMs: 0,
    screenOffEvents: 0,
    appState: AppState.currentState,
  });
  const appStateRef = useRef(AppState.currentState);
  const appStateAtRef = useRef(Date.now());

  useEffect(() => {
    if (!taskId) return;
    youtubeTasksApi.getYouTubeTask(taskId)
      .then(({ data }) => setTask(data))
      .catch((error) => {
        Alert.alert('Mission YouTube', getApiErrorMessage(error, 'Chargement impossible.'));
      });
  }, [taskId]);

  useEffect(() => {
    if (!task?.claim?.open_token) return;
    setOpenToken(task.claim.open_token);
    setHeartbeatCount(task.claim.heartbeat_count ?? 0);
  }, [task?.claim?.heartbeat_count, task?.claim?.open_token]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const now = Date.now();
      const elapsed = now - appStateAtRef.current;
      if (appStateRef.current === 'active') {
        behaviorRef.current.foregroundMs += elapsed;
      } else {
        behaviorRef.current.backgroundMs += elapsed;
        if (nextState !== 'active') {
          behaviorRef.current.screenOffEvents += 1;
        }
      }
      appStateRef.current = nextState;
      appStateAtRef.current = now;
      behaviorRef.current.appState = nextState;
    });

    let accelerometerSubscription: ReturnType<typeof Accelerometer.addListener> | null = null;
    Accelerometer.setUpdateInterval(4000);
    accelerometerSubscription = Accelerometer.addListener(({ x, y, z }) => {
      if (Math.abs(x) + Math.abs(y) + Math.abs(z) > 1.4) {
        behaviorRef.current.motionEvents += 1;
      }
    });

    return () => {
      subscription.remove();
      accelerometerSubscription?.remove();
    };
  }, []);

  useEffect(() => {
    if (!task || !openToken) return;
    const interval = setInterval(async () => {
      try {
        const behavior = await buildMissionBehaviorPayload(behaviorRef.current);
        const { data } = await youtubeTasksApi.heartbeatYouTubeTask(task.id, {
          open_token: openToken,
          behavior,
        });
        setHeartbeatCount(data.heartbeat_count ?? heartbeatCount);
      } catch {}
    }, 15000);

    return () => clearInterval(interval);
  }, [heartbeatCount, openToken, task]);

  function registerTouch() {
    behaviorRef.current.touchCount += 1;
  }

  async function handleOpen() {
    if (!task) return;
    setOpening(true);
    try {
      const deviceContext = await collectMissionDeviceContext();
      const { data } = await youtubeTasksApi.openYouTubeTask(task.id, deviceContext);
      setOpenToken(data.open_token ?? null);
      setHeartbeatCount(0);
      behaviorRef.current = {
        touchCount: 0,
        motionEvents: 0,
        foregroundMs: 0,
        backgroundMs: 0,
        screenOffEvents: 0,
        appState: AppState.currentState,
      };
      setTask(data.task);
      await Linking.openURL(task.youtube_url);
    } catch (error) {
      Alert.alert('Mission YouTube', getApiErrorMessage(error, 'Ouverture impossible.'));
    } finally {
      setOpening(false);
    }
  }

  async function handleVerify() {
    if (!task) return;
    if (!openToken) {
      Alert.alert('Verification', 'Ouvre d’abord la mission depuis cet appareil.');
      return;
    }
    setLoading(true);
    try {
      const deviceContext = await collectMissionDeviceContext();
      const behavior = await buildMissionBehaviorPayload(behaviorRef.current);
      const { data } = await youtubeTasksApi.verifyYouTubeTask(task.id, {
        code,
        open_token: openToken,
        device: deviceContext.device,
        behavior,
      });
      setTask(data.task);
      setOpenToken(data.task?.claim?.open_token ?? openToken);
      await fetchBalance().catch(() => {});
      Alert.alert(
        'Mission validee',
        data.already_rewarded
          ? 'Cette mission a deja ete recompensee.'
          : data.review_required
            ? 'Mission placee en revue manuelle pour verification anti-fraude.'
            : data.cooling
              ? 'Mission validee, reward en cooling avant credit.'
              : `Recompense recue: ${Number(data.reward_amount ?? 0).toLocaleString()} XAF`,
      );
    } catch (error) {
      Alert.alert('Verification', getApiErrorMessage(error, 'Verification impossible.'));
    } finally {
      setLoading(false);
    }
  }

  if (!task) {
    return (
      <AppScreen>
        <AppPageHeader title="Mission YouTube" onBack={() => navigation.goBack()} />
        <AppPanel>
          <Text style={[s.emptyText, { color: theme.textMuted }]}>Mission introuvable.</Text>
        </AppPanel>
      </AppScreen>
    );
  }

  const attemptsLeft = Math.max(0, task.max_attempts_per_user - (task.claim?.attempt_count ?? 0));

  return (
    <AppScreen>
      <View onTouchStart={registerTouch}>
        <AppPageHeader
          eyebrow="YouTube task"
          title={task.title}
          subtitle={`Reward ${Number(task.reward_amount).toLocaleString()} XAF`}
          onBack={() => navigation.goBack()}
        />

        <AppPanel accent={theme.isDark ? ['#7C2D12', '#B45309', '#451A03'] : ['#F5C093', '#EA8C55', '#C26040']}>
          <Text style={s.heroEyebrow}>Mission flow</Text>
          <Text style={s.heroTitle}>{task.title}</Text>
          <Text style={s.heroCopy}>
            Ouvre la video YouTube, recupere le code, puis reviens ici pour valider la mission.
          </Text>
        </AppPanel>

        <AppPanel>
          <Text style={[s.sectionTitle, { color: theme.text }]}>1. Open YouTube</Text>
          <Text style={[s.sectionBody, { color: theme.textSoft }]}>
            Clique pour ouvrir la mission sur YouTube. La validation se fait ensuite dans l&apos;app.
          </Text>
          <Text style={[s.sectionBody, { color: theme.textMuted }]}>
            Session appareil: {openToken ? 'active' : 'non ouverte'} · Heartbeats {heartbeatCount}
          </Text>
          <Pressable
            style={[s.primaryButton, { backgroundColor: theme.accent }, opening && s.buttonDisabled]}
            onPress={handleOpen}
            disabled={opening}
          >
            <Text style={s.primaryButtonText}>{opening ? 'Ouverture...' : 'Open on YouTube'}</Text>
          </Pressable>
        </AppPanel>

        <AppPanel>
          <Text style={[s.sectionTitle, { color: theme.text }]}>2. Enter the code</Text>
          <Text style={[s.sectionBody, { color: theme.textSoft }]}>
            Tentatives restantes: {attemptsLeft}
          </Text>
          {task.claim?.risk_status ? (
            <Text style={[s.sectionBody, { color: theme.textMuted }]}>
              Risk {task.claim.risk_status} · score {task.claim.risk_score ?? 'n/a'} · behavior {task.claim.behavior_score ?? 'n/a'}
            </Text>
          ) : null}
          <TextInput
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            placeholder="Code secret"
            placeholderTextColor={theme.inputPlaceholder}
            style={[
              s.codeInput,
              {
                color: theme.text,
                backgroundColor: theme.inputBg,
                borderColor: theme.border,
              },
            ]}
          />
          <Pressable
            style={[s.primaryButton, { backgroundColor: theme.accent }, loading && s.buttonDisabled]}
            onPress={handleVerify}
            disabled={loading}
          >
            <Text style={s.primaryButtonText}>{loading ? 'Verification...' : 'Validate task'}</Text>
          </Pressable>
        </AppPanel>
      </View>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  heroEyebrow: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1.1,
    marginBottom: 8,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontFamily: 'Sora_700Bold',
    fontSize: 22,
    marginBottom: 8,
  },
  heroCopy: {
    color: 'rgba(255,255,255,0.84)',
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 14,
    lineHeight: 21,
  },
  sectionTitle: {
    fontFamily: 'Sora_700Bold',
    fontSize: 18,
    marginBottom: 8,
  },
  sectionBody: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 14,
  },
  codeInput: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontFamily: 'Sora_600SemiBold',
    fontSize: 15,
    marginBottom: 14,
  },
  primaryButton: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Sora_600SemiBold',
    fontSize: 14,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  emptyText: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 14,
  },
});
