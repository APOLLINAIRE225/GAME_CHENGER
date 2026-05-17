import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { GamePhase, MemoryShowPayload, MemoryInputPayload } from '../../../types';

// Emojis affichés par le serveur → noms de couleurs attendus par answer_memory
const EMOJI_TO_COLOR: Record<string, string> = {
  '🔴': 'rouge',
  '🔵': 'bleu',
  '🟢': 'vert',
  '🟡': 'jaune',
  '🟣': 'violet',
  '🟠': 'orange',
};

const COLOR_META: Record<string, { emoji: string; bg: string }> = {
  rouge:  { emoji: '🔴', bg: '#EF4444' },
  bleu:   { emoji: '🔵', bg: '#3B82F6' },
  vert:   { emoji: '🟢', bg: '#10B981' },
  jaune:  { emoji: '🟡', bg: '#F59E0B' },
  violet: { emoji: '🟣', bg: '#8B5CF6' },
  orange: { emoji: '🟠', bg: '#F97316' },
};

interface Props {
  phase: GamePhase;
  showData: MemoryShowPayload | null;
  inputData: MemoryInputPayload | null;
  timeLeft: number;
  selected: string[];
  sent: boolean;
  onToggle: (color: string) => void;
  onClear: () => void;
  onSubmit: () => void;
}

export default function MemoryGame({ phase, showData, inputData, timeLeft, selected, sent, onToggle, onClear, onSubmit }: Props) {
  if (phase === 'memory_show' && showData) {
    return (
      <View style={s.container}>
        <Text style={s.subRound}>Séquence {showData.subRound}/{showData.totalSub}</Text>
        <Text style={s.title}>Mémorise !</Text>
        <Text style={s.subtitle}>{showData.sequence.length} couleurs dans l'ordre</Text>
        <View style={s.emojiGrid}>
          {showData.sequence.map((emoji, i) => (
            <View key={i} style={s.emojiBox}>
              <Text style={s.emoji}>{emoji}</Text>
            </View>
          ))}
        </View>
        <Text style={s.memorize}>Mémorise maintenant...</Text>
      </View>
    );
  }

  if (phase === 'memory_input' && inputData) {
    const needed = inputData.length;
    return (
      <View style={s.container}>
        <View style={s.inputHeader}>
          <Text style={s.inputTitle}>Reproduis ({selected.length}/{needed})</Text>
          <Text style={[s.timer, { color: timeLeft > 8 ? '#F1F5F9' : '#EF4444' }]}>⏱ {timeLeft}s</Text>
        </View>

        {/* Séquence saisie */}
        <View style={s.selectedRow}>
          {Array.from({ length: needed }).map((_, i) => {
            const color = selected[i];
            return (
              <View
                key={i}
                style={[s.selectedBox, color ? { backgroundColor: COLOR_META[color]?.bg + '40', borderColor: COLOR_META[color]?.bg } : {}]}
              >
                {color ? <Text style={s.selectedEmoji}>{COLOR_META[color]?.emoji}</Text> : <Text style={s.selectedPlaceholder}>{needed - i}</Text>}
              </View>
            );
          })}
        </View>

        {/* Palette */}
        <View style={s.palette}>
          {Object.entries(COLOR_META).map(([color, { emoji, bg }]) => (
            <TouchableOpacity
              key={color}
              style={[s.colorBtn, { backgroundColor: bg + '30', borderColor: bg }]}
              onPress={() => onToggle(color)}
              disabled={sent}
              activeOpacity={0.7}
            >
              <Text style={s.colorEmoji}>{emoji}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.actions}>
          <TouchableOpacity style={s.clearBtn} onPress={onClear} disabled={sent || selected.length === 0}>
            <Text style={s.clearText}>Effacer</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.submitBtn, (sent || selected.length !== needed) && s.submitBtnDisabled]}
            onPress={onSubmit}
            disabled={sent || selected.length !== needed}
          >
            <Text style={s.submitText}>{sent ? '✅ Envoyé' : 'Valider'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return null;
}

export { EMOJI_TO_COLOR };

const s = StyleSheet.create({
  container: { flex: 1, gap: 16 },
  subRound: { color: '#64748B', fontSize: 12, textAlign: 'center' },
  title: { fontSize: 26, fontWeight: '900', color: '#F1F5F9', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#94A3B8', textAlign: 'center' },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginVertical: 8 },
  emojiBox: { width: 56, height: 56, borderRadius: 14, backgroundColor: '#111827', borderWidth: 1, borderColor: '#1E293B', alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 28 },
  memorize: { color: '#64748B', textAlign: 'center', fontSize: 13 },

  inputHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  inputTitle: { fontSize: 15, fontWeight: '700', color: '#F1F5F9' },
  timer: { fontSize: 14, fontWeight: '700' },
  selectedRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, minHeight: 52, padding: 8, backgroundColor: '#0A0F1E', borderRadius: 14, borderWidth: 1, borderColor: '#1E293B' },
  selectedBox: { width: 44, height: 44, borderRadius: 10, borderWidth: 2, borderColor: '#1E293B', alignItems: 'center', justifyContent: 'center' },
  selectedEmoji: { fontSize: 22 },
  selectedPlaceholder: { fontSize: 10, color: '#475569' },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  colorBtn: { width: 68, height: 68, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  colorEmoji: { fontSize: 30 },
  actions: { flexDirection: 'row', gap: 10 },
  clearBtn: { flex: 1, backgroundColor: '#1E293B', borderRadius: 12, padding: 14, alignItems: 'center' },
  clearText: { color: '#94A3B8', fontWeight: '600' },
  submitBtn: { flex: 1, backgroundColor: '#10B981', borderRadius: 12, padding: 14, alignItems: 'center' },
  submitBtnDisabled: { backgroundColor: '#1E293B' },
  submitText: { color: '#fff', fontWeight: '700' },
});
