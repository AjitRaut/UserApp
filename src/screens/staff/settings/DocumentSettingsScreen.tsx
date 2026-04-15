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
  Switch,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator'
import { masterdataApi } from '../../../services/api/masterdata'
import type { Document } from '../../../services/api/masterdata'
import Ionicons from '@react-native-vector-icons/ionicons'
import { APP_ICONS } from '../../../constants/icons' // adjust path as needed

type Nav = NativeStackNavigationProp<StaffStackParamList>

const C = {
  primary: '#4F46E5',
  text: '#111827',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  background: '#F9FAFB',
  card: '#FFFFFF',
  error: '#EF4444',
  success: '#10B981',
}
const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20 }

// ── Form state matches PHP backend: name (required), content, type, isActive
type Form = {
  name: string
  content: string   // maps to PHP `content`
  type: string      // maps to PHP `type`
  isActive: boolean // maps to PHP `isActive`
}

const EMPTY: Form = { name: '', content: '', type: '', isActive: true }

// Document `type` options matching typical document categories
const DOC_TYPES = ['identity', 'address', 'academic', 'medical', 'other']

export function DocumentSettingsScreen() {
  const navigation = useNavigation<Nav>()
  const [items, setItems] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Document | null>(null)
  const [form, setForm] = useState<Form>(EMPTY)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setItems(await masterdataApi.getAllDocuments())
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to load documents')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => { setEditing(null); setForm(EMPTY); setModal(true) }}
          style={{ marginRight: S.lg }}
        >
          <Ionicons name={APP_ICONS.add} size={28} color={C.primary} />
        </TouchableOpacity>
      ),
    })
  }, [navigation])

  const save = async () => {
    if (!form.name.trim()) {
      Alert.alert('Validation', 'Name is required')
      return
    }
    try {
      setSaving(true)
      // Payload matches PHP: name, content, type, isActive
      const payload = {
        name: form.name.trim(),
        content: form.content.trim() || undefined,
        type: form.type.trim() || undefined,
        isActive: form.isActive,
      }
      if (editing) {
        await masterdataApi.updateDocument(editing.id, payload)
      } else {
        await masterdataApi.createDocument(payload)
      }
      setModal(false)
      load()
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to save document')
    } finally {
      setSaving(false)
    }
  }

  const del = (item: Document) =>
    Alert.alert('Delete Document', `Delete "${item.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await masterdataApi.deleteDocument(item.id)
            load()
          } catch (e: any) {
            Alert.alert('Error', e?.message ?? 'Failed to delete')
          }
        },
      },
    ])

  const renderItem = ({ item }: { item: Document }) => (
    <View style={st.card}>
      <View style={{ flex: 1 }}>
        <Text style={st.title}>{item.name}</Text>
        <View style={st.badgeRow}>
          {(item as any).type ? (
            <View style={[st.badge, { backgroundColor: '#EEF2FF' }]}>
              <Text style={[st.badgeText, { color: C.primary }]}>{(item as any).type}</Text>
            </View>
          ) : null}
          <View style={[st.badge, { backgroundColor: (item as any).isActive !== false ? '#D1FAE5' : '#F3F4F6' }]}>
            <Text style={[st.badgeText, { color: (item as any).isActive !== false ? '#065F46' : '#374151' }]}>
              {(item as any).isActive !== false ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </View>
      </View>
      <TouchableOpacity
        style={st.btn}
        onPress={() => {
          setEditing(item)
          setForm({
            name: item.name ?? '',
            content: (item as any).content ?? '',
            type: (item as any).type ?? '',
            isActive: (item as any).isActive !== false,
          })
          setModal(true)
        }}
      >
        <Ionicons name={APP_ICONS.edit} size={20} color={C.primary} />
      </TouchableOpacity>
      <TouchableOpacity style={st.btn} onPress={() => del(item)}>
        <Ionicons name={APP_ICONS.trash} size={20} color={C.error} />
      </TouchableOpacity>
    </View>
  )

  return (
    <SafeAreaView style={st.safe}>
      {loading ? (
        <View style={st.center}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={st.list}
          renderItem={renderItem}
          ListEmptyComponent={
            <View style={st.center}>
              <Text style={{ color: C.textSecondary }}>No document types yet</Text>
            </View>
          }
        />
      )}

      <Modal visible={modal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: C.card }}>
          <View style={st.mh}>
            <TouchableOpacity onPress={() => setModal(false)}>
              <Text style={{ color: C.textSecondary, fontSize: 15 }}>Cancel</Text>
            </TouchableOpacity>
            <Text style={st.mt}>{editing ? 'Edit Document' : 'Add Document'}</Text>
            <TouchableOpacity onPress={save} disabled={saving}>
              {saving ? (
                <ActivityIndicator size="small" color={C.primary} />
              ) : (
                <Text style={{ color: C.primary, fontSize: 15, fontWeight: '600' }}>Save</Text>
              )}
            </TouchableOpacity>
          </View>

          <ScrollView style={{ padding: S.lg }} keyboardShouldPersistTaps="handled">
            {/* Name — required */}
            <Text style={st.lbl}>Name *</Text>
            <TextInput
              style={st.inp}
              value={form.name}
              onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
              placeholder="e.g. Aadhar Card"
              placeholderTextColor={C.textSecondary}
            />

            {/* Type — maps to PHP `type` */}
            <Text style={st.lbl}>Type</Text>
            <View style={st.typeRow}>
              {DOC_TYPES.map((t) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setForm((f) => ({ ...f, type: f.type === t ? '' : t }))}
                  style={[st.typeChip, form.type === t && st.typeChipActive]}
                >
                  <Text style={[st.typeChipText, form.type === t && st.typeChipTextActive]}>
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Content — maps to PHP `content` */}
            <Text style={st.lbl}>Content / Notes</Text>
            <TextInput
              style={[st.inp, { minHeight: 72, textAlignVertical: 'top' }]}
              value={form.content}
              onChangeText={(v) => setForm((f) => ({ ...f, content: v }))}
              placeholder="Optional notes or instructions"
              placeholderTextColor={C.textSecondary}
              multiline
            />

            {/* isActive — maps to PHP `isActive` */}
            <View style={st.switchRow}>
              <Text style={st.lbl}>Active</Text>
              <Switch
                value={form.isActive}
                onValueChange={(v) => setForm((f) => ({ ...f, isActive: v }))}
                trackColor={{ true: C.primary }}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  )
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: S.xl },
  list: { padding: S.lg, flexGrow: 1 },
  card: {
    backgroundColor: C.card,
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
  title: { fontSize: 15, fontWeight: '600', color: C.text, marginBottom: 4 },
  badgeRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  badge: { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  btn: { padding: S.xs },
  mh: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: S.lg,
    paddingVertical: S.md,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  mt: { fontSize: 16, fontWeight: '600', color: C.text },
  lbl: { fontSize: 13, fontWeight: '500', color: C.text, marginBottom: S.xs, marginTop: S.md },
  inp: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: S.md,
    paddingVertical: S.sm + 2,
    fontSize: 15,
    color: C.text,
    backgroundColor: C.card,
  },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm, marginTop: S.xs },
  typeChip: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    paddingHorizontal: S.md,
    paddingVertical: S.xs + 2,
    backgroundColor: C.card,
  },
  typeChipActive: { borderColor: C.primary, backgroundColor: '#EEF2FF' },
  typeChipText: { fontSize: 13, color: C.textSecondary, textTransform: 'capitalize' },
  typeChipTextActive: { color: C.primary, fontWeight: '600' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: S.lg,
  },
})