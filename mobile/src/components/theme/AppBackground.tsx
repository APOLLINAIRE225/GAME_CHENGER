import type { ReactNode } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { ImageBackground, StyleSheet, View } from 'react-native';
import { useAppTheme } from '../../theme/appTheme';

const DARK_BG = require('../../../assets/backgrounds/app-bg-dark.jpg');

export default function AppBackground({ children }: { children: ReactNode }) {
  const theme = useAppTheme();

  return (
    <View style={s.root}>
      {theme.isDark ? (
        <ImageBackground source={DARK_BG} resizeMode="cover" blurRadius={18} style={StyleSheet.absoluteFill}>
          <LinearGradient
            colors={['rgba(7,10,18,0.78)', 'rgba(10,14,24,0.62)', 'rgba(18,22,34,0.84)']}
            style={StyleSheet.absoluteFill}
          />
        </ImageBackground>
      ) : (
        <View style={StyleSheet.absoluteFill}>
          <LinearGradient
            colors={['#F5E1D7', '#EBCFC1', '#E3C0B0']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={[s.orb, s.orbCoral]} />
          <View style={[s.orb, s.orbClay]} />
          <View style={[s.orb, s.orbPeach]} />
          <View style={[s.orb, s.orbRose]} />
          <View style={[s.orb, s.orbSun]} />
          <LinearGradient
            colors={['rgba(255,255,255,0.06)', 'rgba(255,255,255,0.16)', 'rgba(255,255,255,0.08)']}
            style={StyleSheet.absoluteFill}
          />
        </View>
      )}
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  orb: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.92,
  },
  orbCoral: {
    top: -60,
    left: -90,
    width: 340,
    height: 340,
    backgroundColor: 'rgba(194, 96, 64, 0.52)',
  },
  orbClay: {
    top: 90,
    right: -110,
    width: 380,
    height: 380,
    backgroundColor: 'rgba(174, 111, 87, 0.44)',
  },
  orbPeach: {
    bottom: 90,
    left: -120,
    width: 340,
    height: 340,
    backgroundColor: 'rgba(233, 173, 146, 0.42)',
  },
  orbRose: {
    bottom: -70,
    right: -80,
    width: 320,
    height: 320,
    backgroundColor: 'rgba(214, 140, 120, 0.38)',
  },
  orbSun: {
    top: 260,
    left: 120,
    width: 220,
    height: 220,
    backgroundColor: 'rgba(245, 205, 170, 0.34)',
  },
});
