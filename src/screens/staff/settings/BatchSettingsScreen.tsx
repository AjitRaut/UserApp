import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator';
import { masterdataApi } from '../../../services/api/masterdata';
import type { Batch } from '../../../services/api/masterdata';
import DateTimePicker from '@react-native-community/datetimepicker';
import Ionicons from '@react-native-vector-icons/ionicons';
import { APP_ICONS } from '@/constants/icons';

type NavProp = NativeStackNavigationProp<StaffStackParamList>;

const COLORS = {
  primary: '#6366F1',
  primaryLight: '#EEF2FF',
  text: '#1F2937',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  background: '#F9FAFB',
  card: '#FFFFFF',
  error: '#EF4444',
};

const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

type FormState = {
  name: string;
  description: string;
  startDate: string;
};

const EMPTY_FORM: FormState = {
  name: '',
  description: '',
  startDate: '',
};

export function BatchSettingsScreen() {
  const navigation = useNavigation<NavProp>();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Batch | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [startDateObj, setStartDateObj] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const batchData = await masterdataApi.getAllBatches();
      setBatches(batchData);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={openAdd}
          style={{ marginRight: SPACING.lg }}
        >
          <Text style={{ fontSize: 28, color: COLORS.primary, lineHeight: 32 }}>
            +
          </Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setStartDateObj(null);
    setModalVisible(true);
  };

  const openEdit = (batch: Batch) => {
    setEditing(batch);

    const date = (batch as any).startDate
      ? new Date((batch as any).startDate)
      : null;

    setStartDateObj(date);

    setForm({
      name: batch.name ?? '',
      description: (batch as any).description ?? '',
      startDate: date ? date.toISOString().split('T')[0] : '',
    });

    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditing(null);
    setForm(EMPTY_FORM);
    setStartDateObj(null);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert('Validation', 'Batch name is required');
      return;
    }
    try {
      setSaving(true);
      const payload: any = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        startDate: form.startDate.trim() || undefined,
      };
      if (editing) {
        await masterdataApi.updateBatch(editing.id, payload);
      } else {
        await masterdataApi.createBatch(payload);
      }
      closeModal();
      await loadData();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to save batch');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (batch: Batch) => {
    Alert.alert(
      'Delete Batch',
      `Are you sure you want to delete "${batch.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await masterdataApi.deleteBatch(batch.id);
              await loadData();
            } catch (e: any) {
              Alert.alert('Error', e?.message ?? 'Failed to delete batch');
            }
          },
        },
      ],
    );
  };

  const renderItem = ({ item }: { item: Batch }) => {
    const start = (item as any).startDate
      ? new Date((item as any).startDate).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '';

    return (
      <View style={styles.itemCard}>
        <View style={styles.itemContent}>
          <Text style={styles.itemTitle}>{item.name}</Text>
          {start ? <Text style={styles.itemSubtitle}>{start}</Text> : null}
        </View>
        <View style={styles.itemActions}>
          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.actionBtn}
            onPress={() => openEdit(item)}
          >
            <Ionicons name={APP_ICONS.edit} size={18} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.actionBtn}
            onPress={() => handleDelete(item)}
          >
            <Ionicons name={APP_ICONS.trash} size={18} color={COLORS.error} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.root}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={batches}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>
                No batches yet. Tap + to add one.
              </Text>
            </View>
          }
        />
      )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.card }}>
          <View style={styles.modalHeader}>
            <TouchableOpacity activeOpacity={0.9} onPress={closeModal}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {editing ? 'Edit Batch' : 'Add Batch'}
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
            >
              <Text style={styles.fieldLabel}>Name *</Text>
              <TextInput
                style={styles.input}
                value={form.name}
                onChangeText={v => setForm(f => ({ ...f, name: v }))}
                placeholder="e.g. Batch A 2024"
                placeholderTextColor={COLORS.textSecondary}
              />

              <Text style={styles.fieldLabel}>Description</Text>
              <TextInput
                style={styles.input}
                value={form.description}
                onChangeText={v => setForm(f => ({ ...f, description: v }))}
                placeholder="Enter description"
                placeholderTextColor={COLORS.textSecondary}
              />

              <View>
                <Text style={styles.fieldLabel}>Start Date</Text>
                <TouchableOpacity
                  activeOpacity={0.9}
                  style={[
                    styles.input,
                    { flexDirection: 'row', justifyContent: 'space-between' },
                  ]}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text
                    style={
                      startDateObj
                        ? { color: COLORS.text }
                        : { color: COLORS.textSecondary }
                    }
                  >
                    {startDateObj
                      ? startDateObj.toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'Select date...'}
                  </Text>
                  <Text>📅</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
            {showDatePicker && (
              <DateTimePicker
                value={startDateObj || new Date()}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  if (event.type === 'dismissed') {
                    setShowDatePicker(false);
                    return;
                  }

                  if (selectedDate) {
                    setStartDateObj(selectedDate);

                    setForm(f => ({
                      ...f,
                      startDate: selectedDate.toISOString().split('T')[0],
                    }));
                  }

                  setShowDatePicker(false);
                }}
              />
            )}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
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
  itemSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  itemChip: {
    fontSize: 11,
    color: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: SPACING.xs,
    overflow: 'hidden',
  },
  itemActions: { flexDirection: 'row', gap: SPACING.sm },
  actionBtn: { padding: SPACING.xs },
  actionEdit: { fontSize: 18 },
  actionDelete: { fontSize: 18 },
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
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: { fontSize: 15, color: COLORS.text },
  dropdownPlaceholder: { fontSize: 15, color: COLORS.textSecondary },
  dropdownArrow: { fontSize: 12, color: COLORS.textSecondary },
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
});
