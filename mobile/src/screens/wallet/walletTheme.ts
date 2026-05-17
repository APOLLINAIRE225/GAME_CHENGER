import { StyleSheet } from 'react-native';
import { AppTheme } from '../../theme/appTheme';

export function getWalletColors(theme: AppTheme) {
  return {
    bg: theme.background,
    panel: theme.surface,
    panelSoft: theme.surfaceAlt,
    panelBorder: theme.border,
    text: theme.text,
    textMuted: theme.textMuted,
    textSoft: theme.textSoft,
    blue: theme.isDark ? '#3B82F6' : '#2563EB',
    green: theme.isDark ? '#10B981' : '#15803D',
    orange: theme.isDark ? '#F59E0B' : '#B45309',
    red: theme.isDark ? '#EF4444' : '#BE123C',
  };
}

export function getWalletStyles(theme: AppTheme) {
  const walletColors = getWalletColors(theme);
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: walletColors.bg,
    },
    content: {
      paddingHorizontal: 18,
      paddingTop: 20,
      paddingBottom: 36,
    },
    title: {
      color: walletColors.text,
      fontSize: 28,
      fontWeight: '900',
    },
    subtitle: {
      color: walletColors.textMuted,
      fontSize: 14,
      lineHeight: 20,
      marginTop: 6,
    },
    panel: {
      backgroundColor: walletColors.panel,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: walletColors.panelBorder,
    },
    button: {
      minHeight: 54,
      borderRadius: 18,
      backgroundColor: walletColors.blue,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '800',
    },
    secondaryButton: {
      minHeight: 54,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: walletColors.panelBorder,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'transparent',
    },
    secondaryButtonText: {
      color: walletColors.textSoft,
      fontSize: 15,
      fontWeight: '700',
    },
    input: {
      backgroundColor: walletColors.panelSoft,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: walletColors.panelBorder,
      color: walletColors.text,
      paddingHorizontal: 16,
      paddingVertical: 16,
      fontSize: 15,
    },
  });
}

// Legacy exports kept for screens not yet migrated to dynamic theme.
export const walletColors = getWalletColors({
  isDark: true,
  statusBar: 'light',
  background: '#030712',
  surface: '#101A2B',
  surfaceAlt: '#0D1626',
  text: '#F8FAFF',
  textSoft: '#CBD5E1',
  textMuted: '#94A3B8',
  border: '#1E2A3F',
  accent: '#67E8F9',
  accentSoft: 'rgba(8,145,178,0.14)',
  accentText: '#67E8F9',
  danger: '#EF4444',
  warning: '#F59E0B',
  success: '#10B981',
  gradientScreen: ['#030712', '#07111F', '#140A24'],
  gradientHeader: ['#060819', '#0B1020', '#0E0626'],
  tabBarBg: 'rgba(6,12,25,0.92)',
  tabBarShadow: '#22D3EE',
  inputBg: '#0D1626',
  inputPlaceholder: '#64748B',
});

export const walletStyles = getWalletStyles({
  isDark: true,
  statusBar: 'light',
  background: '#030712',
  surface: '#101A2B',
  surfaceAlt: '#0D1626',
  text: '#F8FAFF',
  textSoft: '#CBD5E1',
  textMuted: '#94A3B8',
  border: '#1E2A3F',
  accent: '#67E8F9',
  accentSoft: 'rgba(8,145,178,0.14)',
  accentText: '#67E8F9',
  danger: '#EF4444',
  warning: '#F59E0B',
  success: '#10B981',
  gradientScreen: ['#030712', '#07111F', '#140A24'],
  gradientHeader: ['#060819', '#0B1020', '#0E0626'],
  tabBarBg: 'rgba(6,12,25,0.92)',
  tabBarShadow: '#22D3EE',
  inputBg: '#0D1626',
  inputPlaceholder: '#64748B',
});
