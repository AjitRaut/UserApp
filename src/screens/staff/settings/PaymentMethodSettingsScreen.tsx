import React, { useEffect, useState, useCallback } from 'react'
import { View, Text, FlatList, TouchableOpacity, Modal, TextInput, ScrollView, StyleSheet, SafeAreaView, Alert, ActivityIndicator, Switch, KeyboardAvoidingView, Platform } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator'
import { masterdataApi } from '../../../services/api/masterdata'
import type { PaymentMethod } from '../../../services/api/masterdata'
import Ionicons from '@react-native-vector-icons/ionicons'
import { APP_ICONS } from '../../../constants/icons'

type Nav = NativeStackNavigationProp<StaffStackParamList>
const C = { primary: '#4F46E5', text: '#111827', textSecondary: '#6B7280', border: '#E5E7EB', background: '#F9FAFB', card: '#FFFFFF', error: '#EF4444', success: '#10B981' }
const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20 }
type Form = { name: string; description: string; isActive: boolean }
const EMPTY: Form = { name: '', description: '', isActive: true }

export function PaymentMethodSettingsScreen() {
  const navigation = useNavigation<Nav>()
  const [items, setItems] = useState<PaymentMethod[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<PaymentMethod | null>(null)
  const [form, setForm] = useState<Form>(EMPTY)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try { setLoading(true); setItems(await masterdataApi.getAllPaymentMethods()) }
    catch (e: any) { Alert.alert('Error', e?.message ?? 'Failed') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => { setEditing(null); setForm(EMPTY); setModal(true) }} style={{ marginRight: S.lg }}>
          <Ionicons name={APP_ICONS.add} size={26} color={C.primary} />
        </TouchableOpacity>
      )
    })
  }, [navigation])

  const save = async () => {
    if (!form.name.trim()) { Alert.alert('Validation', 'Name required'); return }
    try {
      setSaving(true)
      const p = { name: form.name.trim(), description: form.description.trim() || undefined, isActive: form.isActive }
      editing ? await masterdataApi.updatePaymentMethod(editing.id, p) : await masterdataApi.createPaymentMethod(p)
      setModal(false); load()
    } catch (e: any) { Alert.alert('Error', e?.message ?? 'Failed') }
    finally { setSaving(false) }
  }

  const del = (item: PaymentMethod) => Alert.alert('Delete', `Delete "${item.name}"?`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => { await masterdataApi.deletePaymentMethod(item.id); load() } },
  ])

  return (
    <SafeAreaView style={st.safe}>
      {loading ? <View style={st.center}><ActivityIndicator size="large" color={C.primary} /></View> : (
        <FlatList data={items} keyExtractor={i => String(i.id)} contentContainerStyle={st.list}
          ListEmptyComponent={<View style={st.center}><Text style={{ color: C.textSecondary }}>No payment methods yet</Text></View>}
          renderItem={({ item }) => (
            <View style={st.card}>
              <View style={{ flex: 1 }}>
                <Text style={st.title}>{item.name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.xs, marginTop: 2 }}>
                  <View style={[st.badge, { backgroundColor: item.isActive ? '#D1FAE5' : '#F3F4F6' }]}>
                    <Text style={[st.badgeText, { color: item.isActive ? C.success : C.textSecondary }]}>{item.isActive ? 'Active' : 'Inactive'}</Text>
                  </View>
                  {(item as any).description ? <Text style={st.sub} numberOfLines={1}>{(item as any).description}</Text> : null}
                </View>
              </View>
              <TouchableOpacity onPress={() => { setEditing(item); setForm({ name: item.name, description: (item as any).description ?? '', isActive: item.isActive ?? true }); setModal(true) }} style={st.btn}>
                <Ionicons name={APP_ICONS.edit} size={20} color={C.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => del(item)} style={st.btn}>
                <Ionicons name={APP_ICONS.trash} size={20} color={C.error} />
              </TouchableOpacity>
            </View>
          )}
        />
      )}
      <Modal visible={modal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: C.card }}>
          <View style={st.mh}>
            <TouchableOpacity onPress={() => setModal(false)}>
              <Ionicons name={APP_ICONS.close} size={24} color={C.textSecondary} />
            </TouchableOpacity>
            <Text style={st.mt}>{editing ? 'Edit Payment Method' : 'Add Payment Method'}</Text>
            <TouchableOpacity onPress={save} disabled={saving}>
              {saving ? <ActivityIndicator size="small" color={C.primary} /> : <Text style={{ color: C.primary, fontSize: 15, fontWeight: '600' }}>Save</Text>}
            </TouchableOpacity>
          </View>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView style={{ padding: S.lg }} keyboardShouldPersistTaps="handled">
              <Text style={st.lbl}>Name *</Text>
              <TextInput style={st.inp} value={form.name} onChangeText={v => setForm(f => ({ ...f, name: v }))} placeholder="e.g. UPI, Cash, Card" placeholderTextColor={C.textSecondary} />
              <Text style={st.lbl}>Description</Text>
              <TextInput style={[st.inp, { minHeight: 72, textAlignVertical: 'top' }]} value={form.description} onChangeText={v => setForm(f => ({ ...f, description: v }))} placeholder="Optional description" placeholderTextColor={C.textSecondary} multiline />
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: S.lg }}>
                <Text style={st.lbl}>Active</Text>
                <Switch value={form.isActive} onValueChange={v => setForm(f => ({ ...f, isActive: v }))} trackColor={{ true: C.primary }} />
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  )
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background }, center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: S.xl },
  list: { padding: S.lg, flexGrow: 1 },
  card: { backgroundColor: C.card, borderRadius: 12, padding: S.lg, marginBottom: S.sm, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1 },
  title: { fontSize: 15, fontWeight: '600', color: C.text }, sub: { fontSize: 12, color: C.textSecondary, flexShrink: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  btn: { padding: S.xs }, mh: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.lg, paddingVertical: S.md, borderBottomWidth: 1, borderBottomColor: C.border },
  mt: { fontSize: 16, fontWeight: '600', color: C.text }, lbl: { fontSize: 13, fontWeight: '500', color: C.text, marginBottom: S.xs, marginTop: S.md },
  inp: { borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: S.md, paddingVertical: S.sm + 2, fontSize: 15, color: C.text, backgroundColor: C.card },
})