import { useEffect } from 'react';
import { Alert, View } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { hasAdminAccess } from '../../lib/access';

export default function AdminGuard({
  navigation,
  children,
}: {
  navigation: any;
  children: React.ReactNode;
}) {
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!hasAdminAccess(user?.role)) {
      Alert.alert('Access denied', 'Accès refusé.');
      navigation.navigate('Home');
    }
  }, [navigation, user?.role]);

  if (!hasAdminAccess(user?.role)) {
    return <View style={{ flex: 1, backgroundColor: '#030712' }} />;
  }

  return <>{children}</>;
}
