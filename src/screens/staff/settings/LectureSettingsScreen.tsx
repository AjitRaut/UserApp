import React, { useEffect, useState, useCallback, useRef } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, Modal, TextInput, ScrollView,
  StyleSheet, SafeAreaView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native'
import DateTimePicker from '@react-native-community/datetimepicker'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator'
import { masterdataApi } from '../../../services/api/masterdata'
import { SearchBar } from '../../../components/SearchBar'
import Ionicons from '@react-native-vector-icons/ionicons'
import { APP_ICONS } from '../../../constants/icons'
import { apiClient } from '@/services/api'

type Nav = NativeStackNavigationProp<StaffStackParamList>

const C = {
  primary: '#4F46E5', text: '#111827', textSecondary: '#6B7280',
  border: '#E5E7EB', background: '#F9FAFB', card: '#FFFFFF', error: '#EF4444',
  primaryLight: '#EEF2FF',
}
const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20 }

const STATUS_OPTIONS = ['scheduled', 'completed', 'cancelled']
type ActivePicker = 'lectureDate' | 'startTime' | 'endTime' | 'historyFrom' | 'historyTo' | null
type Tab = 'list' | 'history'

// Form matches PHP: title, description, courseId, batchId[], lectureDate, startTime, endTime, status
type Form = {
  title: string
  description: string
  courseId: string
  batchId: string   // single selection stored here, sent as array on save
  lectureDate: Date | null
  startTime: Date | null
  endTime: Date | null
  status: string
}

const EMPTY: Form = {
  title: '', description: '', courseId: '', batchId: '',
  lectureDate: null, startTime: null, endTime: null, status: 'scheduled',
}

const fmtDate = (d: Date | null) =>
  d ? d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : null

const fmtTime = (d: Date | null) =>
  d ? d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) : null

const toDateStr = (d: Date | null) =>
  d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : undefined

const toTimeStr = (d: Date | null) =>
  d ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : undefined

