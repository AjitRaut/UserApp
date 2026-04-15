import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import { assessmentApi } from '../../../services/api/assessment';
import type { AssessmentType } from '../../../services/api/assessment';
import { APP_ICONS } from '../../../constants/icons';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';

const PAGE_SIZE = 20;

// ─── Search bar ───────────────────────────────────────────────────────────────

interface SearchBarProps {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
}

function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search…',
}: SearchBarProps) {
  return (
    <View style={sbStyles.container}>
      <Ionicons
        name={APP_ICONS.search}
        size={16}
        color={colors.textSecondary}
        style={{ marginRight: spacing.sm }}
      />
      <TextInput
        style={sbStyles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        returnKeyType="search"
      />
      {value.length > 0 && (
        <TouchableOpacity
          onPress={() => onChangeText('')}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons
            name={APP_ICONS.closeCircle}
            size={18}
            color={colors.textSecondary}
          />
        </TouchableOpacity>
      )}
    </View>
  );
}

const sbStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    paddingVertical: spacing.md,
  },
});

// ─── Field helper ─────────────────────────────────────────────────────────────

interface FieldProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
}: FieldProps) {
  return (
    <View style={fStyles.wrapper}>
      <Text style={fStyles.label}>{label}</Text>
      <TextInput
        style={[fStyles.input, multiline && fStyles.multiline]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
        placeholderTextColor={colors.textSecondary}
        textAlignVertical={multiline ? 'top' : 'auto'}
      />
    </View>
  );
}

const fStyles = StyleSheet.create({
  wrapper: { marginBottom: spacing.md },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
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
  multiline: { minHeight: 72 },
});

// ─── Main screen ──────────────────────────────────────────────────────────────

export function AssessmentTypesScreen() {
  const [types, setTypes] = useState<AssessmentType[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');

  const [modalVisible, setModalVisible] = useState(false);
  const [editingType, setEditingType] = useState<AssessmentType | null>(null);

  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstLoad = useRef(true);
  const currentSearch = useRef('');

  const fetchTypes = useCallback(
    async (pageNum: number, q: string, append = false) => {
      if (pageNum === 1 && !append) setLoading(true);
      else setLoadingMore(true);
      try {
        const res = await assessmentApi.filterAssessmentTypes(
          pageNum,
          PAGE_SIZE,
          q || undefined,
        );
        setTotalPages(res.pages ?? 1);
        const results: AssessmentType[] = res.results ?? [];
        setTypes(prev => (append ? [...prev, ...results] : results));
      } catch {
        Alert.alert('Error', 'Failed to load assessment types');
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [],
  );

useEffect(() => {
  if (isFirstLoad.current) {
    isFirstLoad.current = false
    currentSearch.current = ''
    fetchTypes(1, '')
  }
}, [])

  useEffect(() => {
    if (isFirstLoad.current) return;

    if (search === currentSearch.current) return;

    if (searchTimer.current) clearTimeout(searchTimer.current);

    searchTimer.current = setTimeout(() => {
      currentSearch.current = search;
      setPage(1);
      fetchTypes(1, search);
    }, 400);

    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, [search]);

  const handleRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchTypes(1, search);
  };

  const handleLoadMore = () => {
    if (!loadingMore && page < totalPages) {
      const next = page + 1;
      setPage(next);
      fetchTypes(next, search, true);
    }
  };

  const openAdd = () => {
    setEditingType(null);
    setFormName('');
    setFormDescription('');
    setModalVisible(true);
  };

  const openEdit = (item: AssessmentType) => {
    setEditingType(item);
    setFormName(item.name);
    setFormDescription(item.description ?? '');
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) return Alert.alert('Validation', 'Name is required');
    setSubmitting(true);
    try {
      const payload = {
        name: formName.trim(),
        description: formDescription.trim() || undefined,
      };
      if (editingType) {
        await assessmentApi.updateAssessmentType(editingType.id, payload);
      } else {
        await assessmentApi.createAssessmentType(payload);
      }
      setModalVisible(false);
      setPage(1);
      fetchTypes(1, search);
    } catch {
      Alert.alert('Error', 'Failed to save assessment type');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (item: AssessmentType) => {
    Alert.alert(
      'Delete Type',
      `Are you sure you want to delete "${item.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await assessmentApi.deleteAssessmentType(item.id);
              setPage(1);
              fetchTypes(1, search);
            } catch {
              Alert.alert('Error', 'Failed to delete assessment type');
            }
          },
        },
      ],
    );
  };

  const renderItem = ({ item }: { item: AssessmentType }) => (
    <View style={styles.card}>
      <View style={styles.cardBody}>
        <Text style={styles.cardName}>{item.name}</Text>
        {item?.description?.length ? (
          <Text style={styles.cardDesc} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}
      </View>
      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(item)}>
          <Ionicons name={APP_ICONS.edit} size={16} color={colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() => handleDelete(item)}
        >
          <Ionicons name={APP_ICONS.trash} size={16} color={colors.error} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderFooter = () =>
    loadingMore ? (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    ) : null;

  const renderEmpty = () =>
    loading ? null : (
      <View style={styles.empty}>
        <Ionicons
          name={APP_ICONS.documentText}
          size={48}
          color={colors.textSecondary}
          style={{ marginBottom: spacing.md }}
        />
        <Text style={styles.emptyText}>No assessment types found</Text>
      </View>
    );

  return (
    <SafeAreaView style={styles.safe}>
      <SearchBar
        value={search}
        onChangeText={setSearch}
        placeholder="Search types…"
      />

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={types}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          onRefresh={handleRefresh}
          refreshing={refreshing}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.2}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={renderEmpty}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={openAdd}>
        <Ionicons name={APP_ICONS.add} size={30} color={colors.white} />
      </TouchableOpacity>

      {/* Add / Edit Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setModalVisible(false)}
          >
            <TouchableOpacity activeOpacity={1} style={styles.bottomSheet}>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>
                {editingType ? 'Edit Assessment Type' : 'New Assessment Type'}
              </Text>

              <Field
                label="Name *"
                value={formName}
                onChangeText={setFormName}
                placeholder="e.g. Written Exam"
              />
              <Field
                label="Description"
                value={formDescription}
                onChangeText={setFormDescription}
                placeholder="Optional description"
                multiline
              />

              <View style={styles.sheetActions}>
                {editingType && (
                  <TouchableOpacity
                    style={styles.deleteSheetBtn}
                    onPress={() => {
                      setModalVisible(false);
                      handleDelete(editingType);
                    }}
                  >
                    <Ionicons
                      name={APP_ICONS.trash}
                      size={16}
                      color={colors.error}
                      style={{ marginRight: 4 }}
                    />
                    <Text style={styles.deleteSheetText}>Delete</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.cancelSheetBtn}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.cancelSheetText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveSheetBtn, submitting && { opacity: 0.6 }]}
                  onPress={handleSave}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <>
                      <Ionicons
                        name={APP_ICONS.save}
                        size={16}
                        color={colors.white}
                        style={{ marginRight: 4 }}
                      />
                      <Text style={styles.saveSheetText}>Save</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.text },

  loaderContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: spacing.lg, paddingBottom: 100 },

  card: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  cardBody: { flex: 1 },
  cardName: { fontSize: 15, fontWeight: '700', color: colors.text },
  cardDesc: { fontSize: 12, color: colors.textSecondary, marginTop: 3 },

  cardActions: { justifyContent: 'center', gap: spacing.sm },
  editBtn: {
    backgroundColor: '#EEF2FF',
    borderRadius: 6,
    padding: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    backgroundColor: '#FEE2E2',
    borderRadius: 6,
    padding: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },

  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 14, color: colors.textSecondary },

  footerLoader: { paddingVertical: spacing.lg, alignItems: 'center' },

  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.xl,
    paddingBottom: 36,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  deleteSheetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.error,
  },
  deleteSheetText: { fontSize: 14, color: colors.error, fontWeight: '600' },
  cancelSheetBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelSheetText: {
    fontSize: 15,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  saveSheetBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveSheetText: { fontSize: 15, color: colors.white, fontWeight: '700' },
});
