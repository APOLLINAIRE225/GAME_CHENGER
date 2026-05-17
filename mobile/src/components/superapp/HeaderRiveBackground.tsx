import { LinearGradient } from 'expo-linear-gradient';
import { Fit, RiveView, useRiveFile, type RiveViewRef } from '@rive-app/react-native';
import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '../../theme/appTheme';

const HUD_RIVE_ASSET = require('../../../assets/rive/game-hud-scope-demo.riv');
const ARTBOARD_NAME = 'Main Artboard SciFi_Game_HUD_Scope';
const STATE_MACHINE_NAME = 'State Machine 1';

export default function HeaderRiveBackground({
  streakCount = 0,
  balance = 0,
}: {
  streakCount?: number;
  balance?: number;
}) {
  const theme = useAppTheme();
  const { riveFile } = useRiveFile(HUD_RIVE_ASSET);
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

      const healthValue = Math.max(20, Math.min(100, Math.round(balance / 50)));
      const shieldValue = Math.max(10, Math.min(100, 25 + streakCount * 12));
      const weaponTypeValue = streakCount >= 5 ? 1 : balance > 0 ? 0 : -1;
      const fireActive = streakCount >= 3 || balance >= 1000;
      const autoReloadActive = balance <= 0 && streakCount < 2;

      for (const inputName of ['health', 'Health']) {
        try {
          view.setNumberInputValue(inputName, healthValue);
        } catch {}
      }

      for (const inputName of ['shield', 'Shield']) {
        try {
          view.setNumberInputValue(inputName, shieldValue);
        } catch {}
      }

      for (const inputName of ['weaponType', 'weapon', 'WeaponType']) {
        try {
          view.setNumberInputValue(inputName, weaponTypeValue);
        } catch {}
      }

      for (const inputName of ['fire', 'Fire']) {
        try {
          view.setBooleanInputValue(inputName, fireActive);
        } catch {}
      }

      for (const inputName of ['autoReload', 'autoreload', 'AutoReload']) {
        try {
          view.setBooleanInputValue(inputName, autoReloadActive);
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
  }, [balance, streakCount]);

  if (!riveFile) {
    return <View style={[s.fallback, !theme.isDark && s.fallbackLight]} />;
  }

  if (!theme.isDark) {
    return (
      <View style={s.lightShell}>
        <LinearGradient
          colors={['#F7E7DE', '#EFD1C3', '#E7C2B0']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={[s.lightOrb, s.lightOrbOne]} />
        <View style={[s.lightOrb, s.lightOrbTwo]} />
        <View style={[s.lightOrb, s.lightOrbThree]} />
      </View>
    );
  }

  return (
    <RiveView
      hybridRef={setHybridRef}
      file={riveFile}
      artboardName={ARTBOARD_NAME}
      stateMachineName={STATE_MACHINE_NAME}
      fit={Fit.Cover}
      autoPlay
      style={[s.rive, !theme.isDark && s.riveLight]}
    />
  );
}

const s = StyleSheet.create({
  lightShell: {
    ...StyleSheet.absoluteFillObject,
  },
  rive: {
    width: '100%',
    height: '100%',
    opacity: 0.72,
    transform: [{ scale: 1.02 }],
  },
  fallback: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5, 10, 20, 0.24)',
  },
  fallbackLight: {
    backgroundColor: 'rgba(194, 96, 64, 0.10)',
  },
  riveLight: {
    opacity: 0.34,
  },
  lightOrb: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.85,
  },
  lightOrbOne: {
    top: -30,
    left: -40,
    width: 190,
    height: 190,
    backgroundColor: 'rgba(194, 96, 64, 0.18)',
  },
  lightOrbTwo: {
    top: 20,
    right: -50,
    width: 220,
    height: 220,
    backgroundColor: 'rgba(223, 157, 130, 0.20)',
  },
  lightOrbThree: {
    bottom: -50,
    left: 90,
    width: 180,
    height: 180,
    backgroundColor: 'rgba(255, 244, 238, 0.48)',
  },
});
