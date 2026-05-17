import type { ReactNode } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppBackground from './AppBackground';
import { useAppTheme } from '../../theme/appTheme';

export function AppScreen({
  children,
  padded = true,
}: {
  children: ReactNode;
  padded?: boolean;
}) {
  return (
    <AppBackground>
      <SafeAreaView style={s.safe} edges={['top']}>
        <View style={[s.body, padded && s.bodyPadded]}>{children}</View>
      </SafeAreaView>
    </AppBackground>
  );
}

export function AppPageHeader({
  eyebrow,
  title,
  subtitle,
  onBack,
  rightAction,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightAction?: ReactNode;
}) {
  const theme = useAppTheme();
  const buttonStyle = theme.isDark
    ? {
        backgroundColor: 'rgba(8, 17, 29, 0.76)',
        borderColor: 'rgba(125, 227, 255, 0.18)',
      }
    : {
        backgroundColor: 'rgba(255,255,255,0.68)',
        borderColor: 'rgba(194, 96, 64, 0.12)',
      };

  return (
    <View style={s.header}>
      <View style={s.headerTop}>
        {onBack ? (
          <Pressable style={[s.iconButton, buttonStyle]} onPress={onBack}>
            <Ionicons name="chevron-back" size={18} color={theme.text} />
          </Pressable>
        ) : (
          <View style={s.iconSpacer} />
        )}

        {rightAction ? rightAction : <View style={s.iconSpacer} />}
      </View>

      {eyebrow ? <Text style={[s.eyebrow, { color: theme.accent }]}>{eyebrow}</Text> : null}
      <Text style={[s.title, { color: theme.text }]}>{title}</Text>
      {subtitle ? (
        <Text style={[s.subtitle, { color: theme.textSoft }]}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

export function AppPanel({
  children,
  accent,
}: {
  children: ReactNode;
  accent?: readonly [string, string, ...string[]];
}) {
  const theme = useAppTheme();

  if (accent) {
    return (
      <LinearGradient
        colors={accent}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.panelAccent}
      >
        {children}
      </LinearGradient>
    );
  }

  return (
    <View
      style={[
        s.panel,
        theme.isDark
          ? {
              backgroundColor: 'rgba(24, 28, 35, 0.76)',
              borderColor: 'rgba(255,255,255,0.08)',
            }
          : {
              backgroundColor: 'rgba(255, 250, 246, 0.74)',
              borderColor: 'rgba(194, 96, 64, 0.10)',
            },
      ]}
    >
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
  bodyPadded: {
    paddingHorizontal: 18,
  },
  header: {
    paddingTop: 6,
    marginBottom: 18,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconSpacer: {
    width: 42,
    height: 42,
  },
  eyebrow: {
    fontFamily: 'HankenGrotesk_700Bold',
    fontSize: 11,
    letterSpacing: 1.2,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: 'Sora_700Bold',
    fontSize: 28,
    lineHeight: 34,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 14,
    lineHeight: 21,
  },
  panel: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 18,
    marginBottom: 18,
  },
  panelAccent: {
    borderRadius: 28,
    padding: 18,
    marginBottom: 18,
    overflow: 'hidden',
  },
});
