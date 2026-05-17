import { Ionicons } from '@expo/vector-icons';
import { Fit, RiveView, useRiveFile, type RiveViewRef } from '@rive-app/react-native';
import { useEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../theme/appTheme';

const DEMO_RIVE_ASSET = require('../../../assets/rive/avatar-pack-use-case.riv');

export default function HeaderRiveBadge({
  streakCount = 0,
  balance = 0,
}: {
  streakCount?: number;
  balance?: number;
}) {
  const theme = useAppTheme();
  const { riveFile, isLoading, error } = useRiveFile(DEMO_RIVE_ASSET);
  const riveRef = useRef<RiveViewRef | null>(null);
  const setHybridRef = useMemo(
    () => ({
      f: (node: RiveViewRef | null) => {
        riveRef.current = node;
      },
    }),
    []
  );
  const moodValue = balance <= 0 ? 0 : streakCount >= 5 ? 2 : 1;
  const isHappy = balance > 0 || streakCount >= 3;

  useEffect(() => {
    let cancelled = false;

    async function applyState() {
      const view = riveRef.current;
      if (!view) {
        return;
      }

      try {
        await view.awaitViewReady();
      } catch {
        return;
      }

      if (cancelled) {
        return;
      }

      for (const inputName of ['happy', 'isHappy', 'active']) {
        try {
          view.setBooleanInputValue(inputName, isHappy);
        } catch {}
      }

      for (const inputName of ['mood', 'state', 'expression', 'progress']) {
        try {
          view.setNumberInputValue(inputName, moodValue);
        } catch {}
      }

      try {
        view.playIfNeeded();
      } catch {}
    }

    applyState();

    return () => {
      cancelled = true;
    };
  }, [isHappy, moodValue]);

  if (isLoading) {
    return (
      <View style={[s.shell, s.fallback, { backgroundColor: theme.accentSoft }]}>
        <ActivityIndicator color={theme.accent} />
      </View>
    );
  }

  if (error || !riveFile) {
    return (
      <View style={[s.shell, s.fallback, { backgroundColor: theme.accentSoft }]}>
        <Ionicons name="sparkles" size={24} color={theme.accent} />
        <Text style={[s.fallbackText, { color: theme.accent }]}>RIVE</Text>
      </View>
    );
  }

  return (
    <View style={s.shell}>
      <RiveView
        key="header-rive-avatar"
        hybridRef={setHybridRef}
        file={riveFile}
        artboardName="Avatar 1"
        stateMachineName="avatar"
        fit={Fit.Contain}
        autoPlay
        style={s.rive}
      />
    </View>
  );
}

const s = StyleSheet.create({
  shell: {
    width: 92,
    height: 92,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  rive: {
    width: '100%',
    height: '100%',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  fallbackText: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
    letterSpacing: 0.6,
  },
});
