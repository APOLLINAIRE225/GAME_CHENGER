import { useColorScheme } from 'react-native';

export interface AppTheme {
  isDark: boolean;
  statusBar: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textSoft: string;
  textMuted: string;
  border: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  danger: string;
  warning: string;
  success: string;
  gradientScreen: [string, string, string];
  gradientHeader: [string, string, string];
  tabBarBg: string;
  tabBarShadow: string;
  inputBg: string;
  inputPlaceholder: string;
}

const lightTheme: AppTheme = {
  isDark: false,
  statusBar: 'dark' as const,
  background: '#F5E1D7',
  surface: 'rgba(255, 255, 255, 0.76)',
  surfaceAlt: '#EED7CC',
  text: '#181c23',
  textSoft: '#414755',
  textMuted: '#717786',
  border: 'rgba(194, 96, 64, 0.14)',
  accent: '#C26040',
  accentSoft: 'rgba(194, 96, 64, 0.12)',
  accentText: '#A14D34',
  danger: '#ba1a1a',
  warning: '#F59E0B', // Keep generic warning for now
  success: '#15803D',
  gradientScreen: ['#F5E1D7', '#EBCFC1', '#E3C0B0'] as [string, string, string],
  gradientHeader: ['#C26040', '#CC7358', '#D88A72'] as [string, string, string],
  tabBarBg: 'rgba(255, 255, 255, 0.76)',
  tabBarShadow: 'rgba(194, 96, 64, 0.14)',
  inputBg: '#ffffff',
  inputPlaceholder: '#717786',
};

// Dark theme can be updated later, keeping it consistent for now or applying inverse tokens
const darkTheme: AppTheme = {
  isDark: true,
  statusBar: 'light' as const,
  background: '#2d3039', // inverse-surface
  surface: 'rgba(24, 28, 35, 0.7)',
  surfaceAlt: '#414755',
  text: '#f9f9ff',
  textSoft: '#eef0fc',
  textMuted: '#c1c6d7',
  border: 'rgba(255, 255, 255, 0.14)',
  accent: '#74f5ff', // secondary-fixed
  accentSoft: 'rgba(116, 245, 255, 0.14)',
  accentText: '#74f5ff',
  danger: '#ffdad6',
  warning: '#FDE68A',
  success: '#86EFAC',
  gradientScreen: ['#2d3039', '#24272e', '#1a1c22'] as [string, string, string],
  gradientHeader: ['#001a41', '#003375', '#004493'] as [string, string, string],
  tabBarBg: 'rgba(45, 48, 57, 0.8)',
  tabBarShadow: 'rgba(116, 245, 255, 0.15)',
  inputBg: 'rgba(65, 71, 85, 0.7)',
  inputPlaceholder: '#c1c6d7',
};

export function useAppTheme(): AppTheme {
  const scheme = useColorScheme();
  return scheme === 'dark' ? darkTheme : lightTheme;
}
