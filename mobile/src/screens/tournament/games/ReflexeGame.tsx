import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { GamePhase } from '../../../types';

interface Props {
  phase: GamePhase;
  timeLeft: number;
  onReflexe: () => void;
}

export default function ReflexeGame({ phase, timeLeft, onReflexe }: Props) {
  const isGo = phase === 'reflexe_go';

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      style={[s.container, isGo && s.containerGo]}
      onPress={onReflexe}
    >
      {phase === 'reflexe_ready' && (
        <>
          <Text style={s.emoji}>👀</Text>
          <Text style={s.title}>Prêt...</Text>
          <Text style={s.sub}>Appuie dès que l'écran devient rouge !</Text>
        </>
      )}
      {isGo && (
        <>
          <Text style={s.titleGo}>TAPE !</Text>
          <Text style={[s.timer, { color: timeLeft > 4 ? '#fff' : '#FCA5A5' }]}>⏱ {timeLeft}s</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0F1E', justifyContent: 'center', alignItems: 'center', gap: 12, borderRadius: 24 },
  containerGo: { backgroundColor: '#991B1B' },
  emoji: { fontSize: 52 },
  title: { fontSize: 32, fontWeight: '900', color: '#fff' },
  titleGo: { fontSize: 52, fontWeight: '900', color: '#fff' },
  sub: { fontSize: 15, color: '#94A3B8', textAlign: 'center', paddingHorizontal: 32 },
  timer: { fontSize: 22, fontWeight: '800' },
});
