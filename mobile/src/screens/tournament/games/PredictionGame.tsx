import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { PredictionStartPayload, PredictionResultPayload } from '../../../types';

interface Props {
  data: PredictionStartPayload;
  timeLeft: number;
  sent: boolean;
  predValue: string;
  setPredValue: (v: string) => void;
  onSubmit: (number: number) => void;
}

export default function PredictionGame({ data, timeLeft, sent, predValue, setPredValue, onSubmit }: Props) {
  function handleSubmit() {
    const n = parseInt(predValue, 10);
    if (isNaN(n) || n < 1 || n > 1000) return;
    onSubmit(n);
  }

  return (
    <View style={s.container}>
      <View style={s.top}>
        <Text style={s.emoji}>🔢</Text>
        <Text style={s.title}>Prédiction</Text>
        <Text style={s.hint}>{data.hint}</Text>
        <Text style={[s.timer, { color: timeLeft > 10 ? '#F1F5F9' : '#EF4444' }]}>⏱ {timeLeft}s</Text>
      </View>

      {!sent ? (
        <View style={s.form}>
          <TextInput
            style={s.input}
            keyboardType="number-pad"
            placeholder="Ton nombre (1 - 1000)"
            placeholderTextColor="#475569"
            value={predValue}
            onChangeText={setPredValue}
            maxLength={4}
          />
          <TouchableOpacity style={s.btn} onPress={handleSubmit}>
            <Text style={s.btnText}>Valider</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={s.sent}>
          <Text style={s.sentEmoji}>✅</Text>
          <Text style={s.sentText}>Nombre soumis : {predValue}</Text>
          <Text style={s.sentSub}>En attente des autres joueurs...</Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  top: { alignItems: 'center', gap: 6 },
  emoji: { fontSize: 48, marginBottom: 4 },
  title: { fontSize: 22, fontWeight: '900', color: '#F1F5F9' },
  hint: { fontSize: 13, color: '#94A3B8', textAlign: 'center' },
  timer: { fontSize: 20, fontWeight: '800', marginTop: 4 },
  form: { width: '100%', gap: 12 },
  input: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 16,
    padding: 18,
    color: '#F59E0B',
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
  },
  btn: { backgroundColor: '#2563EB', borderRadius: 14, padding: 18, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  sent: { alignItems: 'center', gap: 8 },
  sentEmoji: { fontSize: 48 },
  sentText: { fontSize: 18, fontWeight: '700', color: '#10B981' },
  sentSub: { fontSize: 13, color: '#64748B' },
});