export function LectureSettingsScreen() {
  const navigation = useNavigation<Nav>()

  // ── Tab state
  const [tab, setTab] = useState<Tab>('list')

  // ── List tab
  const [items, setItems] = useState<any[]>([])
  const [batches, setBatches] = useState<{ label: string; value: string }[]>([])
  const [courses, setCourses] = useState<{ label: string; value: string }[]>([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  // ── History tab
  const [historyItems, setHistoryItems] = useState<any[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyFrom, setHistoryFrom] = useState<Date>(() => {
    const d = new Date(); d.setMonth(d.getMonth() - 1); return d
  })
  const [historyTo, setHistoryTo] = useState<Date>(() => {
    const d = new Date(); d.setDate(d.getDate() - 1); return d
  })

  // ── Modal / form
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState<Form>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [statusOpen, setStatusOpen] = useState(false)
  const [activePicker, setActivePicker] = useState<ActivePicker>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Load list
  const load = useCallback(async (p: number, q: string, append: boolean) => {
    try {
      if (p === 1) setLoading(true)
      const data: any = await masterdataApi.filterLectures(p, 20, q || undefined)
      const results = data?.results ?? []
      setItems(prev => append ? [...prev, ...results] : results)
      setTotalPages(data?.pages ?? 1)
      setPage(p)
    } catch {}
    finally { setLoading(false) }
  }, [])

  // ── Load history by date range
  const loadHistory = useCallback(async () => {
    try {
      setHistoryLoading(true)
      const dateFrom = toDateStr(historyFrom)
      const dateTo = toDateStr(historyTo)
      const res = await apiClient.get('/masterdata/lecture/list', { params: { dateFrom, dateTo } })
      setHistoryItems(res.data ?? [])
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to load history')
    } finally {
      setHistoryLoading(false)
    }
  }, [historyFrom, historyTo])

  useEffect(() => {
    load(1, '', false)
    masterdataApi.getAllBatches()
      .then((b: any) => setBatches((b ?? []).map((r: any) => ({ label: r.name, value: String(r.id) }))))
      .catch(() => {})
    masterdataApi.getAllCourses()
      .then((c: any) => setCourses((c ?? []).map((r: any) => ({ label: r.title ?? r.name, value: String(r.id) }))))
      .catch(() => {})
  }, [load])

  // Load history when tab switches or dates change
  useEffect(() => {
    if (tab === 'history') loadHistory()
  }, [tab, loadHistory])

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => { setEditing(null); setForm(EMPTY); setModal(true) }} style={{ marginRight: S.lg }}>
          <Ionicons name={APP_ICONS.add} size={28} color={C.primary} />
        </TouchableOpacity>
      ),
    })
  }, [navigation])

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => load(1, search, false), 400)
    return () => { if (timer.current) clearTimeout(timer.current) }
  }, [search, load])

  // ── DateTimePicker handler
  const handlePickerChange = (_: any, selected?: Date) => {
    if (Platform.OS === 'android') setActivePicker(null)
    if (!selected || !activePicker) return
    if (activePicker === 'historyFrom') { setHistoryFrom(selected); return }
    if (activePicker === 'historyTo') { setHistoryTo(selected); return }
    setForm(f => ({ ...f, [activePicker]: selected }))
  }

  const pickerValue = () => {
    if (!activePicker) return new Date()
    if (activePicker === 'historyFrom') return historyFrom
    if (activePicker === 'historyTo') return historyTo
    return (form[activePicker as keyof Form] as Date | null) ?? new Date()
  }

  const pickerMode = activePicker === 'lectureDate' || activePicker === 'historyFrom' || activePicker === 'historyTo'
    ? 'date' : 'time'

  // ── Save
  const save = async () => {
    if (!form.title.trim()) { Alert.alert('Validation', 'Title required'); return }
    try {
      setSaving(true)
      const payload: any = {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        courseId: form.courseId || undefined,
        // ✅ batchId must be sent as array per backend validation
        batchId: form.batchId ? [form.batchId] : undefined,
        lectureDate: toDateStr(form.lectureDate),
        startTime: toTimeStr(form.startTime),
        endTime: toTimeStr(form.endTime),
        status: form.status || undefined,
      }
      editing
        ? await masterdataApi.updateLecture(editing.id, payload)
        : await masterdataApi.createLecture(payload)
      setModal(false)
      load(1, search, false)
    } catch (e: any) { Alert.alert('Error', e?.message ?? 'Failed') }
    finally { setSaving(false) }
  }

  const del = (item: any) => Alert.alert('Delete Lecture', `Delete "${item.title}"?`, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await masterdataApi.deleteLecture(item.id)
          load(1, search, false)
          if (tab === 'history') loadHistory()
        } catch (e: any) { Alert.alert('Error', e?.message ?? 'Failed') }
      }
    },
  ])

  const openEdit = (item: any) => {
    setEditing(item)
    const parseTime = (s?: string) => {
      if (!s) return null
      const [h, m] = s.split(':').map(Number)
      const d = new Date(); d.setHours(h, m, 0, 0); return d
    }
    // batchId from API may be an expanded object or array — extract first id
    const rawBatch = item.batchId
    const batchIdStr = Array.isArray(rawBatch)
      ? rawBatch[0]?.id ? String(rawBatch[0].id) : String(rawBatch[0] ?? '')
      : rawBatch?.id ? String(rawBatch.id) : String(rawBatch ?? '')

    setForm({
      title: item.title ?? '',
      description: item.description ?? '',
      courseId: item.courseId?.id ? String(item.courseId.id) : String(item.courseId ?? ''),
      batchId: batchIdStr,
      lectureDate: item.lectureDate ? new Date(item.lectureDate) : null,
      startTime: parseTime(item.startTime),
      endTime: parseTime(item.endTime),
      status: item.status ?? 'scheduled',
    })
    setModal(true)
  }

  const batchName = (raw: any) => {
    if (Array.isArray(raw)) return raw.map((r: any) => r?.name ?? batches.find(b => b.value === String(r))?.label ?? '').filter(Boolean).join(', ')
    return raw?.name ?? batches.find(b => b.value === String(raw))?.label ?? ''
  }
  const courseName = (raw: any) => raw?.title ?? courses.find(c => c.value === String(raw))?.label ?? ''

  const statusColor = (s: string) =>
    s === 'completed' ? '#D1FAE5' : s === 'cancelled' ? '#FEE2E2' : '#EEF2FF'
  const statusTextColor = (s: string) =>
    s === 'completed' ? '#065F46' : s === 'cancelled' ? '#991B1B' : C.primary

  const renderCard = (item: any) => (
    <View key={String(item.id)} style={st.card}>
      <View style={{ flex: 1 }}>
        <Text style={st.title}>{item.title}</Text>
        <Text style={st.sub}>
          {[
            courseName(item.courseId),
            batchName(item.batchId),
            item.lectureDate?.split('T')[0],
            item.startTime && item.endTime ? `${item.startTime} – ${item.endTime}` : item.startTime,
          ].filter(Boolean).join(' · ')}
        </Text>
        {item.status ? (
          <View style={[st.badge, { backgroundColor: statusColor(item.status) }]}>
            <Text style={[st.badgeText, { color: statusTextColor(item.status) }]}>{item.status}</Text>
          </View>
        ) : null}
      </View>
      <TouchableOpacity onPress={() => openEdit(item)} style={st.btn}>
        <Ionicons name={APP_ICONS.edit} size={20} color={C.primary} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => del(item)} style={st.btn}>
        <Ionicons name={APP_ICONS.trash} size={20} color={C.error} />
      </TouchableOpacity>
    </View>
  )

  return (
    <SafeAreaView style={st.safe}>

      {/* ── Tab Bar */}
      <View style={st.tabBar}>
        <TouchableOpacity style={[st.tabBtn, tab === 'list' && st.tabBtnActive]} onPress={() => setTab('list')}>
          <Text style={[st.tabText, tab === 'list' && st.tabTextActive]}>All Lectures</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[st.tabBtn, tab === 'history' && st.tabBtnActive]} onPress={() => setTab('history')}>
          <Text style={[st.tabText, tab === 'history' && st.tabTextActive]}>History</Text>
        </TouchableOpacity>
      </View>

      {/* ── LIST TAB */}
      {tab === 'list' && (
        <>
          <View style={{ paddingHorizontal: S.lg, paddingVertical: S.sm }}>
            <SearchBar value={search} onChangeText={setSearch} placeholder="Search lectures..." />
          </View>
          {loading ? (
            <View style={st.center}><ActivityIndicator size="large" color={C.primary} /></View>
          ) : (
            <FlatList
              data={items}
              keyExtractor={i => String(i.id)}
              contentContainerStyle={st.list}
              onEndReached={() => { if (page < totalPages) load(page + 1, search, true) }}
              onEndReachedThreshold={0.3}
              ListEmptyComponent={<View style={st.center}><Text style={{ color: C.textSecondary }}>No lectures yet</Text></View>}
              renderItem={({ item }) => renderCard(item)}
            />
          )}
        </>
      )}

      {/* ── HISTORY TAB */}
      {tab === 'history' && (
        <>
          {/* Date range pickers */}
          <View style={st.dateRow}>
            <View style={{ flex: 1 }}>
              <Text style={st.dateLbl}>From</Text>
              <TouchableOpacity style={[st.inp, st.pickerRow]} onPress={() => setActivePicker('historyFrom')}>
                <Text style={st.pickerText}>{fmtDate(historyFrom)}</Text>
                <Ionicons name={APP_ICONS.calendar} size={16} color={C.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.dateLbl}>To</Text>
              <TouchableOpacity style={[st.inp, st.pickerRow]} onPress={() => setActivePicker('historyTo')}>
                <Text style={st.pickerText}>{fmtDate(historyTo)}</Text>
                <Ionicons name={APP_ICONS.calendar} size={16} color={C.textSecondary} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={st.applyBtn} onPress={loadHistory}>
              <Ionicons name={APP_ICONS.search} size={18} color={C.card} />
            </TouchableOpacity>
          </View>

          {historyLoading ? (
            <View style={st.center}><ActivityIndicator size="large" color={C.primary} /></View>
          ) : (
            <FlatList
              data={historyItems}
              keyExtractor={i => String(i.id)}
              contentContainerStyle={st.list}
              ListEmptyComponent={<View style={st.center}><Text style={{ color: C.textSecondary }}>No lectures in this range</Text></View>}
              renderItem={({ item }) => renderCard(item)}
            />
          )}
        </>
      )}

      {/* ── ADD / EDIT MODAL */}
      <Modal visible={modal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: C.card }}>
          <View style={st.mh}>
            <TouchableOpacity onPress={() => setModal(false)}>
              <Text style={{ color: C.textSecondary, fontSize: 15 }}>Cancel</Text>
            </TouchableOpacity>
            <Text style={st.mt}>{editing ? 'Edit Lecture' : 'Add Lecture'}</Text>
            <TouchableOpacity onPress={save} disabled={saving}>
              {saving
                ? <ActivityIndicator size="small" color={C.primary} />
                : <Text style={{ color: C.primary, fontSize: 15, fontWeight: '600' }}>Save</Text>}
            </TouchableOpacity>
          </View>

          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView style={{ padding: S.lg }} keyboardShouldPersistTaps="handled">

              <Text style={st.lbl}>Title *</Text>
              <TextInput style={st.inp} value={form.title} onChangeText={v => setForm(f => ({ ...f, title: v }))}
                placeholder="e.g. Introduction to React" placeholderTextColor={C.textSecondary} />

              <Text style={st.lbl}>Course</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: S.sm }}>
                {courses.map(c => (
                  <TouchableOpacity key={c.value}
                    onPress={() => setForm(f => ({ ...f, courseId: f.courseId === c.value ? '' : c.value }))}
                    style={[st.chip, form.courseId === c.value && st.chipActive]}>
                    <Text style={[st.chipText, form.courseId === c.value && st.chipTextActive]}>{c.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={st.lbl}>Batch</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: S.sm }}>
                {batches.map(b => (
                  <TouchableOpacity key={b.value}
                    onPress={() => setForm(f => ({ ...f, batchId: f.batchId === b.value ? '' : b.value }))}
                    style={[st.chip, form.batchId === b.value && st.chipActive]}>
                    <Text style={[st.chipText, form.batchId === b.value && st.chipTextActive]}>{b.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={st.lbl}>Lecture Date</Text>
              <TouchableOpacity style={[st.inp, st.pickerRow]} onPress={() => setActivePicker('lectureDate')}>
                <Text style={form.lectureDate ? st.pickerText : st.pickerPlaceholder}>
                  {fmtDate(form.lectureDate) ?? 'Select date...'}
                </Text>
                <Ionicons name={APP_ICONS.calendar} size={18} color={C.textSecondary} />
              </TouchableOpacity>

              <View style={{ flexDirection: 'row', gap: S.md }}>
                <View style={{ flex: 1 }}>
                  <Text style={st.lbl}>Start Time</Text>
                  <TouchableOpacity style={[st.inp, st.pickerRow]} onPress={() => setActivePicker('startTime')}>
                    <Text style={form.startTime ? st.pickerText : st.pickerPlaceholder}>
                      {fmtTime(form.startTime) ?? 'Select...'}
                    </Text>
                    <Ionicons name={APP_ICONS.time} size={18} color={C.textSecondary} />
                  </TouchableOpacity>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.lbl}>End Time</Text>
                  <TouchableOpacity style={[st.inp, st.pickerRow]} onPress={() => setActivePicker('endTime')}>
                    <Text style={form.endTime ? st.pickerText : st.pickerPlaceholder}>
                      {fmtTime(form.endTime) ?? 'Select...'}
                    </Text>
                    <Ionicons name={APP_ICONS.time} size={18} color={C.textSecondary} />
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={st.lbl}>Status</Text>
              <TouchableOpacity style={[st.inp, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}
                onPress={() => setStatusOpen(o => !o)}>
                <Text style={{ fontSize: 15, color: C.text }}>{form.status}</Text>
                <Ionicons name={statusOpen ? APP_ICONS.chevronUp : APP_ICONS.chevronDown} size={16} color={C.textSecondary} />
              </TouchableOpacity>
              {statusOpen && (
                <View style={st.dropdown}>
                  {STATUS_OPTIONS.map(opt => (
                    <TouchableOpacity key={opt}
                      style={[st.dropItem, opt === form.status && st.dropItemActive]}
                      onPress={() => { setForm(f => ({ ...f, status: opt })); setStatusOpen(false) }}>
                      <Text style={[st.dropText, opt === form.status && st.dropTextActive]}>{opt}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={st.lbl}>Description</Text>
              <TextInput style={[st.inp, { minHeight: 72, textAlignVertical: 'top' }]}
                value={form.description} onChangeText={v => setForm(f => ({ ...f, description: v }))}
                placeholder="Optional description..." placeholderTextColor={C.textSecondary} multiline />

            </ScrollView>
          </KeyboardAvoidingView>

          {activePicker && (
            <DateTimePicker
              value={pickerValue()}
              mode={pickerMode}
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handlePickerChange}
            />
          )}
          {activePicker && Platform.OS === 'ios' && (
            <View style={st.iosDoneRow}>
              <TouchableOpacity onPress={() => setActivePicker(null)} style={st.iosDoneBtn}>
                <Text style={st.iosDoneText}>Done</Text>
              </TouchableOpacity>
            </View>
          )}
        </SafeAreaView>
      </Modal>

      {/* DateTimePicker for history date range (outside modal, in main screen) */}
      {activePicker && (activePicker === 'historyFrom' || activePicker === 'historyTo') && (
        <DateTimePicker
          value={pickerValue()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handlePickerChange}
          maximumDate={activePicker === 'historyTo' ? new Date() : undefined}
        />
      )}
      {activePicker && (activePicker === 'historyFrom' || activePicker === 'historyTo') && Platform.OS === 'ios' && (
        <View style={st.iosDoneRow}>
          <TouchableOpacity onPress={() => setActivePicker(null)} style={st.iosDoneBtn}>
            <Text style={st.iosDoneText}>Done</Text>
          </TouchableOpacity>
        </View>
      )}

    </SafeAreaView>
  )
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: S.xl },
  list: { paddingHorizontal: S.lg, flexGrow: 1, paddingBottom: 40 },

  // Tab bar
  tabBar: { flexDirection: 'row', marginHorizontal: S.lg, marginTop: S.sm, marginBottom: S.xs, borderRadius: 10, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, overflow: 'hidden' },
  tabBtn: { flex: 1, paddingVertical: S.sm + 2, alignItems: 'center' },
  tabBtnActive: { backgroundColor: C.primary },
  tabText: { fontSize: 14, fontWeight: '500', color: C.textSecondary },
  tabTextActive: { color: C.card, fontWeight: '600' },

  // History date row
  dateRow: { flexDirection: 'row', gap: S.sm, paddingHorizontal: S.lg, paddingVertical: S.sm, alignItems: 'flex-end' },
  dateLbl: { fontSize: 12, fontWeight: '500', color: C.text, marginBottom: S.xs },
  applyBtn: { width: 40, height: 40, borderRadius: 10, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },

  card: { backgroundColor: C.card, borderRadius: 12, padding: S.lg, marginBottom: S.sm, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1 },
  title: { fontSize: 15, fontWeight: '600', color: C.text },
  sub: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
  badge: { alignSelf: 'flex-start', marginTop: 4, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  btn: { padding: S.xs },

  mh: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.lg, paddingVertical: S.md, borderBottomWidth: 1, borderBottomColor: C.border },
  mt: { fontSize: 16, fontWeight: '600', color: C.text },
  lbl: { fontSize: 13, fontWeight: '500', color: C.text, marginBottom: S.xs, marginTop: S.md },
  inp: { borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: S.md, paddingVertical: S.sm + 2, fontSize: 15, color: C.text, backgroundColor: C.card },
  pickerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pickerText: { fontSize: 15, color: C.text },
  pickerPlaceholder: { fontSize: 15, color: C.textSecondary },
  chip: { borderWidth: 1, borderColor: C.border, borderRadius: 20, paddingHorizontal: S.md, paddingVertical: S.xs + 2, marginRight: S.sm, backgroundColor: C.card },
  chipActive: { borderColor: C.primary, backgroundColor: C.primaryLight },
  chipText: { fontSize: 13, color: C.textSecondary },
  chipTextActive: { color: C.primary, fontWeight: '600' },
  dropdown: { borderWidth: 1, borderColor: C.border, borderRadius: 10, backgroundColor: C.card, marginTop: 4, overflow: 'hidden' },
  dropItem: { paddingHorizontal: S.md, paddingVertical: S.md, borderBottomWidth: 1, borderBottomColor: C.border },
  dropItemActive: { backgroundColor: C.primaryLight },
  dropText: { fontSize: 15, color: C.text, textTransform: 'capitalize' },
  dropTextActive: { color: C.primary, fontWeight: '600' },
  iosDoneRow: { borderTopWidth: 1, borderTopColor: C.border, backgroundColor: C.card, alignItems: 'flex-end', paddingHorizontal: S.lg, paddingVertical: S.sm },
  iosDoneBtn: { paddingVertical: S.xs },
  iosDoneText: { fontSize: 16, color: C.primary, fontWeight: '600' },
})