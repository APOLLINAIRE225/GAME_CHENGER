import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { ChronologyStartPayload } from '../../../types';

interface Props {
  data: ChronologyStartPayload;
  timeLeft: number;
  sent: boolean;
  onAnswer: (challengeId: string, orderedIds: string[]) => void;
}

export default function ChronologyGame({ data, timeLeft, sent, onAnswer }: Props) {
  const [order, setOrder] = useState<string[]>(data.events.map((e) => e.id));

  function move(index: number, direction: -1 | 1) {
    if (sent) return;
    const next = index + direction;
    if (next < 0 || next >= order.length) return;
    const copy = [...order];
    [copy[index], copy[next]] = [copy[next], copy[index]];
    setOrder(copy);
  }

  function handleSubmit() {
    if (sent) return;
    onAnswer(data.id, order);
  }

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.container}>
      <View style={s.header}>
        <Text style={s.progress}>Chrono {data.number}/{data.total}</Text>
        <Text style={[s.timer, { color: timeLeft > 8 ? '#F1F5F9' : '#EF4444' }]}>⏱ {timeLeft}s</Text>
      </View>

      <View style={s.titleBox}>
        <Text style={s.hint}>Du plus ancien au plus récent</Text>
        <Text style={s.title}>{data.title}</Text>
      </View>

      {order.map((eventId, index) => {
        const event = data.events.find((e) => e.id === eventId);
        if (!event) return null;
        return (
          <View key={eventId} style={s.row}>
            <View style={s.numBox}>
              <Text style={s.num}>{index + 1}</Text>
            </View>
            <Text style={s.label}>{event.label}</Text>
            <View style={s.arrows}>
              <TouchableOpacity onPress={() => move(index, -1)} disabled={sent || index === 0} style={s.arrowBtn}>
                <Text style={[s.arrow, (sent || index === 0) && s.arrowDisabled]}>↑</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => move(index, 1)} disabled={sent || index === order.length - 1} style={s.arrowBtn}>
                <Text style={[s.arrow, (sent || index === order.length - 1) && s.arrowDisabled]}>↓</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}

      <TouchableOpacity
        style={[s.submitBtn, sent && s.submitBtnDisabled]}
        onPress={handleSubmit}
        disabled={sent}
      >
        <Text style={s.submitText}>{sent ? '✅ Ordre envoyé' : "Valider l'ordre"}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll: { flex: 1 },
  container: { gap: 12, paddingBottom: 24 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progress: { color: '#64748B', fontSize: 12 },
  timer: { fontSize: 14, fontWeight: '700' },
  titleBox: { backgroundColor: '#111827', borderWidth: 1, borderColor: '#1E293B', borderRadius: 16, padding: 16 },
  hint: { color: '#64748B', fontSize: 11, marginBottom: 4 },
  title: { fontSize: 15, fontWeight: '800', color: '#F1F5F9' },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#111827', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#1E293B', gap: 10 },
  numBox: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#0A0F1E', alignItems: 'center', justifyContent: 'center' },
  num: { fontSize: 14, fontWeight: '800', color: '#60A5FA' },
  label: { flex: 1, color: '#F1F5F9', fontSize: 13 },
  arrows: { gap: 4 },
  arrowBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1E293B', borderRadius: 8 },
  arrow: { fontSize: 16, color: '#F8FAFC', fontWeight: '900' },
  arrowDisabled: { color: '#1E293B' },
  submitBtn: { backgroundColor: '#F59E0B', borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 8 },
  submitBtnDisabled: { backgroundColor: '#1E293B' },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
