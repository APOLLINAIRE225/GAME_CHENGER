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
import { loginSchema } from '../../components/auth/authSchemas';
import { useAppTheme } from '../../theme/appTheme';

type LoginValues = {
  identifier: string;
  password: string;
};

export default function LoginScreen({ navigation }: any) {
  const setAuth = useAuthStore((s) => s.setAuth);
  const theme = useAppTheme();
  const passwordRef = useRef<TextInput>(null);
  const [showPassword, setShowPassword] = useState(false);
  const iconColor = theme.isDark ? '#6B7280' : '#A0AABF';
  const buttonColors = ['#eb823d', '#ff9f5a'] as const;

  const {
    control,
    handleSubmit,
    formState: { errors, isValid, isSubmitting },
  } = useForm<LoginValues>({
    resolver: yupResolver(loginSchema),
    mode: 'onChange',
    defaultValues: {
      identifier: '',
      password: '',
    },
  });

  async function onSubmit(values: LoginValues) {
    const identifier = values.identifier.trim();

    if (!identifier.includes('@')) {
      Alert.alert(
        'Connexion par numero bientot',
        "Utilise ton email pour le moment. L'API actuelle n'accepte pas encore le login par telephone.",
      );
      return;
    }

    try {
      const { data } = await authApi.login(identifier.toLowerCase(), values.password);
      await setAuth(data.user, data.token);
    } catch (error) {
      Alert.alert('Erreur', getApiErrorMessage(error, 'Connexion impossible.'));
    }
  }

  return (
    <AuthLayout>
      <AuthGlassCard>
        <View style={s.cardContent}>
          <View style={s.headerWrap}>
            <Text style={[s.title, !theme.isDark && s.titleLight]}>CoreDeskAfrica</Text>
            <Text style={[s.subtitle, !theme.isDark && s.subtitleLight]}>
              Chez nous vous gagnez temps que vous ete connecté

            </Text>
          </View>

          <View style={s.formZone}>
            <Controller
              control={control}
              name="identifier"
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
                  error={errors.identifier?.message}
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
                  autoComplete="password"
                  textContentType="password"
                  returnKeyType="done"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.password?.message}
                  ref={passwordRef}
                  onSubmitEditing={handleSubmit(onSubmit)}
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

            <Pressable
              onPress={() => Alert.alert('Bientôt disponible', 'La récupération de mot de passe arrive bientôt.')}
              style={s.forgotBtn}
            >
              <Text style={s.forgotText}>Forgot your password?</Text>
            </Pressable>
          </View>

          <AuthGradientButton
            title="Sign in"
            colors={buttonColors}
            onPress={handleSubmit(onSubmit)}
            disabled={!isValid}
            loading={isSubmitting}
          />

          <Pressable style={s.switchLink} onPress={() => navigation.navigate('Register')}>
            <Text style={[s.switchText, !theme.isDark && s.switchTextLight]}>
              Create new account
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
    gap: 28,
  },
  headerWrap: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 10,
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
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    maxWidth: 220,
    lineHeight: 24,
  },
  subtitleLight: {
    color: '#1F2937',
  },
  formZone: {
    gap: 18,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginTop: -8,
    paddingVertical: 4,
  },
  forgotText: {
    color: '#eb823d',
    fontSize: 13,
    fontWeight: '700',
  },
  socialZone: {
    marginTop: 10,
    gap: 24,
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
