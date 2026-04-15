import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@react-native-vector-icons/ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppDispatch } from '@/app/redux/hooks';
import { addUser } from '@/app/redux/slices/usersSlice';
import { RootStackParamList } from '@/app/navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'AddUser'>;

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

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
    if (!form.phone.trim()) {
      newErrors.phone = 'Phone is required';
    } else if (!/^\d{10}$/.test(form.phone.trim())) {
      newErrors.phone = 'Enter a valid 10-digit phone number';
    }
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
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Field
            label="Name" icon="person-outline"
            placeholder="John Doe" value={form.name}
            onChangeText={v => update('name', v)} error={errors.name}
          />
          <Field
            label="Email" icon="mail-outline"
            placeholder="john@example.com" value={form.email}
            onChangeText={v => update('email', v)} error={errors.email}
            keyboardType="email-address" autoCapitalize="none"
          />
          <Field
            label="Phone" icon="call-outline"
            placeholder="9876543210" value={form.phone}
            onChangeText={v => update('phone', v.replace(/\D/g, ''))} error={errors.phone}
            keyboardType="phone-pad" maxLength={10}
          />
          <Field
            label="Website" icon="globe-outline"
            placeholder="example.com" value={form.website}
            onChangeText={v => update('website', v)} error={errors.website}
            autoCapitalize="none"
          />

          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
            <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
            <Text style={styles.submitText}>Add User</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

interface FieldProps extends TextInputProps {
  label: string;
  icon: IoniconsName;
  error?: string;
}

function Field({ label, icon, error, ...inputProps }: FieldProps) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, error ? styles.inputError : null]}>
        <Ionicons name={icon} size={18} color={error ? '#EF4444' : '#9CA3AF'} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholderTextColor="#9CA3AF"
          returnKeyType="next"
          {...inputProps}
        />
      </View>
      {error
        ? <View style={styles.errorRow}>
            <Ionicons name="alert-circle-outline" size={13} color="#EF4444" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        : null
      }
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  content: { padding: 20, paddingBottom: 40 },
  fieldWrap: { marginBottom: 18 },
  label: {
    fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 10, borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  inputError: { borderColor: '#EF4444' },
  inputIcon: { paddingLeft: 12 },
  input: {
    flex: 1, paddingHorizontal: 10, paddingVertical: 12,
    fontSize: 15, color: '#111827',
  },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, marginLeft: 2 },
  errorText: { color: '#EF4444', fontSize: 12 },
  submitBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#4F46E5', borderRadius: 12, paddingVertical: 15,
    marginTop: 10, shadowColor: '#4F46E5', shadowOpacity: 0.35,
    shadowOffset: { width: 0, height: 4 }, shadowRadius: 8, elevation: 4,
  },
  submitText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});