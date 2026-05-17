import { DarkTheme, DefaultTheme, NavigationContainer, type LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Linking from 'expo-linking';
import { useAuthStore } from '../store/authStore';
import AuthStack from './AuthStack';
import AppTabs from './AppTabs';
import { useAppTheme } from '../theme/appTheme';

const Root = createNativeStackNavigator();

const linking = {
  prefixes: [
    Linking.createURL('/'),
    'gamechanger://',
    'https://game.coredeskafrica.cloud',
  ],
  config: {
    screens: {
      Auth: {
        screens: {
          Welcome: '',
          Login: 'login',
          Register: 'register',
          PrivacyPolicy: 'privacy',
          TermsOfService: 'terms',
        },
      },
      App: {
        screens: {
          MainTabs: {
            screens: {
              Home: '',
              Play: {
                screens: {
                  TournamentList: 'tournament',
                  V4GameHub: 'tournament/v4',
                  Game: 'tournament/:id',
                  RouteMagicIntro: 'games/route-magic',
                  RouteMagicGame: 'games/route-magic/play',
                  RouteMagicResult: 'games/route-magic/result',
                  RouteMagicLeaderboard: 'games/route-magic/leaderboard',
                  SpinWheelHome: 'games/spin-wheel',
                  SpinWheelHistory: 'games/spin-wheel/history',
                  SpinWheelLeaderboard: 'games/spin-wheel/leaderboard',
                },
              },
              Shop: 'shop',
              Wallet: 'wallet',
              Admin: 'admin',
              Profile: 'profile',
            },
          },
          PrivacyPolicy: 'privacy',
          TermsOfService: 'terms',
        },
      },
    },
  },
} as LinkingOptions<any>;

export default function Navigation() {
  const user = useAuthStore((s) => s.user);
  const appTheme = useAppTheme();
  const baseTheme = appTheme.isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      background: 'transparent',
      card: 'transparent',
      text: appTheme.text,
      border: 'transparent',
      primary: appTheme.accent,
    },
  };
  return (
    <NavigationContainer linking={linking} theme={navTheme}>
      <Root.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <Root.Screen name="App" component={AppTabs} />
        ) : (
          <Root.Screen name="Auth" component={AuthStack} />
        )}
      </Root.Navigator>
    </NavigationContainer>
  );
}
