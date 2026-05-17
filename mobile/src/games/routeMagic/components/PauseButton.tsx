import { TouchableOpacity, Text, StyleSheet } from 'react-native';

export default function PauseButton({
  paused,
  onPress,
}: {
  paused: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={s.button} onPress={onPress} activeOpacity={0.85}>
      <Text style={s.text}>{paused ? '▶' : '❚❚'}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  button: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(15,23,42,0.76)',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
});
