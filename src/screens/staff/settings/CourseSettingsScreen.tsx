import React, { useEffect, useState, useCallback } from 'react'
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
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator'
import { masterdataApi } from '../../../services/api/masterdata'
import type { Course } from '../../../services/api/masterdata'
import Ionicons from '@react-native-vector-icons/ionicons'
import { APP_ICONS } from '../../../constants/icons' // adjust path as needed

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
  success: '#10B981',
}

const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 }

// ── Form state matches PHP backend: title, description, subjects (comma-separated string for input)
type FormState = {
  title: string
  description: string
  subjects: string // stored as comma-separated string; split on save
}

const EMPTY_FORM: FormState = { title: '', description: '', subjects: '' }

export function CourseSettingsScreen() {
  const navigation = useNavigation<NavProp>()
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editing, setEditing] = useState<Course | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)

  const loadCourses = useCallback(async () => {
    try {
      setLoading(true)
      const data = await masterdataApi.getAllCourses()
      setCourses(data)
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to load courses')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCourses()
  }, [loadCourses])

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

  const openEdit = (course: Course) => {
    setEditing(course)
    setForm({
      title: course.title ?? '',
      description: (course as any).description ?? '',
      // subjects may be an array from the API; join for editing
      subjects: Array.isArray((course as any).subjects)
        ? (course as any).subjects.join(', ')
        : (course as any).subjects ?? '',
    })
    setModalVisible(true)
  }

  const closeModal = () => {
    setModalVisible(false)
    setEditing(null)
    setForm(EMPTY_FORM)
  }

  const handleSave = async () => {
    if (!form.title.trim()) {
      Alert.alert('Validation', 'Course title is required')
      return
    }
    try {
      setSaving(true)
      // Split subjects string into array, filter empty entries
      const subjectsArray = form.subjects
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        subjects: subjectsArray.length > 0 ? subjectsArray : undefined,
      }

      if (editing) {
        await masterdataApi.updateCourse(editing.id, payload)
      } else {
        await masterdataApi.createCourse(payload)
      }
      closeModal()
      await loadCourses()
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to save course')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (course: Course) => {
    Alert.alert(
      'Delete Course',
      `Are you sure you want to delete "${course.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await masterdataApi.deleteCourse(course.id)
              await loadCourses()
            } catch (e: any) {
              Alert.alert('Error', e?.message ?? 'Failed to delete course')
            }
          },
        },
      ],
    )
  }

  const renderItem = ({ item }: { item: Course }) => (
    <View style={styles.itemCard}>
      <View style={styles.itemContent}>
        <Text style={styles.itemTitle}>{item.title}</Text>
        {Array.isArray((item as any).subjects) && (item as any).subjects.length > 0 && (
          <Text style={styles.itemSubtitle}>{(item as any).subjects.join(', ')}</Text>
        )}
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
          data={courses}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No courses yet. Tap + to add one.</Text>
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
            <Text style={styles.modalTitle}>{editing ? 'Edit Course' : 'Add Course'}</Text>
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
              {/* Title — required, maps to PHP `title` */}
              <Text style={styles.fieldLabel}>Title *</Text>
              <TextInput
                style={styles.input}
                value={form.title}
                onChangeText={(v) => setForm((f) => ({ ...f, title: v }))}
                placeholder="e.g. Full Stack Development"
                placeholderTextColor={COLORS.textSecondary}
              />

              {/* Subjects — comma-separated, maps to PHP `subjects` array */}
              <Text style={styles.fieldLabel}>Subjects</Text>
              <TextInput
                style={styles.input}
                value={form.subjects}
                onChangeText={(v) => setForm((f) => ({ ...f, subjects: v }))}
                placeholder="e.g. React, Node.js, MongoDB"
                placeholderTextColor={COLORS.textSecondary}
              />
              <Text style={styles.fieldHint}>Separate multiple subjects with commas</Text>

              {/* Description — maps to PHP `description` */}
              <Text style={styles.fieldLabel}>Description</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={form.description}
                onChangeText={(v) => setForm((f) => ({ ...f, description: v }))}
                placeholder="Course description..."
                placeholderTextColor={COLORS.textSecondary}
                multiline
                numberOfLines={4}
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
  separator: { height: 1, backgroundColor: COLORS.border },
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
  // Modal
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
  fieldHint: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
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
  inputMultiline: {
    minHeight: 96,
    paddingTop: SPACING.md,
  },
})