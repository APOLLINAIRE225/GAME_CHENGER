import { useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as authApi from '../../api/auth';
import { getApiErrorMessage } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { AuthGradientButton } from '../../components/auth/AuthGradientButton';
import { AuthSocialRow } from '../../components/auth/AuthSocialRow';
import { AuthField } from '../../components/auth/AuthField';
import { AuthGlassCard } from '../../components/auth/AuthGlassCard';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { registerSchema } from '../../components/auth/authSchemas';
import { useAppTheme } from '../../theme/appTheme';

type RegisterValues = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
};

export default function RegisterScreen({ navigation }: any) {
  const setAuth = useAuthStore((s) => s.setAuth);
  const theme = useAppTheme();
  const emailRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const iconColor = theme.isDark ? '#6B7280' : '#A0AABF';
  const buttonColors = ['#eb823d', '#ff9f5a'] as const;

  const {
    control,
    handleSubmit,
    formState: { errors, isValid, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: yupResolver(registerSchema),
    mode: 'onChange',
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      acceptedTerms: false,
    },
  });

  async function onSubmit(values: RegisterValues) {
    try {
      const { data } = await authApi.register(
        values.fullName.trim(),
        values.email.trim().toLowerCase(),
        values.password,
        values.phone.trim(),
      );
      await setAuth(data.user, data.token);
      Alert.alert('Compte créé', 'Inscription réussie.');
    } catch (error) {
      Alert.alert('Erreur', getApiErrorMessage(error, "Création du compte impossible."));
    }
  }

  return (
    <AuthLayout>
      <AuthGlassCard>
        <View style={s.cardContent}>
          <View style={s.headerWrap}>
            <Text style={[s.title, !theme.isDark && s.titleLight]}>Create Account</Text>
            <Text style={[s.subtitle, !theme.isDark && s.subtitleLight]}>
              Create an account so you can explore all the existing jobs
            </Text>
          </View>

          <View style={s.formZone}>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <AuthField
                  label="Email"
                  icon={<Ionicons name="mail-outline" size={18} color={iconColor} />}
                  placeholder="Email"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  autoFocus
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                  onSubmitEditing={() => passwordRef.current?.focus()}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <AuthField
                  label="Password"
                  icon={<Ionicons name="lock-closed-outline" size={18} color={iconColor} />}
                  placeholder="Password"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="password-new"
                  textContentType="newPassword"
                  returnKeyType="next"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.password?.message}
                  ref={passwordRef}
                  onSubmitEditing={() => confirmRef.current?.focus()}
                  rightAdornment={
                    <Pressable onPress={() => setShowPassword((current) => !current)}>
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={iconColor}
                      />
                    </Pressable>
                  }
                />
              )}
            />

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, onBlur, value } }) => (
                <AuthField
                  label="Confirm Password"
                  icon={<Ionicons name="shield-checkmark-outline" size={18} color={iconColor} />}
                  placeholder="Confirm Password"
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="done"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.confirmPassword?.message}
                  ref={confirmRef}
                  onSubmitEditing={handleSubmit(onSubmit)}
                  rightAdornment={
                    <Pressable onPress={() => setShowConfirmPassword((current) => !current)}>
                      <Ionicons
                        name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={iconColor}
                      />
                    </Pressable>
                  }
                />
              )}
            />
          </View>

          <AuthGradientButton
            title="Sign up"
            colors={buttonColors}
            onPress={handleSubmit(onSubmit)}
            disabled={!isValid}
            loading={isSubmitting}
          />

          <Pressable style={s.switchLink} onPress={() => navigation.navigate('Login')}>
            <Text style={[s.switchText, !theme.isDark && s.switchTextLight]}>
              Already have an account
            </Text>
          </Pressable>

          <View style={s.socialZone}>
            <View style={s.dividerRow}>
              <Text style={[s.socialLabel, !theme.isDark && s.socialLabelLight]}>Or continue with</Text>
            </View>
            <AuthSocialRow />
          </View>
        </View>
      </AuthGlassCard>
    </AuthLayout>
  );
}

const s = StyleSheet.create({
  cardContent: {
    gap: 24,
  },
  headerWrap: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 4,
    gap: 12,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
  },
  titleLight: {
    color: '#eb823d',
  },
  subtitle: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    maxWidth: 240,
    lineHeight: 22,
  },
  subtitleLight: {
    color: '#1F2937',
  },
  formZone: {
    gap: 16,
  },
  socialZone: {
    marginTop: 4,
    gap: 20,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  socialLabel: {
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 14,
    fontWeight: '700',
  },
  socialLabelLight: {
    color: '#eb823d',
  },
  switchLink: {
    alignItems: 'center',
    marginTop: -10,
  },
  switchText: {
    color: '#1F2937',
    fontSize: 14,
    fontWeight: '700',
  },
  switchTextLight: {
    color: '#494949',
  },
});
