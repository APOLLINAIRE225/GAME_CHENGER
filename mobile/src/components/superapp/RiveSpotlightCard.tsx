import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Fit, RiveView, useRiveFile, type RiveFileInput } from '@rive-app/react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../theme/appTheme';

type Props = {
  riveSource: RiveFileInput;
  artboardName?: string;
  stateMachineName?: string;
  onPress?: () => void;
};

export default function RiveSpotlightCard({
  riveSource,
  artboardName,
  stateMachineName,
  onPress,
}: Props) {
  const theme = useAppTheme();
  const { riveFile, isLoading, error } = useRiveFile(riveSource);

  return (
    <Pressable style={({ pressed }) => [s.wrap, pressed && s.pressed]} onPress={onPress}>
      <View style={s.card}>
        <LinearGradient
          colors={theme.isDark ? ['#07111F', '#0E1728'] : ['rgba(194,96,64,0.22)', 'rgba(255,255,255,0.08)']}
          style={StyleSheet.absoluteFill}
        />

        <View style={s.riveStage}>
          {isLoading ? (
            <View style={s.centerFallback}>
              <ActivityIndicator color="#67E8F9" />
            </View>
          ) : error || !riveFile ? (
            <View style={s.centerFallback}>
              <Ionicons name="sparkles" size={28} color="#F8FAFF" />
            </View>
          ) : (
            <RiveView
              file={riveFile}
              artboardName={artboardName}
              stateMachineName={stateMachineName}
              fit={Fit.Cover}
              autoPlay
              style={s.rive}
            />
          )}

          <LinearGradient
            colors={['rgba(5,10,20,0)', 'rgba(5,10,20,0.12)', 'rgba(5,10,20,0.82)']}
            style={StyleSheet.absoluteFill}
          />
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: {
    marginBottom: 8,
  },
  card: {
    minHeight: 212,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.14)',
    backgroundColor: 'rgba(255, 247, 242, 0.34)',
  },
  pressed: {
    transform: [{ scale: 0.985 }],
    opacity: 0.96,
  },
  riveStage: {
    height: 212,
    backgroundColor: 'transparent',
  },
  rive: {
    width: '100%',
    height: '100%',
  },
  centerFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
