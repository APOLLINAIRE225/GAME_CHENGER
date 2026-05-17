import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import TournamentsScreen from '../screens/tournament/TournamentsScreen';
import V4GameHubScreen from '../screens/tournament/V4GameHubScreen';
import GameScreen from '../screens/tournament/GameScreen';
import RouteMagicIntroScreen from '../games/routeMagic/screens/RouteMagicIntroScreen';
import RouteMagicGameScreen from '../games/routeMagic/screens/RouteMagicGameScreen';
import RouteMagicResultScreen from '../games/routeMagic/screens/RouteMagicResultScreen';
import RouteMagicLeaderboardScreen from '../games/routeMagic/screens/RouteMagicLeaderboardScreen';
import SpinWheelHomeScreen from '../games/spinWheel/screens/SpinWheelHomeScreen';
import SpinWheelHistoryScreen from '../games/spinWheel/screens/SpinWheelHistoryScreen';
import SpinWheelLeaderboardScreen from '../games/spinWheel/screens/SpinWheelLeaderboardScreen';
import WalletScreen from '../screens/wallet/WalletScreen';
import DepositAmountScreen from '../screens/wallet/DepositAmountScreen';
import DepositInstructionsScreen from '../screens/wallet/DepositInstructionsScreen';
import DepositStatusScreen from '../screens/wallet/DepositStatusScreen';
import DepositHistoryScreen from '../screens/wallet/DepositHistoryScreen';
import WithdrawalAmountScreen from '../screens/wallet/WithdrawalAmountScreen';
import WithdrawalStatusScreen from '../screens/wallet/WithdrawalStatusScreen';
import WithdrawalHistoryScreen from '../screens/wallet/WithdrawalHistoryScreen';
import AdminScreen from '../screens/admin/AdminScreen';
import YouTubeTasksAdminScreen from '../screens/admin/YouTubeTasksAdminScreen';
import ShopScreen from '../screens/shop/ShopScreen';
import OfferDetailsScreen from '../screens/shop/OfferDetailsScreen';
import StoreDetailsScreen from '../screens/shop/StoreDetailsScreen';
import MarketplaceCheckoutScreen from '../screens/shop/MarketplaceCheckoutScreen';
import MarketplaceCheckoutSuccessScreen from '../screens/shop/MarketplaceCheckoutSuccessScreen';
import MarketplaceOrdersScreen from '../screens/shop/MarketplaceOrdersScreen';
import MarketplaceOrderDetailsScreen from '../screens/shop/MarketplaceOrderDetailsScreen';
import YouTubeTaskScreen from '../screens/youtube/YouTubeTaskScreen';
import AdminGuard from '../components/navigation/AdminGuard';
import RoleBasedBottomTabs from './RoleBasedBottomTabs';
import { useAppTheme } from '../theme/appTheme';
import PrivacyPolicyScreen from '../screens/legal/PrivacyPolicyScreen';
import TermsOfServiceScreen from '../screens/legal/TermsOfServiceScreen';

const TournamentStack = createNativeStackNavigator();
const WalletStack = createNativeStackNavigator();
const ShopStack = createNativeStackNavigator();
const RootTabsStack = createNativeStackNavigator();

function TournamentNavigator() {
  return (
    <TournamentStack.Navigator screenOptions={{ headerShown: false }}>
      <TournamentStack.Screen name="TournamentList" component={TournamentsScreen} />
      <TournamentStack.Screen name="V4GameHub" component={V4GameHubScreen} />
      <TournamentStack.Screen name="Game" component={GameScreen} />
      <TournamentStack.Screen name="RouteMagicIntro" component={RouteMagicIntroScreen} />
      <TournamentStack.Screen name="RouteMagicGame" component={RouteMagicGameScreen} />
      <TournamentStack.Screen name="RouteMagicResult" component={RouteMagicResultScreen} />
      <TournamentStack.Screen name="RouteMagicLeaderboard" component={RouteMagicLeaderboardScreen} />
      <TournamentStack.Screen name="SpinWheelHome" component={SpinWheelHomeScreen} />
      <TournamentStack.Screen name="SpinWheelHistory" component={SpinWheelHistoryScreen} />
      <TournamentStack.Screen name="SpinWheelLeaderboard" component={SpinWheelLeaderboardScreen} />
    </TournamentStack.Navigator>
  );
}

