import React, { useEffect, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import { employeeApi } from '@/services/api';
import type { Employee } from '@/services/api'; // ← NEW import

const COLORS = {
  primary: '#6366F1',
  primaryLight: '#EEF2FF',
  text: '#1F2937',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  background: '#F9FAFB',
  card: '#FFFFFF',
  error: '#EF4444',
  success: '#10B981',
};

const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

interface Props {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
  employee?: Employee; // ← NEW
}

interface FormState {
  firstName: string;
  middleName: string;
  lastName: string;
  phone: string;
  alternatePhone: string;
  email: string;
  password: string;
  typeId: number | null;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
}

const EMPTY_FORM: FormState = {
  firstName: '',
  middleName: '',
  lastName: '',
  phone: '',
  alternatePhone: '',
  email: '',
  password: '',
  typeId: null,
  address: '',
  city: '',
  state: '',
  country: 'India',
  postalCode: '',
};

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secure,
  error,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: any;
  secure?: boolean;
  error?: string;
  multiline?: boolean;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPasswordField = secure === true;

  return (
    <View>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.passwordContainer}>
        <TextInput
          style={[
            styles.input,
            multiline && styles.inputMultiline,
            error ? styles.inputError : undefined,
            isPasswordField && styles.passwordInput,
          ]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textSecondary}
          keyboardType={keyboardType ?? 'default'}
          secureTextEntry={isPasswordField && !showPassword}
          autoCapitalize="none"
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : undefined}
        />
        {isPasswordField && (
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.eyeIcon}
            onPress={() => setShowPassword(!showPassword)}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>
        )}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

