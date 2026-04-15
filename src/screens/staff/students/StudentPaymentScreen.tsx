import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator';
import { transactionApi } from '../../../services/api/transaction';
import { masterdataApi } from '../../../services/api/masterdata';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import DateTimePicker from '@react-native-community/datetimepicker';

type Nav = NativeStackNavigationProp<StaffStackParamList>;
type RouteT = RouteProp<StaffStackParamList, 'StudentPayment'>;
const C = colors;
const S = spacing;

type DropdownItem = { label: string; value: string };

function formatDate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const SOURCE_OPTIONS: DropdownItem[] = [
  { label: 'Payment', value: 'payment' },
  { label: 'Refund', value: 'refund' },
  { label: 'Adjustment', value: 'adjustment' },
];

const schema = yup.object({
  amount: yup
    .number()
    .typeError('Amount must be a number')
    .positive('Amount must be greater than 0')
    .required('Amount is required'),
  invoiceId: yup.string().required('Please select an invoice'),
  paymentMethodId: yup.string().required('Please select a payment method'),
  accountId: yup.string().required('Please select an account'),
  transactionTypeId: yup.string().required('Please select a transaction type'),
  source: yup.string().required('Please select a source'),
  transactionDate: yup.string().required('Transaction date is required'),
  transactionRef: yup
    .string()
    .min(4, 'Reference must be at least 4 characters')
    .required('Reference number is required'),
  note: yup.string().default(''),
});

type FormData = yup.InferType<typeof schema>;

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return (
    <Text style={styles.label}>
      {label}
      {required && <Text style={{ color: C.error }}> *</Text>}
    </Text>
  );
}

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return <Text style={styles.errorText}>{message}</Text>;
}

