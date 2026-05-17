import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { CalculFlashPayload } from '../../../types';

interface Props {
  data: CalculFlashPayload;
  timeLeft: number;
  sent: boolean;
  onAnswer: (operationId: string, answer: number) => void;
}

export default function CalculFlashGame({ data, timeLeft, sent, onAnswer }: Props) {
  const [input, setInput] = useState('');

  function handleSubmit() {
    const n = Number(input);
    if (isNaN(n) || input.trim() === '') return;
    onAnswer(data.id, Math.trunc(n));
  }

  return (
    <View style={s.container}>
      <Text style={s.progress}>Calcul {data.number}/{data.total}</Text>

      <View style={s.expressionBox}>
        <Text style={s.expressionLabel}>Opération</Text>
        <Text style={s.expression}>{data.expression}</Text>
        <Text style={[s.timer, { color: timeLeft > 4 ? '#F59E0B' : '#EF4444' }]}>⏱ {timeLeft}s</Text>
      </View>

      {!sent ? (
        <View style={s.form}>
          <TextInput
            style={s.input}
            keyboardType="number-pad"
            placeholder="Résultat"
            placeholderTextColor="#475569"
            value={input}
            onChangeText={setInput}
            onSubmitEditing={handleSubmit}
            returnKeyType="done"
            autoFocus
          />
          <TouchableOpacity style={s.btn} onPress={handleSubmit}>
            <Text style={s.btnText}>Valider</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={s.sent}>
          <Text style={s.sentEmoji}>✅</Text>
          <Text style={s.sentText}>Réponse envoyée</Text>
          <Text style={s.sentSub}>Attente de la fin du chrono...</Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, gap: 20, alignItems: 'center', justifyContent: 'center' },
  progress: { color: '#64748B', fontSize: 12 },
  expressionBox: { backgroundColor: '#111827', borderWidth: 1, borderColor: '#1E293B', borderRadius: 20, padding: 28, alignItems: 'center', width: '100%' },
  expressionLabel: { color: '#64748B', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  expression: { fontSize: 48, fontWeight: '900', color: '#F8FAFC', letterSpacing: 2 },
  timer: { fontSize: 15, fontWeight: '700', marginTop: 12 },
  form: { width: '100%', gap: 12 },
  input: { backgroundColor: '#0A0F1E', borderWidth: 1, borderColor: '#1E293B', borderRadius: 16, padding: 18, color: '#38BDF8', fontSize: 32, fontWeight: '900', textAlign: 'center' },
  btn: { backgroundColor: '#0EA5E9', borderRadius: 14, padding: 18, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  sent: { alignItems: 'center', gap: 8 },
  sentEmoji: { fontSize: 48 },
  sentText: { fontSize: 18, fontWeight: '700', color: '#10B981' },
  sentSub: { fontSize: 13, color: '#64748B' },
});