function Dropdown({
  label,
  items,
  selectedId,
  onSelect,
}: {
  label: string;
  items: any[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const selectedType = items.find(t => t.id === selectedId);

  return (
    <View>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TouchableOpacity
        activeOpacity={0.9}
        style={[styles.input, styles.dropdownTrigger]}
        onPress={() => setOpen(o => !o)}
      >
        <Text
          style={
            selectedType ? styles.dropdownText : styles.dropdownPlaceholder
          }
          numberOfLines={1}
        >
          {selectedType
            ? selectedType.type
            : `Select ${label.toLowerCase()}...`}
        </Text>
        <Text style={styles.dropdownArrow}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      {open && (
        <View style={styles.dropdownMenu}>
          {items.map(item => (
            <TouchableOpacity
              activeOpacity={0.9}
              key={item.id}
              style={[
                styles.dropdownItem,
                selectedId === item.id && styles.dropdownItemActive,
              ]}
              onPress={() => {
                onSelect(item.id);
                setOpen(false);
              }}
            >
              <Text
                style={[
                  styles.dropdownItemText,
                  selectedId === item.id && styles.dropdownItemTextActive,
                ]}
              >
                {item.type}
              </Text>
              {selectedId === item.id && (
                <Text style={styles.checkmark}>✓</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

export function AddEmployeeModal({
  visible,
  onClose,
  onSaved,
  employee,
}: Props) {
  const isEditMode = !!employee; // ← NEW

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [types, setTypes] = useState<any[]>([]);

  const setStr = (key: keyof FormState) => (val: string) =>
    setForm(prev => ({ ...prev, [key]: val }));

  const set = (key: keyof FormState) => (val: any) =>
    setForm(prev => ({ ...prev, [key]: val }));

  const loadTypes = useCallback(async () => {
    const res = await employeeApi.getEmployeeTypes().catch(() => []);
    setTypes(res);
  }, []);

  useEffect(() => {
    if (visible) {
      setErrors({});
      loadTypes();
      if (employee) {
        setForm({
          firstName: employee.firstName ?? '',
          middleName: employee.middleName ?? '',
          lastName: employee.lastName ?? '',
          phone: employee.phone ?? '',
          alternatePhone: employee.alternatePhone ?? '',
          email: employee.email ?? '',
          password: '', 
          typeId: employee.type?.id ?? null,
          address: employee.address ?? '',
          city: employee.city ?? '',
          state: employee.state ?? '',
          country: employee.country ?? 'India',
          postalCode: employee.postalCode ?? '',
        });
      } else {
        setForm(EMPTY_FORM);
      }
    }
  }, [visible, employee, loadTypes]);

  const handleSave = async () => {
    const e: Record<string, string> = {};

    if (!form.firstName.trim()) e.firstName = 'First name is required';
    if (!form.lastName.trim()) e.lastName = 'Last name is required';

    if (!form.phone.trim()) {
      e.phone = 'Phone is required';
    } else if (!/^\d{10}$/.test(form.phone.trim())) {
      e.phone = 'Phone must be exactly 10 digits';
    }

    if (!form.email.trim()) {
      e.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      e.email = 'Enter a valid email address';
    }

    // ← NEW: skip password validation in edit mode
    if (!isEditMode && !form.password.trim()) {
      e.password = 'Password is required';
    }

    if (Object.keys(e).length) {
      setErrors(e);
      return;
    }

    setSaving(true);

    try {
      // ← NEW: branch between create and update
      if (isEditMode) {
        await employeeApi.updateEmployee(employee!.id, {
          firstName: form.firstName.trim(),
          middleName: form.middleName.trim() || undefined,
          lastName: form.lastName.trim(),
          phone: form.phone.trim(),
          alternatePhone: form.alternatePhone.trim() || undefined,
          email: form.email.trim(),
          type: form.typeId,
          address: form.address.trim() || undefined,
          city: form.city.trim() || undefined,
          state: form.state.trim() || undefined,
          country: form.country.trim() || undefined,
          postalCode: form.postalCode.trim() || undefined,
        });
      } else {
        await employeeApi.createEmployee({
          firstName: form.firstName.trim(),
          middleName: form.middleName.trim() || undefined,
          lastName: form.lastName.trim(),
          phone: form.phone.trim(),
          alternatePhone: form.alternatePhone.trim() || undefined,
          email: form.email.trim(),
          password: form.password,
          type: form.typeId,
          address: form.address.trim() || undefined,
          city: form.city.trim() || undefined,
          state: form.state.trim() || undefined,
          country: form.country.trim() || undefined,
          postalCode: form.postalCode.trim() || undefined,
        });
      }

      onSaved();
    } catch (err: any) {
      Alert.alert(
        'Error',
        err?.message ?? `Failed to ${isEditMode ? 'update' : 'create'} staff`,
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.card }}>
        <View style={styles.modalHeader}>
          <TouchableOpacity activeOpacity={0.9} onPress={onClose}>
            <Text style={styles.modalCancel}>Cancel</Text>
          </TouchableOpacity>
          {/* ← NEW: title changes per mode */}
          <Text style={styles.modalTitle}>
            {isEditMode ? 'Edit Staff' : 'Add Staff'}
          </Text>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Text style={styles.modalSave}>Save</Text>
            )}
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={styles.modalBody}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <SectionHeader title="Personal Info" />

            <Field
              label="First Name *"
              value={form.firstName}
              onChangeText={setStr('firstName')}
              placeholder="First name"
              error={errors.firstName}
            />
            <Field
              label="Middle Name"
              value={form.middleName}
              onChangeText={setStr('middleName')}
              placeholder="Middle name"
            />
            <Field
              label="Last Name *"
              value={form.lastName}
              onChangeText={setStr('lastName')}
              placeholder="Last name"
              error={errors.lastName}
            />

            <SectionHeader title="Contact" />

            <Field
              label="Phone *"
              value={form.phone}
              onChangeText={val =>
                setStr('phone')(val.replace(/[^0-9]/g, '').slice(0, 10))
              }
              placeholder="9876543210"
              keyboardType="phone-pad"
              error={errors.phone}
            />
            <Field
              label="Alternate Phone"
              value={form.alternatePhone}
              onChangeText={val =>
                setStr('alternatePhone')(
                  val.replace(/[^0-9]/g, '').slice(0, 10),
                )
              }
              placeholder="9876543200"
              keyboardType="phone-pad"
            />
            <Field
              label="Email *"
              value={form.email}
              onChangeText={setStr('email')}
              placeholder="staff@email.com"
              keyboardType="email-address"
              error={errors.email}
            />
            {/* ← NEW: password hidden in edit mode */}
            {!isEditMode && (
              <Field
                label="Password *"
                value={form.password}
                onChangeText={setStr('password')}
                secure
                error={errors.password}
              />
            )}

            <SectionHeader title="Employment" />

            <Dropdown
              label="Employee Type"
              items={types}
              selectedId={form.typeId}
              onSelect={set('typeId')}
            />

            <SectionHeader title="Address" />

            <Field
              label="Address"
              value={form.address}
              onChangeText={setStr('address')}
              placeholder="Street address"
              multiline
            />
            <Field
              label="City"
              value={form.city}
              onChangeText={setStr('city')}
              placeholder="City"
            />
            <Field
              label="State"
              value={form.state}
              onChangeText={setStr('state')}
              placeholder="State"
            />
            <Field
              label="Country"
              value={form.country}
              onChangeText={setStr('country')}
              placeholder="Country"
            />
            <Field
              label="Postal Code"
              value={form.postalCode}
              onChangeText={setStr('postalCode')}
              placeholder="411001"
              keyboardType="numeric"
            />

            <View style={{ height: 40 }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalCancel: { fontSize: 15, color: COLORS.textSecondary },
  modalTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  modalSave: { fontSize: 15, color: COLORS.primary, fontWeight: '600' },
  modalBody: { padding: SPACING.lg },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: SPACING.xl,
    marginBottom: SPACING.sm,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: SPACING.xs,
    marginTop: SPACING.md,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: COLORS.card,
  },
  inputMultiline: { minHeight: 72, paddingTop: SPACING.md },
  inputError: { borderColor: COLORS.error },
  errorText: { fontSize: 12, color: COLORS.error, marginTop: 3 },
  passwordContainer: { position: 'relative' },
  passwordInput: { paddingRight: 50 },
  eyeIcon: {
    position: 'absolute',
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: { fontSize: 15, color: COLORS.text, flex: 1 },
  dropdownPlaceholder: { fontSize: 15, color: COLORS.textSecondary, flex: 1 },
  dropdownArrow: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
  },
  dropdownMenu: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    marginTop: 4,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dropdownItemActive: { backgroundColor: COLORS.primaryLight },
  dropdownItemText: { fontSize: 15, color: COLORS.text, flex: 1 },
  dropdownItemTextActive: { color: COLORS.primary, fontWeight: '600' },
  checkmark: { fontSize: 14, color: COLORS.primary },
});
