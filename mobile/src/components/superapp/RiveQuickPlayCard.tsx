import { LinearGradient } from 'expo-linear-gradient';
import {
  Fit,
  RiveView,
  useRiveFile,
  type RiveFileInput,
  type RiveViewRef,
} from '@rive-app/react-native';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../theme/appTheme';

type Props = {
  title: string;
  subtitle: string;
  badge: string;
  riveSource: RiveFileInput;
  stateMachineName: string;
  colors: readonly [string, string, ...string[]];
  active: boolean;
  statusLabel: string;
  numericInputValue?: number;
  booleanInputs?: string[];
  numberInputs?: string[];
  onPress: () => void;
};

export default function RiveQuickPlayCard({
  title,
  subtitle,
  badge,
  riveSource,
  stateMachineName,
  colors,
  active,
  statusLabel,
  numericInputValue,
  booleanInputs,
  numberInputs,
  onPress,
}: Props) {
  const theme = useAppTheme();
  const { riveFile, isLoading, error } = useRiveFile(riveSource);
  const riveRef = useRef<RiveViewRef | null>(null);
  const setHybridRef = useMemo(
    () => ({
      f: (node: RiveViewRef | null) => {
        riveRef.current = node;
      },
    }),
    []
  );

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

      for (const inputName of booleanInputs ?? []) {
        try {
          view.setBooleanInputValue(inputName, active);
        } catch {}
      }

      if (typeof numericInputValue === 'number') {
        for (const inputName of numberInputs ?? []) {
          try {
            view.setNumberInputValue(inputName, numericInputValue);
          } catch {}
        }
      }

      if (active) {
        try {
          view.playIfNeeded();
        } catch {}
      } else {
        view.pause().catch(() => {});
      }
    }

    applyState();

    return () => {
      cancelled = true;
    };
  }, [active, booleanInputs, numberInputs, numericInputValue]);

  return (
    <Pressable style={({ pressed }) => [s.wrap, pressed && s.pressed]} onPress={onPress}>
      <View style={s.card}>
        <LinearGradient
          colors={theme.isDark ? ['#08111E', '#060B16'] : ['rgba(194,96,64,0.20)', 'rgba(255,255,255,0.06)']}
          style={StyleSheet.absoluteFill}
        />

        <View style={s.mediaStage}>
          {isLoading ? (
            <View style={s.centered}>
              <ActivityIndicator color="#F8FAFF" />
            </View>
          ) : error || !riveFile ? (
            <LinearGradient colors={colors} style={s.fallbackGradient}>
              <Text style={s.fallbackText}>{title}</Text>
            </LinearGradient>
          ) : (
            <RiveView
              key={`${stateMachineName}:${active ? 'active' : 'paused'}`}
              hybridRef={setHybridRef}
              file={riveFile}
              fit={Fit.Cover}
              autoPlay={active}
              stateMachineName={stateMachineName}
              style={s.rive}
            />
          )}

          <LinearGradient
            colors={['rgba(5,10,20,0)', 'rgba(5,10,20,0.1)', 'rgba(5,10,20,0.78)']}
            style={StyleSheet.absoluteFill}
          />
        </View>

        <View style={s.bottom}>
          <LinearGradient colors={colors} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.badge}>
            <Text style={s.badgeText}>{badge}</Text>
          </LinearGradient>
          <Text style={s.title}>{title}</Text>
          <Text style={s.subtitle}>{subtitle}</Text>
          <Text style={s.status}>{statusLabel}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: {
    flex: 1,
  },
  card: {
    height: 180,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(194, 96, 64, 0.14)',
    backgroundColor: 'rgba(255, 247, 242, 0.38)',
  },
  pressed: {
    transform: [{ scale: 0.965 }],
    opacity: 0.94,
  },
  mediaStage: {
    ...StyleSheet.absoluteFillObject,
  },
  rive: {
    width: '100%',
    height: '100%',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    color: '#F8FAFF',
    fontFamily: 'Sora_700Bold',
    fontSize: 18,
  },
  bottom: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 6,
  },
  badgeText: {
    color: '#FFFFFF',
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 10,
    letterSpacing: 0.6,
  },
  title: {
    color: '#FFFFFF',
    fontFamily: 'Sora_600SemiBold',
    fontSize: 20,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.8)',
    fontFamily: 'HankenGrotesk_400Regular',
    fontSize: 12,
    marginTop: 2,
  },
  status: {
    color: '#67E8F9',
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
    marginTop: 8,
    letterSpacing: 0.5,
  },
});