function WalletNavigator() {
  const theme = useAppTheme();
  return (
    <WalletStack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: 'transparent' },
      }}
    >
      <WalletStack.Screen name="WalletHome" component={WalletScreen} />
      <WalletStack.Screen name="DepositAmount" component={DepositAmountScreen} />
      <WalletStack.Screen name="DepositInstructions" component={DepositInstructionsScreen} />
      <WalletStack.Screen name="DepositStatus" component={DepositStatusScreen} />
      <WalletStack.Screen name="DepositHistory" component={DepositHistoryScreen} />
      <WalletStack.Screen name="WithdrawalAmount" component={WithdrawalAmountScreen} />
      <WalletStack.Screen name="WithdrawalStatus" component={WithdrawalStatusScreen} />
      <WalletStack.Screen name="WithdrawalHistory" component={WithdrawalHistoryScreen} />
    </WalletStack.Navigator>
  );
}

function ShopNavigator() {
  const theme = useAppTheme();
  return (
    <ShopStack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: 'transparent' },
      }}
    >
      <ShopStack.Screen name="ShopHome" component={ShopScreen} />
      <ShopStack.Screen name="MarketplaceOrders" component={MarketplaceOrdersScreen} />
      <ShopStack.Screen name="MarketplaceOrderDetails" component={MarketplaceOrderDetailsScreen} />
      <ShopStack.Screen name="OfferDetails" component={OfferDetailsScreen} />
      <ShopStack.Screen name="StoreDetails" component={StoreDetailsScreen} />
      <ShopStack.Screen name="MarketplaceCheckout" component={MarketplaceCheckoutScreen} />
      <ShopStack.Screen
        name="MarketplaceCheckoutSuccess"
        component={MarketplaceCheckoutSuccessScreen}
      />
    </ShopStack.Navigator>
  );
}

function GuardedAdminScreen(props: any) {
  return (
    <AdminGuard navigation={props.navigation}>
      <AdminScreen {...props} />
    </AdminGuard>
  );
}

export default function AppTabs() {
  const theme = useAppTheme();
  function shouldHideTabBar(route: any) {
    const currentRoute = getFocusedRouteNameFromRoute(route) ?? 'TournamentList';
    return ['V4GameHub', 'RouteMagicIntro', 'RouteMagicGame', 'RouteMagicResult', 'RouteMagicLeaderboard', 'SpinWheelHome', 'SpinWheelHistory', 'SpinWheelLeaderboard'].includes(currentRoute);
  }

  function shouldHideShopTabBar(route: any) {
    const currentRoute = getFocusedRouteNameFromRoute(route) ?? 'ShopHome';
    return ['MarketplaceOrders', 'MarketplaceOrderDetails', 'OfferDetails', 'StoreDetails', 'MarketplaceCheckout', 'MarketplaceCheckoutSuccess'].includes(currentRoute);
  }

  return (
    <RootTabsStack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
      <RootTabsStack.Screen name="MainTabs">
        {() => (
          <RoleBasedBottomTabs
            playComponent={TournamentNavigator}
            shopComponent={ShopNavigator}
            walletComponent={WalletNavigator}
            adminComponent={GuardedAdminScreen}
            playOptions={({ route }: any) => ({
              tabBarStyle: shouldHideTabBar(route)
                ? { display: 'none' }
                : { backgroundColor: theme.tabBarBg, borderTopColor: theme.border, height: 68, paddingTop: 4 },
            })}
            shopOptions={({ route }: any) => ({
              tabBarStyle: shouldHideShopTabBar(route)
                ? { display: 'none' }
                : { backgroundColor: theme.tabBarBg, borderTopColor: theme.border, height: 68, paddingTop: 4 },
            })}
            walletOptions={{}}
          />
        )}
      </RootTabsStack.Screen>
      <RootTabsStack.Screen name="YouTubeTasksAdmin" component={YouTubeTasksAdminScreen} />
      <RootTabsStack.Screen name="YouTubeTask" component={YouTubeTaskScreen} />
      <RootTabsStack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
      <RootTabsStack.Screen name="TermsOfService" component={TermsOfServiceScreen} />
    </RootTabsStack.Navigator>
  );
}
