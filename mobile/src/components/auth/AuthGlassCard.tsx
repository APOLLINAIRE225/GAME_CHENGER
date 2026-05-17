import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '../../theme/appTheme';

export function AuthGlassCard({ children }: { children: ReactNode }) {
  const theme = useAppTheme();
  
  return (
    <View style={[s.card, !theme.isDark && s.cardLight]}>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: 32,
    padding: 24,
    backgroundColor: 'rgba(18, 22, 30, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(235, 130, 61, 0.15)',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  cardLight: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
    padding: 0,
  },
});
