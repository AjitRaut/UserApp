import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, SafeAreaView, KeyboardAvoidingView, Platform,
  TextInputProps,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppDispatch } from '@/app/redux/hooks';
import { addUser } from '@/app/redux/slices/usersSlice';
import { RootStackParamList } from '@/app/navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'AddUser'>;

interface FormState {
  name: string;
  email: string;
  phone: string;
  website: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AddUserScreen({ navigation }: Props) {
  const dispatch = useAppDispatch();
  const [form, setForm] = useState<FormState>({ name: '', email: '', phone: '', website: '' });
  const [errors, setErrors] = useState<FormErrors>({});

  const update = (field: keyof FormState, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    if (!form.name.trim()) newErrors.name = 'Name is required';
    if (!form.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!EMAIL_REGEX.test(form.email.trim())) {
      newErrors.email = 'Enter a valid email address';
    }
    if (!form.phone.trim()) newErrors.phone = 'Phone is required';
    if (!form.website.trim()) newErrors.website = 'Website is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    dispatch(addUser({
      id: Date.now(),
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      website: form.website.trim(),
    }));
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Field label="Name" placeholder="John Doe" value={form.name}
            onChangeText={v => update('name', v)} error={errors.name} />
          <Field label="Email" placeholder="john@example.com" value={form.email}
            onChangeText={v => update('email', v)} error={errors.email}
            keyboardType="email-address" autoCapitalize="none" />
          <Field label="Phone" placeholder="+1-800-123-4567" value={form.phone}
            onChangeText={v => update('phone', v)} error={errors.phone} keyboardType="phone-pad" />
          <Field label="Website" placeholder="example.com" value={form.website}
            onChangeText={v => update('website', v)} error={errors.website} autoCapitalize="none" />

          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
            <Text style={styles.submitText}>Add User</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

interface FieldProps extends TextInputProps {
  label: string;
  error?: string;
}

function Field({ label, error, ...inputProps }: FieldProps) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, error ? styles.inputError : null]}
        placeholderTextColor="#9CA3AF"
        returnKeyType="next"
        {...inputProps}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  content: { padding: 20, paddingBottom: 40 },
  fieldWrap: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6,
    textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { backgroundColor: '#fff', borderRadius: 10, borderWidth: 1.5,
    borderColor: '#E5E7EB', paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: '#111827' },
  inputError: { borderColor: '#EF4444' },
  errorText: { color: '#EF4444', fontSize: 12, marginTop: 4, marginLeft: 2 },
  submitBtn: { backgroundColor: '#4F46E5', borderRadius: 12, paddingVertical: 15,
    alignItems: 'center', marginTop: 10, shadowColor: '#4F46E5', shadowOpacity: 0.35,
    shadowOffset: { width: 0, height: 4 }, shadowRadius: 8, elevation: 4 },
  submitText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});