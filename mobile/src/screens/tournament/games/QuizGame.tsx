import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { QuestionPayload } from '../../../types';

interface Props {
  data: QuestionPayload;
  timeLeft: number;
  selectedAns: string | null;
  correctAns: string | null;
  onAnswer: (questionId: string, answer: string) => void;
}

export default function QuizGame({ data, timeLeft, selectedAns, correctAns, onAnswer }: Props) {
  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.progress}>Question {data.number}/{data.total}</Text>
        <View style={s.timerWrap}>
          <View style={[s.timerBar, { width: `${(timeLeft / data.duration) * 100}%`, backgroundColor: timeLeft > 5 ? '#3B82F6' : '#EF4444' }]} />
        </View>
        <Text style={[s.timerText, { color: timeLeft > 5 ? '#F1F5F9' : '#EF4444' }]}>{timeLeft}s</Text>
      </View>

      <View style={s.questionBox}>
        <Text style={s.questionText}>{data.text}</Text>
      </View>

      <View style={s.options}>
        {data.options.map((opt) => {
          const isSelected = selectedAns === opt;
          const isCorrect = correctAns === opt;
          const isWrong = correctAns !== null && isSelected && !isCorrect;
          let bg = '#111827';
          let border = '#1E293B';
          if (isCorrect) { bg = 'rgba(16,185,129,0.15)'; border = '#10B981'; }
          else if (isWrong) { bg = 'rgba(239,68,68,0.15)'; border = '#EF4444'; }
          else if (isSelected) { bg = 'rgba(59,130,246,0.15)'; border = '#3B82F6'; }

          return (
            <TouchableOpacity
              key={opt}
              style={[s.option, { backgroundColor: bg, borderColor: border }]}
              onPress={() => onAnswer(data.id, opt)}
              disabled={selectedAns !== null}
              activeOpacity={0.8}
            >
              <Text style={s.optionText}>{opt}</Text>
              {isCorrect && <Text style={s.badge}>✓</Text>}
              {isWrong && <Text style={[s.badge, { color: '#EF4444' }]}>✗</Text>}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  progress: { color: '#64748B', fontSize: 12 },
  timerWrap: { flex: 1, height: 6, backgroundColor: '#1E293B', borderRadius: 3, overflow: 'hidden' },
  timerBar: { height: '100%', borderRadius: 3 },
  timerText: { fontSize: 13, fontWeight: '700', width: 30, textAlign: 'right' },
  questionBox: { backgroundColor: '#111827', borderWidth: 1, borderColor: '#1E293B', borderRadius: 16, padding: 20, marginBottom: 16 },
  questionText: { fontSize: 16, color: '#F1F5F9', fontWeight: '600', lineHeight: 22 },
  options: { gap: 10 },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderRadius: 14, padding: 16 },
  optionText: { color: '#F1F5F9', fontSize: 14, fontWeight: '500', flex: 1 },
  badge: { fontSize: 16, color: '#10B981', fontWeight: '900' },
});
