import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { FontAwesome, Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../theme/appTheme';

export function AuthSocialRow() {
  const theme = useAppTheme();
  
  const items = [
    { id: 'google', label: 'Google', icon: <FontAwesome name="google" size={20} color="#EA4335" /> },
    { id: 'facebook', label: 'Facebook', icon: <FontAwesome name="facebook" size={20} color="#1877F2" /> },
    { id: 'apple', label: 'Apple', icon: <Ionicons name="logo-apple" size={22} color={theme.isDark ? '#FFF' : '#000'} /> },
  ];

  return (
    <View style={s.wrap}>
      {items.map((item) => (
        <Pressable
          key={item.id}
          style={[s.button, !theme.isDark && s.buttonLight]}
          onPress={() => Alert.alert('Bientot disponible', `${item.label} arrive bientot.`)}
        >
          {item.icon}
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
  },
  button: {
    width: 68,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1C2431',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  buttonLight: {
    backgroundColor: '#ECECEC',
    borderColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
  },
});
