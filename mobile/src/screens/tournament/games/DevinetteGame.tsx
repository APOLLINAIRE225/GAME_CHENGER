import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { DevinettePayload } from '../../../types';

interface Props {
  data: DevinettePayload;
  timeLeft: number;
  wrongAnswer: boolean;
  onAnswer: (devinetteId: string, answer: string) => void;
}

export default function DevinetteGame({ data, timeLeft, wrongAnswer, onAnswer }: Props) {
  const [input, setInput] = useState('');

  function handleSubmit() {
    if (!input.trim()) return;
    onAnswer(data.id, input.trim());
    setInput('');
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.progress}>Devinette {data.number}/{data.total}</Text>
        <Text style={[s.timer, { color: timeLeft > 10 ? '#F1F5F9' : '#EF4444' }]}>⏱ {timeLeft}s</Text>
      </View>

      <View style={s.questionBox}>
        <Text style={s.questionText}>{data.text}</Text>
        {data.hint && <Text style={s.hint}>💡 {data.hint}</Text>}
      </View>

      {wrongAnswer && (
        <View style={s.wrongBanner}>
          <Text style={s.wrongText}>Mauvaise réponse, réessaie !</Text>
        </View>
      )}

      <View style={s.inputRow}>
        <TextInput
          style={[s.input, wrongAnswer && s.inputWrong]}
          placeholder="Ta réponse..."
          placeholderTextColor="#475569"
          value={input}
          onChangeText={setInput}
          onSubmitEditing={handleSubmit}
          returnKeyType="send"
          autoCapitalize="none"
        />
        <TouchableOpacity style={s.sendBtn} onPress={handleSubmit}>
          <Text style={s.sendBtnText}>➤</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progress: { color: '#64748B', fontSize: 12 },
  timer: { fontSize: 14, fontWeight: '700' },
  questionBox: { backgroundColor: '#111827', borderWidth: 1, borderColor: '#1E293B', borderRadius: 16, padding: 20 },
  questionText: { fontSize: 16, color: '#F1F5F9', fontWeight: '600', lineHeight: 24 },
  hint: { fontSize: 12, color: '#64748B', marginTop: 10 },
  wrongBanner: { backgroundColor: 'rgba(239,68,68,0.12)', borderRadius: 12, padding: 12 },
  wrongText: { color: '#EF4444', fontWeight: '600', textAlign: 'center', fontSize: 13 },
  inputRow: { flexDirection: 'row', gap: 10 },
  input: { flex: 1, backgroundColor: '#111827', borderWidth: 1, borderColor: '#1E293B', borderRadius: 14, padding: 14, color: '#F1F5F9', fontSize: 15 },
  inputWrong: { borderColor: '#EF4444' },
  sendBtn: { backgroundColor: '#2563EB', borderRadius: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  sendBtnText: { color: '#fff', fontSize: 18 },
});
