import React, { useState, useEffect, useCallback, useRef } from 'react';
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
import Ionicons from '@react-native-vector-icons/ionicons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator';
import { assessmentApi } from '../../../services/api/assessment';
import { masterdataApi } from '../../../services/api/masterdata';
import { SearchBar } from '../../../components/SearchBar';
import { EmptyState } from '../../../components/EmptyState';
import { APP_ICONS } from '../../../constants/icons';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import DateTimePicker from '@react-native-community/datetimepicker';

type Nav = NativeStackNavigationProp<StaffStackParamList>;
const C = colors;
const S = spacing;
const PAGE_SIZE = 20;

type FormState = {
  name: string;
  typeId: string;
  maxMarks: string;
  startDate: Date | null;
  endDate: Date | null;
  batchIds: string[];
};

const EMPTY: FormState = {
  name: '',
  typeId: '',
  maxMarks: '',
  startDate: null,
  endDate: null,
  batchIds: [],
};

// ─── Reusable multi-select dropdown (same style as AddStudentModal) ───────────
function MultiDropdown({
  label,
  items,
  selectedIds,
  onToggle,
  placeholder,
}: {
  label: string;
  items: { id: string; name: string }[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);

  const summary = selectedIds.length
    ? items
        .filter(i => selectedIds.includes(i.id))
        .map(i => i.name)
        .join(', ')
    : null;

  return (
    <View>
      <Text style={ss.label}>{label}</Text>
      <TouchableOpacity
        activeOpacity={0.9}
        style={[ss.input, ss.dropdownTrigger]}
        onPress={() => setOpen(o => !o)}
      >
        <Text
          style={summary ? ss.dropdownText : ss.dropdownPlaceholder}
          numberOfLines={1}
        >
          {summary ?? (placeholder ?? `Select ${label.toLowerCase()}...`)}
        </Text>
        <Text style={ss.dropdownArrow}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      {open && (
        <View style={ss.dropdownMenu}>
          {items.length === 0 ? (
            <View style={{ padding: S.md }}>
              <Text style={ss.dropdownPlaceholder}>No options available</Text>
            </View>
          ) : (
            items.map(item => {
              const selected = selectedIds.includes(item.id);
              return (
                <TouchableOpacity
                  activeOpacity={0.9}
                  key={item.id}
                  style={[ss.dropdownItem, selected && ss.dropdownItemActive]}
                  onPress={() => onToggle(item.id)}
                >
                  <Text
                    style={[
                      ss.dropdownItemText,
                      selected && ss.dropdownItemTextActive,
                    ]}
                  >
                    {item.name}
                  </Text>
                  {selected && <Text style={ss.checkmark}>✓</Text>}
                </TouchableOpacity>
              );
            })
          )}
        </View>
      )}
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export function AssessmentTestsScreen() {
  const navigation = useNavigation<Nav>();
  const [items, setItems] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [types, setTypes] = useState<{ label: string; value: string }[]>([]);
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [activeDateField, setActiveDateField] = useState<
    'startDate' | 'endDate' | null
  >(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentSearch = useRef('');
  const didInitialLoad = useRef(false);

  const load = useCallback(async (p: number, q: string, append: boolean) => {
    try {
      if (p === 1) setLoading(true);
      else setLoadingMore(true);
      const data: any = await assessmentApi.filterAssessmentTests(
        p,
        PAGE_SIZE,
        q || undefined,
      );
      const results = data?.results ?? [];
      setItems(prev => (append ? [...prev, ...results] : results));
      setTotalPages(data?.pages ?? 1);
      setPage(p);
    } catch {
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    if (didInitialLoad.current) return;
    didInitialLoad.current = true;
    load(1, '', false);

    assessmentApi
      .getAllAssessmentTypes()
      .then(t =>
        setTypes(
          (t as any[]).map((r: any) => ({
            label: r.name,
            value: String(r.id),
          })),
        ),
      )
      .catch(() => {});

    masterdataApi
      .getAllBatches()
      .then((data: any) =>
        setBatches(
          (data ?? []).map((r: any) => ({
            id: String(r.id),
            name: r.name,
          })),
        ),
      )
      .catch(() => {});
  }, [load]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => openAdd()}
          style={{ marginRight: S.lg }}
        >
          <Ionicons name={APP_ICONS.addCircle} size={28} color={C.primary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  useEffect(() => {
    if (search === currentSearch.current) return;
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      currentSearch.current = search;
      load(1, search, false);
    }, 400);
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, [search, load]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY);
    setModal(true);
  };

  const dateValue = activeDateField
    ? (form[activeDateField] as Date | null) ?? new Date()
    : new Date();

  const handleDateChange = (_: any, date?: Date) => {
    if (Platform.OS === 'android') setActiveDateField(null);
    if (!date || !activeDateField) return;
    setForm(f => ({ ...f, [activeDateField]: date }));
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({
      name: item.name ?? '',
      typeId: String(item.typeId ?? ''),
      maxMarks: String(item.maxMarks ?? ''),
      startDate: item.startDate ? new Date(item.startDate) : null,
      endDate: item.endDate ? new Date(item.endDate) : null,
      batchIds: (item.batchId ?? []).map(String),
    });
    setModal(true);
  };

  const toggleBatch = (id: string) => {
    setForm(f => ({
      ...f,
      batchIds: f.batchIds.includes(id)
        ? f.batchIds.filter(b => b !== id)
        : [...f.batchIds, id],
    }));
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert('Validation', 'Name is required');
      return;
    }
    if (!form.typeId) {
      Alert.alert('Validation', 'Assessment type is required');
      return;
    }
    if (!form.maxMarks) {
      Alert.alert('Validation', 'Max marks is required');
      return;
    }
    if (!form.startDate) {
      Alert.alert('Validation', 'Start date is required');
      return;
    }
    if (!form.endDate) {
      Alert.alert('Validation', 'End date is required');
      return;
    }
    try {
      setSaving(true);
      const payload = {
        name: form.name.trim(),
        typeId: Number(form.typeId),
        maxMarks: Number(form.maxMarks),
        startDate: form.startDate?.toISOString().split('T')[0],
        endDate: form.endDate?.toISOString().split('T')[0],
        batchId: form.batchIds.map(Number),
      };
      if (editing)
        await assessmentApi.updateAssessmentTest(editing.id, payload);
      else await assessmentApi.createAssessmentTest(payload);
      setModal(false);
      load(1, currentSearch.current, false);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: any) => {
    Alert.alert('Delete Test', `Delete "${item.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await assessmentApi.deleteAssessmentTest(item.id);
          load(1, currentSearch.current, false);
        },
      },
    ]);
  };

  const typeName = (id: any) =>
    types.find(t => t.value === String(id))?.label ?? '—';

  const getBatchLabel = (batchId: any[]) => {
    if (!batchId?.length) return null;
    return batchId
      .map(id => batches.find(b => b.id === String(id))?.name)
      .filter(Boolean)
      .join(', ');
  };

  if (loading) {
    return (
      <SafeAreaView style={ss.safe}>
        <View style={ss.center}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={ss.safe}>
      <View style={{ paddingHorizontal: S.lg, paddingVertical: S.sm }}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search tests..."
        />
      </View>

      <FlatList
        data={items}
        keyExtractor={i => String(i.id)}
        contentContainerStyle={{ paddingHorizontal: S.lg, paddingBottom: 40 }}
        onEndReached={() => {
          if (!loadingMore && page < totalPages)
            load(page + 1, currentSearch.current, true);
        }}
        onEndReachedThreshold={0.3}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator
              size="small"
              color={C.primary}
              style={{ marginVertical: S.lg }}
            />
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            icon="📝"
            title="No tests yet"
            subtitle="Tap + to add one"
          />
        }
        renderItem={({ item }) => {
          const bl = getBatchLabel(item.batchId);
          return (
            <View style={ss.card}>
              <View style={{ flex: 1 }}>
                <Text style={ss.title}>{item.name}</Text>
                <Text style={ss.sub}>
                  {typeName(item.typeId)} · Max: {item.maxMarks ?? '—'}
                </Text>
                <Text style={ss.sub}>
                  {item.startDate?.split('T')[0] ?? ''} →{' '}
                  {item.endDate?.split('T')[0] ?? ''}
                </Text>
                {bl ? (
                  <View style={ss.batchRow}>
                    <Ionicons
                      name="people-outline"
                      size={11}
                      color={C.primary}
                      style={{ marginRight: 3 }}
                    />
                    <Text style={ss.batchText} numberOfLines={1}>
                      {bl}
                    </Text>
                  </View>
                ) : null}
              </View>
              <View style={ss.actions}>
                <TouchableOpacity
                  onPress={() =>
                    navigation.navigate('StudentMarks', {
                      testId: item.id,
                      typeId: item.typeId,
                      maxMarks: item.maxMarks ?? 100,
                      testName: item.name,
                    })
                  }
                  style={ss.iconBtn}
                >
                  <Ionicons
                    name={APP_ICONS.people}
                    size={20}
                    color={C.primary}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => openEdit(item)}
                  style={ss.iconBtn}
                >
                  <Ionicons
                    name={APP_ICONS.edit}
                    size={20}
                    color={C.primary}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleDelete(item)}
                  style={ss.iconBtn}
                >
                  <Ionicons
                    name={APP_ICONS.trash}
                    size={20}
                    color={colors.error}
                  />
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />

      {/* ── Add / Edit Modal ───────────────────────────────────────────── */}
      <Modal
        visible={modal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: C.white }}>
          <View style={ss.modalHeader}>
            <TouchableOpacity onPress={() => setModal(false)}>
              <Ionicons
                name={APP_ICONS.close}
                size={24}
                color={C.textSecondary}
              />
            </TouchableOpacity>
            <Text style={ss.modalTitle}>
              {editing ? 'Edit Test' : 'Add Test'}
            </Text>
            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              style={ss.saveBtn}
            >
              {saving ? (
                <ActivityIndicator size="small" color={C.primary} />
              ) : (
                <>
                  <Ionicons
                    name={APP_ICONS.save}
                    size={16}
                    color={C.primary}
                    style={{ marginRight: 4 }}
                  />
                  <Text style={ss.save}>Save</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              style={{ padding: S.lg }}
              keyboardShouldPersistTaps="handled"
            >
              {/* Assessment Type */}
              <Text style={ss.label}>Assessment Type *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: S.md }}
              >
                {types.map(t => (
                  <TouchableOpacity
                    key={t.value}
                    onPress={() => setForm(f => ({ ...f, typeId: t.value }))}
                    style={[
                      ss.chip,
                      form.typeId === t.value && ss.chipSelected,
                    ]}
                  >
                    <Text
                      style={[
                        ss.chipText,
                        form.typeId === t.value && ss.chipTextSelected,
                      ]}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Name */}
              <Text style={ss.label}>Name *</Text>
              <TextInput
                style={ss.input}
                value={form.name}
                onChangeText={v => setForm(f => ({ ...f, name: v }))}
                placeholder="Name"
                placeholderTextColor={C.textSecondary}
              />

              {/* Max Marks */}
              <Text style={ss.label}>Max Marks *</Text>
              <TextInput
                style={ss.input}
                value={form.maxMarks}
                onChangeText={v => setForm(f => ({ ...f, maxMarks: v }))}
                placeholder="Max Marks"
                placeholderTextColor={C.textSecondary}
                keyboardType="numeric"
              />

              {/* Start Date */}
              <Text style={ss.label}>Start Date *</Text>
              <TouchableOpacity
                style={[ss.input, ss.dateRow]}
                onPress={() => setActiveDateField('startDate')}
                activeOpacity={0.7}
              >
                <Text
                  style={{
                    fontSize: 15,
                    flex: 1,
                    color: form.startDate ? C.text : C.textSecondary,
                  }}
                >
                  {form.startDate
                    ? form.startDate.toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })
                    : 'Select start date...'}
                </Text>
                <Text>📅</Text>
              </TouchableOpacity>

              {/* End Date */}
              <Text style={ss.label}>End Date *</Text>
              <TouchableOpacity
                style={[ss.input, ss.dateRow]}
                onPress={() => setActiveDateField('endDate')}
                activeOpacity={0.7}
              >
                <Text
                  style={{
                    fontSize: 15,
                    flex: 1,
                    color: form.endDate ? C.text : C.textSecondary,
                  }}
                >
                  {form.endDate
                    ? form.endDate.toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })
                    : 'Select end date...'}
                </Text>
                <Text>📅</Text>
              </TouchableOpacity>

              {/* Batches — dropdown same as AddStudentModal */}
              <MultiDropdown
                label="Batches"
                items={batches}
                selectedIds={form.batchIds}
                onToggle={toggleBatch}
                placeholder="Select batches..."
              />

              <View style={{ height: 40 }} />
            </ScrollView>
          </KeyboardAvoidingView>

          {activeDateField && (
            <DateTimePicker
              value={dateValue}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleDateChange}
            />
          )}
          {activeDateField && Platform.OS === 'ios' && (
            <View
              style={{
                borderTopWidth: 1,
                borderTopColor: C.border,
                alignItems: 'flex-end',
                paddingHorizontal: S.lg,
                paddingVertical: S.sm,
              }}
            >
              <TouchableOpacity onPress={() => setActiveDateField(null)}>
                <Text
                  style={{ fontSize: 16, color: C.primary, fontWeight: '600' }}
                >
                  Done
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const ss = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // ── List card ─────────────────────────────────────────────────────────────
  card: {
    backgroundColor: C.white,
    borderRadius: 12,
    padding: S.lg,
    marginBottom: S.sm,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  title: { fontSize: 15, fontWeight: '600', color: C.text },
  sub: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
  batchRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  batchText: { fontSize: 11, color: C.primary, fontWeight: '500', flex: 1 },
  actions: { flexDirection: 'row', gap: S.sm },
  iconBtn: {
    padding: S.xs + 2,
    borderRadius: 8,
    backgroundColor: C.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Modal header ──────────────────────────────────────────────────────────
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: S.lg,
    paddingVertical: S.md,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  modalTitle: { fontSize: 16, fontWeight: '600', color: C.text },
  saveBtn: { flexDirection: 'row', alignItems: 'center' },
  save: { fontSize: 15, color: C.primary, fontWeight: '600' },

  // ── Form shared ───────────────────────────────────────────────────────────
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
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  // ── Type chips ────────────────────────────────────────────────────────────
  chip: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    paddingHorizontal: S.md,
    paddingVertical: S.xs + 2,
    marginRight: S.sm,
    backgroundColor: C.white,
  },
  chipSelected: { backgroundColor: C.primary, borderColor: C.primary },
  chipText: { fontSize: 13, color: C.text },
  chipTextSelected: { color: C.white, fontWeight: '600' },

  // ── Dropdown — mirrors AddStudentModal exactly ────────────────────────────
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: { fontSize: 15, color: C.text, flex: 1 },
  dropdownPlaceholder: { fontSize: 15, color: C.textSecondary, flex: 1 },
  dropdownArrow: { fontSize: 12, color: C.textSecondary, marginLeft: S.sm },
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
    borderBottomColor: C.border,
  },
  dropdownItemActive: { backgroundColor: '#EEF2FF' },
  dropdownItemText: { fontSize: 15, color: C.text, flex: 1 },
  dropdownItemTextActive: { color: C.primary, fontWeight: '600' },
  checkmark: { fontSize: 14, color: C.primary },
});