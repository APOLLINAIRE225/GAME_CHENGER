import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useCallback, useEffect } from 'react';

export function useSpinWheelAudio() {
  const spinPlayer = useAudioPlayer(require('../assets/spin-start.wav'));
  const rewardPlayer = useAudioPlayer(require('../assets/reward-win.wav'));
  const jackpotPlayer = useAudioPlayer(require('../assets/jackpot.wav'));

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'mixWithOthers',
    }).catch(() => {});
  }, []);

  const replay = useCallback((player: any) => {
    try {
      player.seekTo(0);
      player.play();
    } catch {}
  }, []);

  return {
    playSpinStart: () => replay(spinPlayer),
    playRewardWin: () => replay(rewardPlayer),
    playJackpot: () => replay(jackpotPlayer),
  };
}
