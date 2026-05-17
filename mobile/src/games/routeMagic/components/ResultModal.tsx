import { BlurView } from 'expo-blur';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function ResultModal({
  visible,
  title,
  subtitle,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
  tertiaryLabel,
  onTertiary,
}: {
  visible: boolean;
  title: string;
  subtitle: string;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  tertiaryLabel?: string;
  onTertiary?: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={s.overlay}>
        <BlurView intensity={36} tint="dark" style={s.card}>
          <Text style={s.title}>{title}</Text>
          <Text style={s.subtitle}>{subtitle}</Text>
          <TouchableOpacity style={s.primary} onPress={onPrimary}>
            <Text style={s.primaryText}>{primaryLabel}</Text>
          </TouchableOpacity>
          {secondaryLabel && onSecondary ? (
            <TouchableOpacity style={s.secondary} onPress={onSecondary}>
              <Text style={s.secondaryText}>{secondaryLabel}</Text>
            </TouchableOpacity>
          ) : null}
          {tertiaryLabel && onTertiary ? (
            <TouchableOpacity style={s.tertiary} onPress={onTertiary}>
              <Text style={s.tertiaryText}>{tertiaryLabel}</Text>
            </TouchableOpacity>
          ) : null}
        </BlurView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(3,8,20,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.16)',
    padding: 22,
  },
  title: {
    color: '#F8FAFF',
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 10,
  },
  subtitle: {
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 18,
  },
  primary: {
    minHeight: 52,
    borderRadius: 18,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  secondary: {
    minHeight: 48,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  secondaryText: {
    color: '#CBD5E1',
    fontSize: 14,
    fontWeight: '700',
  },
  tertiary: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  tertiaryText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});
