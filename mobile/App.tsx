import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View, Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';
import { FontAwesome, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  Sora_400Regular,
  Sora_600SemiBold,
  Sora_700Bold,
  Sora_800ExtraBold,
} from '@expo-google-fonts/sora';
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_700Bold,
} from '@expo-google-fonts/hanken-grotesk';
import Navigation from './src/navigation';
import AppBackground from './src/components/theme/AppBackground';
import { useAuthStore } from './src/store/authStore';
import { useAppTheme } from './src/theme/appTheme';

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const theme = useAppTheme();

  const [fontsLoaded, fontsError] = useFonts({
    Sora_400Regular,
    Sora_600SemiBold,
    Sora_700Bold,
    Sora_800ExtraBold,
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_700Bold,
    ...Ionicons.font,
    ...MaterialCommunityIcons.font,
    ...FontAwesome.font,
  });

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (fontsError) {
      console.error('Font loading error:', fontsError);
    }
  }, [fontsError]);

  if (!fontsLoaded) {
    return (
      <View style={s.loadingScreen}>
        <StatusBar style={theme.statusBar} />
        {fontsError ? (
          <Text style={{ color: 'red', marginHorizontal: 20, textAlign: 'center' }}>
            Erreur de chargement des polices. Vérifiez votre connexion au bundler Metro ou relancez le serveur avec --clear.
          </Text>
        ) : (
          <ActivityIndicator size="large" color="#6F56FF" />
        )}
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style={theme.statusBar} />
      <AppBackground>
        <Navigation />
      </AppBackground>
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#02040A',
  },
});
