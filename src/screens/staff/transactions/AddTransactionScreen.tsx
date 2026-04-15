import React, { useEffect, useState } from 'react';
import {
  Alert,
  Dimensions,
  FlatList,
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
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useForm, Controller } from 'react-hook-form';
import { masterdataApi, transactionApi } from '../../../services/api';
import type { Account, TransactionType } from '../../../services/api';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator';
import DateTimePicker from '@react-native-community/datetimepicker'

type Nav = NativeStackNavigationProp<StaffStackParamList>;

type RouteParams = {
  AddTransaction: { type: 'expense' | 'income' | 'transfer' };
};

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface FormValues {
  amount: string;
  accountId: string;
  date: string;
  note: string;
  transactionTypeId: string;
  description: string;
  toAccountId: string;
}

interface DropdownOption {
  label: string;
  value: string;
}

interface DropdownProps {
  label: string;
  value: string;
  options: DropdownOption[];
  onSelect: (val: string) => void;
  placeholder?: string;
  error?: string;
}

function Dropdown({
  label,
  value,
  options,
  onSelect,
  placeholder = 'Select…',
  error,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find(o => o.value === value);

  return (
    <View style={ddStyles.wrapper}>
      <Text style={ddStyles.label}>{label}</Text>
      <TouchableOpacity
        style={[ddStyles.trigger, error ? ddStyles.triggerError : null]}
        onPress={() => setOpen(true)}
      >
        <Text style={selected ? ddStyles.triggerText : ddStyles.placeholder}>
          {selected ? selected.label : placeholder}
        </Text>
        <Text style={ddStyles.arrow}>▾</Text>
      </TouchableOpacity>
      {error ? <Text style={ddStyles.errorText}>{error}</Text> : null}

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <TouchableOpacity
          style={ddStyles.overlay}
          activeOpacity={1}
          onPress={() => setOpen(false)}
        >
          <View style={ddStyles.sheet}>
            <View style={ddStyles.handle} />
            <Text style={ddStyles.sheetTitle}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={item => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    ddStyles.option,
                    item.value === value && ddStyles.optionSelected,
                  ]}
                  onPress={() => {
                    onSelect(item.value);
                    setOpen(false);
                  }}
                >
                  <Text
                    style={[
                      ddStyles.optionText,
                      item.value === value && ddStyles.optionTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>
                  {item.value === value && (
                    <Text style={ddStyles.check}>✓</Text>
                  )}
                </TouchableOpacity>
              )}
              style={{ maxHeight: SCREEN_HEIGHT * 0.4 }}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const ddStyles = StyleSheet.create({
  wrapper: { marginBottom: spacing.lg },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
  },
  triggerError: { borderColor: colors.error },
  triggerText: { fontSize: 15, color: colors.text, flex: 1 },
  placeholder: { fontSize: 15, color: colors.textSecondary, flex: 1 },
  arrow: { fontSize: 12, color: colors.textSecondary },
  errorText: { fontSize: 11, color: colors.error, marginTop: 4 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.xl,
    paddingBottom: 36,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  optionSelected: { backgroundColor: '#EEF2FF' },
  optionText: { flex: 1, fontSize: 15, color: colors.text },
  optionTextSelected: { color: colors.primary, fontWeight: '600' },
  check: { fontSize: 14, color: colors.primary, fontWeight: '700' },
});

interface FieldProps {
  label: string;
  error?: string;
  children: React.ReactNode;
}

function Field({ label, error, children }: FieldProps) {
  return (
    <View style={fieldStyles.wrapper}>
      <Text style={fieldStyles.label}>{label}</Text>
      {children}
      {error ? <Text style={fieldStyles.error}>{error}</Text> : null}
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  wrapper: { marginBottom: spacing.lg },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  error: { fontSize: 11, color: colors.error, marginTop: 4 },
});

export function AddTransactionScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RouteParams, 'AddTransaction'>>();
  const txType = route.params?.type ?? 'expense';

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactionTypes, setTransactionTypes] = useState<TransactionType[]>(
    [],
  );
  const [submitting, setSubmitting] = useState(false);
  const [pickerDate, setPickerDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const titles: Record<string, string> = {
    expense: 'Add Expense',
    income: 'Add Income',
    transfer: 'Add Transfer',
  };

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      amount: '',
      accountId: '',
      date: new Date().toISOString().split('T')[0],
      note: '',
      transactionTypeId: '',
      description: '',
      toAccountId: '',
    },
  });

  useEffect(() => {
    loadDropdowns();
  }, []);

  const loadDropdowns = async () => {
    try {
      const [accs, types] = await Promise.all([
        masterdataApi.getAllAccounts(),
        masterdataApi.getAllTransactionTypes(),
      ]);
      setAccounts(accs ?? []);
      setTransactionTypes(types ?? []);
    } catch {
      Alert.alert('Error', 'Failed to load accounts/types');
    }
  };

  const accountOptions: DropdownOption[] = accounts.map(a => ({
    label: `${a.name} (${a.type})`,
    value: String(a.id),
  }));

  const typeOptions: DropdownOption[] = transactionTypes.map(t => ({
    label: t.type,
    value: String(t.id),
  }));

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      if (txType === 'expense') {
        await transactionApi.createExpense({
          amount: parseFloat(values.amount),
          accountId: parseInt(values.accountId, 10),
          transactionDate: values.date,
          note: values.note,
          typeId: values.transactionTypeId
            ? parseInt(values.transactionTypeId, 10)
            : undefined,
          description: values.description,
        });
      } else if (txType === 'income') {
        await transactionApi.createIncome({
          amount: parseFloat(values.amount),
          accountId: parseInt(values.accountId, 10),
          transactionDate: values.date,
          note: values.note,
          typeId: values.transactionTypeId
            ? parseInt(values.transactionTypeId, 10)
            : undefined,
          description: values.description,
        });
      } else {
        await transactionApi.createTransfer({
          amount: parseFloat(values.amount),
          fromAccountId: parseInt(values.accountId, 10),
          toAccountId: parseInt(values.toAccountId, 10),
          note: values.note,
        });
      }

      Alert.alert('Success', `${titles[txType]} recorded successfully`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err?.message ?? 'Failed to save transaction');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = (hasError: boolean) => [
    styles.input,
    hasError ? styles.inputError : null,
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
          >
            <Text style={styles.backText}>‹ Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{titles[txType]}</Text>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.form}
          keyboardShouldPersistTaps="handled"
        >
          <Controller
            control={control}
            name="amount"
            rules={{
              required: 'Amount is required',
              pattern: {
                value: /^\d+(\.\d+)?$/,
                message: 'Enter a valid number',
              },
            }}
            render={({ field: { onChange, value } }) => (
              <Field label="Amount (₹)" error={errors.amount?.message}>
                <TextInput
                  style={inputStyle(!!errors.amount)}
                  placeholder="0.00"
                  keyboardType="decimal-pad"
                  value={value}
                  onChangeText={onChange}
                />
              </Field>
            )}
          />

          <Controller
            control={control}
            name="accountId"
            rules={{ required: 'Account is required' }}
            render={({ field: { onChange, value } }) => (
              <Dropdown
                label={txType === 'transfer' ? 'From Account' : 'Account'}
                value={value}
                options={accountOptions}
                onSelect={onChange}
                placeholder="Select account"
                error={errors.accountId?.message}
              />
            )}
          />

          {txType === 'transfer' && (
            <Controller
              control={control}
              name="toAccountId"
              rules={{ required: 'Destination account is required' }}
              render={({ field: { onChange, value } }) => (
                <Dropdown
                  label="To Account"
                  value={value}
                  options={accountOptions}
                  onSelect={onChange}
                  placeholder="Select destination account"
                  error={errors.toAccountId?.message}
                />
              )}
            />
          )}

          {(txType === 'expense' || txType === 'income') && (
            <>
              <Controller
                control={control}
                name="transactionTypeId"
                render={({ field: { onChange, value } }) => (
                  <Dropdown
                    label="Transaction Type"
                    value={value}
                    options={typeOptions}
                    onSelect={onChange}
                    placeholder="Select type"
                    error={errors.transactionTypeId?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="description"
                render={({ field: { onChange, value } }) => (
                  <Field label="Description">
                    <TextInput
                      style={inputStyle(false)}
                      placeholder="Description"
                      value={value}
                      onChangeText={onChange}
                      multiline
                      numberOfLines={2}
                    />
                  </Field>
                )}
              />
            </>
          )}

          <Controller
            control={control}
            name="date"
            rules={{ required: 'Date is required' }}
            render={({ field: { onChange, value } }) => (
              <Field label="Date" error={errors.date?.message}>
                <TouchableOpacity
                  style={[
                    styles.input,
                    {
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    },
                  ]}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text
                    style={{
                      fontSize: 15,
                      color: value ? colors.text : colors.textSecondary,
                    }}
                  >
                    {value || 'Select date...'}
                  </Text>
                  <Text>📅</Text>
                </TouchableOpacity>
                {showDatePicker && (
                  <DateTimePicker
                    value={pickerDate}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(_, date) => {
                      if (Platform.OS === 'android') setShowDatePicker(false);
                      if (date) {
                        setPickerDate(date);
                        onChange(date.toISOString().split('T')[0]);
                      }
                    }}
                  />
                )}
                {showDatePicker && Platform.OS === 'ios' && (
                  <View style={{ alignItems: 'flex-end', marginTop: 4 }}>
                    <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                      <Text
                        style={{
                          color: colors.primary,
                          fontWeight: '600',
                          fontSize: 15,
                        }}
                      >
                        Done
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </Field>
            )}
          />

          <Controller
            control={control}
            name="note"
            render={({ field: { onChange, value } }) => (
              <Field label="Note (optional)">
                <TextInput
                  style={[inputStyle(false), styles.textArea]}
                  placeholder="Add a note…"
                  value={value}
                  onChangeText={onChange}
                  multiline
                  numberOfLines={3}
                />
              </Field>
            )}
          />

          <TouchableOpacity
            style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
            onPress={handleSubmit(onSubmit)}
            disabled={submitting}
          >
            <Text style={styles.submitText}>
              {submitting ? 'Saving…' : titles[txType]}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 16, color: colors.primary, fontWeight: '500' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.text },

  form: {
    padding: spacing.xl,
    paddingBottom: 48,
  },

  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.white,
  },
  inputError: { borderColor: colors.error },
  textArea: { minHeight: 72, textAlignVertical: 'top' },

  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitText: { fontSize: 16, fontWeight: '700', color: colors.white },
});
