import React, { useEffect, useState, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  Switch,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator'
import { masterdataApi } from '../../../services/api/masterdata'
import type { Fee } from '../../../services/api/masterdata'
import Ionicons from '@react-native-vector-icons/ionicons'
import { APP_ICONS } from '../../../constants/icons'

type NavProp = NativeStackNavigationProp<StaffStackParamList>

const COLORS = {
  primary: '#6366F1',
  primaryLight: '#EEF2FF',
  text: '#1F2937',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  background: '#F9FAFB',
  card: '#FFFFFF',
  error: '#EF4444',
}

const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 }

const FREQUENCY_OPTIONS = ['once', 'monthly', 'quarterly', 'yearly', 'custom']

type FormState = {
  title: string
  amount: string
  frequency: string
  isRecurring: boolean
  noOfDays: string
  description: string
}

const EMPTY_FORM: FormState = {
  title: '',
  amount: '',
  frequency: 'once',
  isRecurring: false,
  noOfDays: '',
  description: '',
}

export function FeeSettingsScreen() {
  const navigation = useNavigation<NavProp>()
  const [fees, setFees] = useState<Fee[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editing, setEditing] = useState<Fee | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [freqDropdownOpen, setFreqDropdownOpen] = useState(false)

  const loadFees = useCallback(async () => {
    try {
      setLoading(true)
      const data = await masterdataApi.getAllFees()
      setFees(data)
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to load fees')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadFees() }, [loadFees])

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={openAdd} style={{ marginRight: SPACING.lg }}>
          <Ionicons name={APP_ICONS.add} size={28} color={COLORS.primary} />
        </TouchableOpacity>
      ),
    })
  }, [navigation])

  const openAdd = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setModalVisible(true)
  }

  const openEdit = (fee: Fee) => {
    setEditing(fee)
    setForm({
      title: fee.title ?? '',
      amount: fee.amount != null ? String(fee.amount) : '',
      frequency: fee.frequency ?? 'once',
      isRecurring: fee.isRecurring ?? false,
      noOfDays: fee.noOfDays != null ? String(fee.noOfDays) : '',
      description: (fee as any).description ?? '',
    })
    setModalVisible(true)
  }

  const closeModal = () => {
    setModalVisible(false)
    setEditing(null)
    setForm(EMPTY_FORM)
    setFreqDropdownOpen(false)
  }

  const handleSave = async () => {
    if (!form.title.trim()) { Alert.alert('Validation', 'Fee title is required'); return }
    if (!form.amount) { Alert.alert('Validation', 'Amount is required'); return }
    try {
      setSaving(true)
      const payload: any = {
        title: form.title.trim(),
        amount: Number(form.amount),
        frequency: form.frequency,
        isRecurring: form.isRecurring,
        noOfDays: form.frequency === 'custom' && form.noOfDays ? Number(form.noOfDays) : undefined,
        description: form.description.trim() || undefined,
      }
      if (editing) {
        await masterdataApi.updateFee(editing.id, payload)
      } else {
        await masterdataApi.createFee(payload)
      }
      closeModal()
      await loadFees()
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to save fee')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (fee: Fee) => {
    Alert.alert('Delete Fee', `Are you sure you want to delete "${fee.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await masterdataApi.deleteFee(fee.id)
            await loadFees()
          } catch (e: any) {
            Alert.alert('Error', e?.message ?? 'Failed to delete fee')
          }
        },
      },
    ])
  }

  const renderItem = ({ item }: { item: Fee }) => (
    <View style={styles.itemCard}>
      <View style={styles.itemContent}>
        <Text style={styles.itemTitle}>{item.title}</Text>
        <Text style={styles.itemSubtitle}>
          ₹{item.amount}{item.frequency ? ` / ${item.frequency}` : ''}
        </Text>
      </View>
      <View style={styles.itemActions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => openEdit(item)}>
          <Ionicons name={APP_ICONS.edit} size={20} color={COLORS.primary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item)}>
          <Ionicons name={APP_ICONS.trash} size={20} color={COLORS.error} />
        </TouchableOpacity>
      </View>
    </View>
  )

  return (
    <SafeAreaView style={styles.root}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={fees}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No fees yet. Tap + to add one.</Text>
            </View>
          }
        />
      )}

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.card }}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={closeModal}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{editing ? 'Edit Fee' : 'Add Fee'}</Text>
            <TouchableOpacity onPress={handleSave} disabled={saving}>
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
            <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Title *</Text>
              <TextInput
                style={styles.input}
                value={form.title}
                onChangeText={(v) => setForm((f) => ({ ...f, title: v }))}
                placeholder="e.g. Tuition Fee"
                placeholderTextColor={COLORS.textSecondary}
              />

              <Text style={styles.fieldLabel}>Amount *</Text>
              <TextInput
                style={styles.input}
                value={form.amount}
                onChangeText={(v) => setForm((f) => ({ ...f, amount: v }))}
                placeholder="e.g. 5000"
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="numeric"
              />

              <Text style={styles.fieldLabel}>Frequency</Text>
              <TouchableOpacity
                style={[styles.input, styles.dropdownTrigger]}
                onPress={() => setFreqDropdownOpen((o) => !o)}
              >
                <Text style={styles.dropdownText}>{form.frequency}</Text>
                <Ionicons
                  name={freqDropdownOpen ? APP_ICONS.chevronUp : APP_ICONS.chevronDown}
                  size={16}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
              {freqDropdownOpen && (
                <View style={styles.dropdownMenu}>
                  {FREQUENCY_OPTIONS.map((opt) => (
                    <TouchableOpacity
                      key={opt}
                      style={[styles.dropdownItem, opt === form.frequency && styles.dropdownItemActive]}
                      onPress={() => { setForm((f) => ({ ...f, frequency: opt })); setFreqDropdownOpen(false) }}
                    >
                      <Text style={[styles.dropdownItemText, opt === form.frequency && styles.dropdownItemTextActive]}>
                        {opt}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {form.frequency === 'custom' && (
                <>
                  <Text style={styles.fieldLabel}>Number of Days</Text>
                  <TextInput
                    style={styles.input}
                    value={form.noOfDays}
                    onChangeText={(v) => setForm((f) => ({ ...f, noOfDays: v }))}
                    placeholder="e.g. 45"
                    placeholderTextColor={COLORS.textSecondary}
                    keyboardType="numeric"
                  />
                </>
              )}

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Is Recurring</Text>
                <Switch
                  value={form.isRecurring}
                  onValueChange={(v) => setForm((f) => ({ ...f, isRecurring: v }))}
                  trackColor={{ false: COLORS.border, true: COLORS.primary }}
                  thumbColor={COLORS.card}
                />
              </View>

              <Text style={styles.fieldLabel}>Description</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={form.description}
                onChangeText={(v) => setForm((f) => ({ ...f, description: v }))}
                placeholder="Optional description..."
                placeholderTextColor={COLORS.textSecondary}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },
  emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center' },
  listContent: { padding: SPACING.lg, flexGrow: 1 },
  itemCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  itemContent: { flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  itemSubtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: SPACING.xs },
  itemActions: { flexDirection: 'row', gap: SPACING.sm },
  actionBtn: { padding: SPACING.xs },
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
  inputMultiline: { minHeight: 80, paddingTop: SPACING.md },
  dropdownTrigger: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dropdownText: { fontSize: 15, color: COLORS.text },
  dropdownMenu: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    marginTop: 4,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dropdownItemActive: { backgroundColor: COLORS.primaryLight },
  dropdownItemText: { fontSize: 15, color: COLORS.text },
  dropdownItemTextActive: { color: COLORS.primary, fontWeight: '600' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  switchLabel: { fontSize: 15, color: COLORS.text, fontWeight: '500' },
})