import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'gc_token';
const LEGACY_TOKEN_KEY = 'token';
const USER_KEY = 'user';
const INSTALL_ID_KEY = 'gc_install_id';

export async function saveToken(token: string) {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
  await AsyncStorage.removeItem(LEGACY_TOKEN_KEY);
}

export async function getToken() {
  const secureToken = await SecureStore.getItemAsync(TOKEN_KEY);
  if (secureToken) {
    return secureToken;
  }

  const legacyToken = await AsyncStorage.getItem(LEGACY_TOKEN_KEY);
  if (legacyToken) {
    await SecureStore.setItemAsync(TOKEN_KEY, legacyToken);
    await AsyncStorage.removeItem(LEGACY_TOKEN_KEY);
    return legacyToken;
  }

  return null;
}

export async function clearToken() {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await AsyncStorage.removeItem(LEGACY_TOKEN_KEY);
}

export async function saveUser(value: string) {
  await AsyncStorage.setItem(USER_KEY, value);
}

export async function getUser() {
  return AsyncStorage.getItem(USER_KEY);
}

export async function clearUser() {
  await AsyncStorage.removeItem(USER_KEY);
}

export async function getInstallId() {
  return AsyncStorage.getItem(INSTALL_ID_KEY);
}

export async function saveInstallId(value: string) {
  await AsyncStorage.setItem(INSTALL_ID_KEY, value);
}
