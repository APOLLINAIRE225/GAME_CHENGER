import { Dimensions, PixelRatio, Platform } from 'react-native';
import * as Application from 'expo-application';
import * as Battery from 'expo-battery';
import * as Crypto from 'expo-crypto';
import * as Device from 'expo-device';
import * as Localization from 'expo-localization';
import * as Network from 'expo-network';
import { getInstallId, saveInstallId } from './secureSession';

export type MissionBehaviorState = {
  touchCount: number;
  motionEvents: number;
  foregroundMs: number;
  backgroundMs: number;
  screenOffEvents: number;
  appState: string;
};

async function getOrCreateInstallId() {
  const existing = await getInstallId();
  if (existing) {
    return existing;
  }

  const seed = `${Date.now()}:${Math.random()}:${Application.applicationId ?? 'gc-app'}`;
  const created = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, seed);
  await saveInstallId(created);
  return created;
}

function inferEmulator(buildFingerprint: string | null) {
  const fingerprint = (buildFingerprint ?? '').toLowerCase();
  return !Device.isDevice
    || fingerprint.includes('generic')
    || fingerprint.includes('emulator')
    || fingerprint.includes('sdk_gphone')
    || fingerprint.includes('vbox');
}

export async function collectMissionDeviceContext() {
  const screen = Dimensions.get('window');
  const locales = Localization.getLocales();
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? null;
  const locale = locales[0]?.languageTag ?? null;
  const installReferrer = Platform.OS === 'android'
    ? await Application.getInstallReferrerAsync().catch(() => null)
    : null;
  const installationTime = await Application.getInstallationTimeAsync().catch(() => null);
  const networkState = await Network.getNetworkStateAsync().catch(() => null);
  const rooted = await Device.isRootedExperimentalAsync().catch(() => false);
  const installId = await getOrCreateInstallId();

  const payload = {
    install_id: installId,
    android_id: Platform.OS === 'android' ? Application.getAndroidId() : null,
    screen_resolution: `${Math.round(screen.width)}x${Math.round(screen.height)}`,
    screen_width: Math.round(screen.width),
    screen_height: Math.round(screen.height),
    screen_dpi: Math.round(PixelRatio.get() * 160),
    timezone,
    locale,
    app_version: Application.nativeApplicationVersion,
    app_build: Application.nativeBuildVersion,
    os_version: Device.osVersion,
    os_name: Device.osName,
    os_build_id: Device.osBuildId,
    os_build_fingerprint: Device.osBuildFingerprint,
    device_brand: Device.brand,
    device_manufacturer: Device.manufacturer,
    device_model: Device.modelName,
    is_physical_device: Device.isDevice,
    is_emulator: inferEmulator(Device.osBuildFingerprint),
    is_rooted: rooted,
    hook_detected: false,
    app_install_store: installReferrer ? 'play_store' : 'unknown',
    install_referrer: installReferrer,
    installation_time: installationTime?.toISOString() ?? null,
    network_type: networkState?.type ?? 'unknown',
  };

  const fingerprintSource = JSON.stringify({
    android_id: payload.android_id,
    screen_resolution: payload.screen_resolution,
    screen_dpi: payload.screen_dpi,
    timezone: payload.timezone,
    locale: payload.locale,
    app_version: payload.app_version,
    os_version: payload.os_version,
    install_referrer: payload.install_referrer,
    install_id: payload.install_id,
  });

  const deviceFingerprint = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    fingerprintSource,
  );

  return {
    device: {
      ...payload,
      device_fingerprint: deviceFingerprint,
    },
    install_referrer: installReferrer,
    network: {
      network_type: networkState?.type ?? 'unknown',
      is_connected: networkState?.isConnected ?? null,
      is_internet_reachable: networkState?.isInternetReachable ?? null,
    },
  };
}

export async function buildMissionBehaviorPayload(state: MissionBehaviorState) {
  const batteryLevel = await Battery.getBatteryLevelAsync().catch(() => null);
  const networkState = await Network.getNetworkStateAsync().catch(() => null);

  return {
    timestamp_ms: Date.now(),
    touch_count: state.touchCount,
    motion_events: state.motionEvents,
    foreground_ms: state.foregroundMs,
    background_ms: state.backgroundMs,
    screen_off_events: state.screenOffEvents,
    app_state: state.appState,
    battery_level: batteryLevel,
    network_type: networkState?.type ?? 'unknown',
    local_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? null,
    local_time_iso: new Date().toISOString(),
  };
}
