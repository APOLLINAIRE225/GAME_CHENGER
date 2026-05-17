import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useState } from 'react';
import { getApiErrorMessage } from '../../../api/client';
import { useSpinWheelStore } from '../../../store/spinWheelStore';
import { formatCooldown } from '../utils/time';

export function useSpinWheel() {
  const { status, history, loading, spinning, lastReward, fetchStatus, fetchHistory, fetchLeaderboard, spin, purchaseSpins, clearLastReward } = useSpinWheelStore();
  const [cooldownLabel, setCooldownLabel] = useState('Disponible');

  useEffect(() => {
    fetchStatus().catch(() => {});
    fetchHistory().catch(() => {});
    fetchLeaderboard().catch(() => {});
  }, [fetchStatus, fetchHistory, fetchLeaderboard]);

  useEffect(() => {
    const update = () => setCooldownLabel(formatCooldown(status?.freeSpinAvailableAt ?? null));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [status?.freeSpinAvailableAt]);

  async function triggerSpin() {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      return await spin();
    } catch (error) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      throw new Error(getApiErrorMessage(error, 'Spin impossible pour le moment.'));
    }
  }

  async function unlockSpins(packKey: string) {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
    try {
      return await purchaseSpins(packKey);
    } catch (error) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      throw new Error(getApiErrorMessage(error, 'Achat du pack impossible.'));
    }
  }

  const refresh = useCallback(async () => {
    await Promise.all([fetchStatus(), fetchHistory(), fetchLeaderboard()]);
  }, [fetchStatus, fetchHistory, fetchLeaderboard]);

  return {
    status,
    history,
    loading,
    spinning,
    lastReward,
    cooldownLabel,
    triggerSpin,
    unlockSpins,
    refresh,
    clearLastReward,
  };
}
