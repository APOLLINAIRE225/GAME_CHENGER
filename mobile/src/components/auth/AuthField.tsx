import { ReactNode, forwardRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useAppTheme } from '../../theme/appTheme';

type AuthFieldProps = TextInputProps & {
  label: string;
  icon: ReactNode;
  error?: string;
  rightAdornment?: ReactNode;
  rightAction?: {
    label: string;
    onPress: () => void;
  };
};

export const AuthField = forwardRef<TextInput, AuthFieldProps>(function AuthField({
  label,
  icon,
  error,
  rightAdornment,
  rightAction,
  onFocus,
  onBlur,
  ...props
}: AuthFieldProps, ref) {
  const theme = useAppTheme();
  const focused = useSharedValue(0);

  const shellStyle = useAnimatedStyle(() => ({
    borderColor: error
      ? '#F97373'
      : interpolateColor(
          focused.value,
          [0, 1],
          theme.isDark
            ? ['rgba(255, 255, 255, 0.05)', '#eb823d']
            : ['transparent', '#eb823d']
        ),
    borderWidth: theme.isDark ? 1.5 : (error || focused.value ? 1.5 : 0),
    shadowOpacity: focused.value && theme.isDark ? 0.2 : 0,
    backgroundColor: theme.isDark 
      ? 'rgba(255, 255, 255, 0.03)' 
      : (focused.value ? '#FFFFFF' : '#FEEAE0'),
  }), [error, theme.isDark]);

  return (
    <View style={s.group}>
      <View style={s.header}>
        {label && !theme.isDark ? null : ( // Hide label in light mode to use placeholder only
           <Text style={[s.label, !theme.isDark && s.labelLight]}>{label}</Text>
        )}
        {rightAction ? (
          <Pressable onPress={rightAction.onPress}>
            <Text style={[s.rightAction, !theme.isDark && s.rightActionLight]}>{rightAction.label}</Text>
          </Pressable>
        ) : null}
      </View>

      <Animated.View style={[s.shell, shellStyle, !theme.isDark && s.shellLight]}>
        {icon && theme.isDark && <View style={s.iconWrap}>{icon}</View>}
        <TextInput
          ref={ref}
          {...props}
          style={[s.input, !theme.isDark && s.inputLight]}
          placeholderTextColor={theme.isDark ? '#6B7280' : '#8A8A8A'}
          selectionColor="#eb823d"
          onFocus={(event) => {
            focused.value = withTiming(1, { duration: 180 });
            onFocus?.(event);
          }}
          onBlur={(event) => {
            focused.value = withTiming(0, { duration: 180 });
            onBlur?.(event);
          }}
        />
        {rightAdornment}
      </Animated.View>

      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
});

const s = StyleSheet.create({
  group: {
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  label: {
    color: '#EDF1FF',
    fontSize: 13,
    fontWeight: '700',
  },
  labelLight: {
    color: '#1F2937',
  },
  rightAction: {
    color: '#eb823d',
    fontSize: 12,
    fontWeight: '700',
  },
  rightActionLight: {
    color: '#eb823d',
  },
  shell: {
    minHeight: 62,
    borderRadius: 14,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 12,
  },
  shellLight: {
    borderRadius: 10,
    shadowColor: '#eb823d',
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
  },
  iconWrap: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    color: '#F8FAFF',
    fontSize: 16,
    paddingVertical: 18,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  },
  inputLight: {
    color: '#494949',
    fontWeight: '500',
  },
  error: {
    color: '#FF8B8B',
    fontSize: 12,
    marginLeft: 4,
  },
});
