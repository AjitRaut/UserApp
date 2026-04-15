import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { Loader } from '@/components/Loader';
import { toast } from '@/components/Toast';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import type { AuthStackParamList } from '@/app/navigators/AuthNavigator';

type LoginNav = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

const schema = yup.object({
  email: yup
    .string()
    .email('Enter a valid email')
    .required('Email is required'),
  password: yup
    .string()
    .min(6, 'Minimum 6 characters')
    .required('Password is required'),
});

type FormData = yup.InferType<typeof schema>;

type LoginMode = 'student' | 'staff';

export function LoginScreen() {
  const navigation = useNavigation<LoginNav>();
  const { login, isLoading } = useAuth();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: yupResolver(schema),
    defaultValues: { email: 'admin@academymitra.com', password: 'Admin@1234' },
  });

  const onSubmit = async (data: FormData) => {
    try {
      await login({ ...data, loginType: 'staff' });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Login failed');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Text style={styles.logoText}>🎓</Text>
          </View>
          <Text style={typography.h1}>Academy</Text>
          <Text style={[typography.bodySmall, styles.subtitle]}>
            Your learning journey starts here
          </Text>
        </View>

        <View style={styles.form}>
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextField
                label="Email Address"
                placeholder="you@example.com"
                keyboardType="email-address"
                onChangeText={onChange}
                onBlur={onBlur}
                value={value}
                error={errors.email?.message}
                autoComplete="email"
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextField
                label="Password"
                placeholder="Enter your password"
                isPassword
                onChangeText={onChange}
                onBlur={onBlur}
                value={value}
                error={errors.password?.message}
                autoComplete="password"
              />
            )}
          />

          <TouchableOpacity
            style={styles.forgotBtn}
            onPress={() => navigation.navigate('ForgotPassword')}
          >
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>

          <Button
            title={isLoading ? 'Signing in...' : 'Sign In'}
            onPress={handleSubmit(onSubmit)}
            loading={isLoading}
            style={styles.loginBtn}
          />
        </View>
      </ScrollView>
      <Loader visible={isLoading} overlay />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, padding: spacing.xl, paddingTop: 60 },
  header: { alignItems: 'center', marginBottom: spacing.xxl },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  logoText: { fontSize: 36 },
  subtitle: { marginTop: spacing.xs, textAlign: 'center' },
  form: { flex: 1 },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginBottom: spacing.xl,
    marginTop: -spacing.xs,
  },
  forgotText: { fontSize: 13, color: colors.primary, fontWeight: '500' },
  loginBtn: { marginBottom: spacing.md },
});
