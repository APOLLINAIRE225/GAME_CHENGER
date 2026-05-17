import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { Platform, Text, View } from 'react-native';
import HomeScreen from '../screens/home/HomeScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import { useAppTheme } from '../theme/appTheme';

const Tab = createBottomTabNavigator();

const TAB_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  Home: 'home',
  Play: 'game-controller',
  Shop: 'bag-handle',
  Wallet: 'wallet',
  Profile: 'person-circle',
  Admin: 'sparkles',
};

const TAB_LABELS: Record<string, string> = {
  Home: 'Home',
  Play: 'Play',
  Shop: 'Shop',
  Wallet: 'Wallet',
  Profile: 'Profile',
  Admin: 'Admin',
};

export default function RoleBasedBottomTabs({
  playComponent,
  shopComponent,
  walletComponent,
  adminComponent,
  playOptions,
  shopOptions,
  walletOptions,
}: {
  playComponent: React.ComponentType<any>;
  shopComponent: React.ComponentType<any>;
  walletComponent: React.ComponentType<any>;
  adminComponent: React.ComponentType<any>;
  playOptions?: any;
  shopOptions?: any;
  walletOptions?: any;
}) {
  const theme = useAppTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          left: '4%',
          right: '4%',
          bottom: 16,
          height: 80,
          paddingTop: 12,
          paddingBottom: Platform.OS === 'ios' ? 24 : 12,
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: theme.border,
          borderRadius: 40,
          backgroundColor: theme.tabBarBg,
          shadowColor: theme.tabBarShadow,
          shadowOpacity: 1,
          shadowRadius: 30,
          shadowOffset: { width: 0, height: 0 },
          elevation: 10,
        },
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarHideOnKeyboard: true,
        tabBarLabel: ({ color, focused }) => (
          <Text style={{ fontFamily: 'HankenGrotesk_700Bold', color, fontSize: 10, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            {TAB_LABELS[route.name]}
          </Text>
        ),
        tabBarIcon: ({ color, focused }) => (
          <View
            style={{
              width: 48,
              height: 36,
              borderRadius: 18,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'transparent',
            }}
          >
            <Ionicons name={TAB_ICONS[route.name]} size={focused ? 26 : 24} color={color} style={focused ? { textShadowColor: 'rgba(0,242,255,0.8)', textShadowRadius: 8 } : {}} />
          </View>
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Play" component={playComponent} options={playOptions} />
      <Tab.Screen name="Shop" component={shopComponent} options={shopOptions} />
      <Tab.Screen name="Wallet" component={walletComponent} options={walletOptions} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
      <Tab.Screen name="Admin" component={adminComponent} options={{ tabBarButton: () => null, tabBarItemStyle: { display: 'none' } }} />
    </Tab.Navigator>
  );
}