// ── Sheet-based picker (for payment method, account, tx type, invoice) ──────
function SheetDropdown({
  label,
  value,
  items,
  onSelect,
  required,
  error,
}: {
  label: string;
  value: string;
  items: DropdownItem[];
  onSelect: (v: string) => void;
  required?: boolean;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = items.find(i => i.value === value);

  return (
    <>
      <FieldLabel label={label} required={required} />
      <TouchableOpacity
        style={[styles.input, styles.row, error ? styles.inputError : undefined]}
        onPress={() => setOpen(o => !o)}
        activeOpacity={0.8}
      >
        <Text style={{ fontSize: 15, color: selected ? C.text : C.textSecondary, flex: 1 }}>
          {selected?.label ?? `Select ${label.toLowerCase()}...`}
        </Text>
        <Text style={styles.arrow}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      <ErrorText message={error} />
      {open && (
        <View style={styles.dropdownMenu}>
          {items.map(item => {
            const active = item.value === value;
            return (
              <TouchableOpacity
                key={item.value}
                style={[styles.dropdownItem, active && styles.dropdownItemActive]}
                activeOpacity={0.8}
                onPress={() => {
                  onSelect(item.value);
                  setOpen(false);
                }}
              >
                <Text style={[styles.dropdownItemText, active && styles.dropdownItemTextActive]}>
                  {item.label}
                </Text>
                {active && <Text style={styles.checkmark}>✓</Text>}
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </>
  );
}

// ── Toggle-style picker (for source) ─────────────────────────────────────────
function TogglePicker({
  label,
  options,
  value,
  onChange,
  required,
  error,
}: {
  label: string;
  options: DropdownItem[];
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  error?: string;
}) {
  return (
    <View>
      <FieldLabel label={label} required={required} />
      <View style={styles.toggleRow}>
        {options.map(opt => (
          <TouchableOpacity
            key={opt.value}
            activeOpacity={0.8}
            style={[styles.toggleBtn, value === opt.value && styles.toggleActive]}
            onPress={() => onChange(opt.value)}
          >
            <Text style={[styles.toggleText, value === opt.value && styles.toggleTextActive]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <ErrorText message={error} />
    </View>
  );
}

export function StudentPaymentScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteT>();
  const { studentId, studentName, invoices: unpaidInvoices, amount: prefillAmount } = route.params;

  const invoiceItems: DropdownItem[] = (unpaidInvoices ?? []).map((i: any) => ({
    label: `${i.invoiceNumber} — ₹${parseFloat(i.grandTotal).toLocaleString('en-IN')}`,
    value: String(i.id),
  }));

  const lastUnpaid = unpaidInvoices?.[unpaidInvoices.length - 1];

  const [paymentMethods, setPaymentMethods] = useState<DropdownItem[]>([]);
  const [accounts, setAccounts] = useState<DropdownItem[]>([]);
  const [txTypes, setTxTypes] = useState<DropdownItem[]>([]);
  const [loadingDropdowns, setLoadingDropdowns] = useState(true);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerDate, setDatePickerDate] = useState(new Date());

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      amount: prefillAmount ?? undefined,
      invoiceId: lastUnpaid ? String(lastUnpaid.id) : '',
      paymentMethodId: '',
      accountId: '',
      transactionTypeId: '',
      source: 'payment',
      transactionDate: formatDate(new Date()),
      transactionRef: '',
      note: '',
    },
  });

  useEffect(() => {
    navigation.setOptions({ title: `Payment — ${studentName}` });
    Promise.all([
      masterdataApi.getAllPaymentMethods(),
      masterdataApi.getAllAccounts(),
      masterdataApi.getAllTransactionTypes(),
    ])
      .then(([pm, acc, tt]) => {
        const toItems = (arr: any[]) =>
          arr.map((r: any) => ({ label: r.name ?? r.type, value: String(r.id) }));
        setPaymentMethods(toItems(pm));
        setAccounts(toItems(acc));
        setTxTypes(toItems(tt));
      })
      .catch(() => {})
      .finally(() => setLoadingDropdowns(false));
  }, [navigation, studentName]);

  const handleDateChange = (_: any, date?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (date) {
      setDatePickerDate(date);
      setValue('transactionDate', formatDate(date), { shouldValidate: true });
    }
  };

  const onSubmit = async (data: FormData) => {
    try {
      await transactionApi.makePayment({
        studentId,
        invoiceId: Number(data.invoiceId),
        amount: Number(data.amount),
        paymentMethodId: data.paymentMethodId,
        accountId: data.accountId,
        transactionTypeId: data.transactionTypeId,
        source: data.source,
        transactionId: data.transactionRef,
        transactionDate: data.transactionDate,
        note: data.note || undefined,
      });
      Alert.alert('Success', 'Payment recorded successfully', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to record payment');
    }
  };

  if (loadingDropdowns) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Amount */}
          <FieldLabel label="Amount (₹)" required />
          <Controller
            control={control}
            name="amount"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={[styles.input, errors.amount ? styles.inputError : undefined]}
                value={value !== undefined ? String(value) : ''}
                onChangeText={v => onChange(v === '' ? undefined : Number(v))}
                onBlur={onBlur}
                placeholder="Enter amount"
                placeholderTextColor={C.textSecondary}
                keyboardType="numeric"
              />
            )}
          />
          <ErrorText message={errors.amount?.message} />

          {/* Invoice */}
          <Controller
            control={control}
            name="invoiceId"
            render={({ field: { value } }) => (
              <SheetDropdown
                label="Invoice"
                value={value ?? ''}
                items={invoiceItems}
                onSelect={v => setValue('invoiceId', v, { shouldValidate: true })}
                required
                error={errors.invoiceId?.message}
              />
            )}
          />

          {/* Payment Method */}
          <Controller
            control={control}
            name="paymentMethodId"
            render={({ field: { value } }) => (
              <SheetDropdown
                label="Payment Method"
                value={value ?? ''}
                items={paymentMethods}
                onSelect={v => setValue('paymentMethodId', v, { shouldValidate: true })}
                required
                error={errors.paymentMethodId?.message}
              />
            )}
          />

          {/* Account */}
          <Controller
            control={control}
            name="accountId"
            render={({ field: { value } }) => (
              <SheetDropdown
                label="Account"
                value={value ?? ''}
                items={accounts}
                onSelect={v => setValue('accountId', v, { shouldValidate: true })}
                required
                error={errors.accountId?.message}
              />
            )}
          />

          {/* Transaction Type */}
          <Controller
            control={control}
            name="transactionTypeId"
            render={({ field: { value } }) => (
              <SheetDropdown
                label="Transaction Type"
                value={value ?? ''}
                items={txTypes}
                onSelect={v => setValue('transactionTypeId', v, { shouldValidate: true })}
                required
                error={errors.transactionTypeId?.message}
              />
            )}
          />

          {/* Source — toggle style like AddStudentModal */}
          <Controller
            control={control}
            name="source"
            render={({ field: { value } }) => (
              <TogglePicker
                label="Source"
                options={SOURCE_OPTIONS}
                value={value ?? 'payment'}
                onChange={v => setValue('source', v, { shouldValidate: true })}
                required
                error={errors.source?.message}
              />
            )}
          />

          {/* Transaction Date */}
          <FieldLabel label="Transaction Date" required />
          <Controller
            control={control}
            name="transactionDate"
            render={({ field: { value } }) => (
              <TouchableOpacity
                style={[
                  styles.input,
                  styles.row,
                  errors.transactionDate ? styles.inputError : undefined,
                ]}
                onPress={() => setShowDatePicker(true)}
                activeOpacity={0.8}
              >
                <Text style={{ fontSize: 15, color: value ? C.text : C.textSecondary }}>
                  {value || 'Select date...'}
                </Text>
                <Text style={{ fontSize: 16 }}>📅</Text>
              </TouchableOpacity>
            )}
          />
          <ErrorText message={errors.transactionDate?.message} />

          {/* Reference */}
          <FieldLabel label="Reference / UTR No." required />
          <Controller
            control={control}
            name="transactionRef"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={[styles.input, errors.transactionRef ? styles.inputError : undefined]}
                value={value ?? ''}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder="e.g. UTR123456"
                placeholderTextColor={C.textSecondary}
              />
            )}
          />
          <ErrorText message={errors.transactionRef?.message} />

          {/* Note */}
          <FieldLabel label="Note" />
          <Controller
            control={control}
            name="note"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                value={value ?? ''}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder="Optional note..."
                placeholderTextColor={C.textSecondary}
                multiline
              />
            )}
          />

          <TouchableOpacity
            style={styles.submitBtn}
            onPress={handleSubmit(onSubmit)}
            disabled={isSubmitting}
            activeOpacity={0.8}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={C.white} />
            ) : (
              <Text style={styles.submitText}>Record Payment</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {showDatePicker && (
        <DateTimePicker
          value={datePickerDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDateChange}
          maximumDate={new Date()}
        />
      )}
      {showDatePicker && Platform.OS === 'ios' && (
        <View style={styles.iosDoneRow}>
          <TouchableOpacity onPress={() => setShowDatePicker(false)} style={styles.iosDoneBtn}>
            <Text style={styles.iosDoneText}>Done</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  scroll: { padding: S.lg, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  label: {
    fontSize: 13,
    fontWeight: '500',
    color: C.text,
    marginBottom: S.xs,
    marginTop: S.md,
  },
  input: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: S.md,
    paddingVertical: S.sm + 2,
    fontSize: 15,
    color: C.text,
    backgroundColor: C.white,
  },
  inputError: { borderColor: C.error },
  errorText: { fontSize: 12, color: C.error, marginTop: 3, marginLeft: 2 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { fontSize: 12, color: C.textSecondary, marginLeft: S.sm },
  dropdownMenu: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    backgroundColor: C.white,
    marginTop: 4,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: S.md,
    paddingVertical: S.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  dropdownItemActive: { backgroundColor: '#EEF2FF' },
  dropdownItemText: { fontSize: 15, color: C.text, flex: 1 },
  dropdownItemTextActive: { color: C.primary, fontWeight: '600' },
  checkmark: { fontSize: 14, color: C.primary },
  toggleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm, marginTop: S.xs },
  toggleBtn: {
    paddingHorizontal: S.md,
    paddingVertical: S.xs + 2,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
  },
  toggleActive: { backgroundColor: C.primary, borderColor: C.primary },
  toggleText: { fontSize: 13, color: C.textSecondary, fontWeight: '500' },
  toggleTextActive: { color: C.white },
  submitBtn: {
    backgroundColor: C.primary,
    borderRadius: 12,
    paddingVertical: S.md + 2,
    alignItems: 'center',
    marginTop: S.xl,
  },
  submitText: { color: C.white, fontSize: 15, fontWeight: '700' },
  iosDoneRow: {
    borderTopWidth: 1,
    borderTopColor: C.border,
    backgroundColor: C.white,
    alignItems: 'flex-end',
    paddingHorizontal: S.lg,
    paddingVertical: S.sm,
  },
  iosDoneBtn: { paddingVertical: S.xs },
  iosDoneText: { fontSize: 16, color: C.primary, fontWeight: '600' },
});