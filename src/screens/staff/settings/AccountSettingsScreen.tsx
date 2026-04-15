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
import type { Account } from '../../../services/api/masterdata';
import Ionicons from '@react-native-vector-icons/ionicons';
import { APP_ICONS } from '@/constants/icons';

type Nav = NativeStackNavigationProp<StaffStackParamList>;
const C = {
  primary: '#4F46E5',
  text: '#111827',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  background: '#F9FAFB',
  card: '#FFFFFF',
  error: '#EF4444',
};
const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20 };
type Form = {
  name: string;
  type: string;
  balance: string;
};
const EMPTY: Form = {
  name: '',
  type: 'bank',
  balance: '0',
};
const TYPES = ['bank', 'cash', 'wallet', 'other'];

export function AccountSettingsScreen() {
  const navigation = useNavigation<Nav>();
  const [items, setItems] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setItems(await masterdataApi.getAllAccounts());
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => {
            setEditing(null);
            setForm(EMPTY);
            setModal(true);
          }}
          style={{ marginRight: S.lg }}
        >
          <Ionicons name={APP_ICONS.add} size={26} color={C.primary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const save = async () => {
    if (!form.name.trim()) {
      Alert.alert('Validation', 'Name required');
      return;
    }
    try {
      console.log(form.balance)
      setSaving(true);
      const p = {
        name: form.name.trim(),
        type: form.type,
        balance: Number(form.balance) || 0,
      };
      editing
        ? await masterdataApi.updateAccount(editing.id, p)
        : await masterdataApi.createAccount(p);
      setModal(false);
      load();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed');
    } finally {
      setSaving(false);
    }
  };

  const del = (item: Account) =>
    Alert.alert('Delete Account', `Delete "${item.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await masterdataApi.deleteAccount(item.id);
          load();
        },
      },
    ]);

  return (
    <SafeAreaView style={st.safe}>
      {loading ? (
        <View style={st.center}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={i => String(i.id)}
          contentContainerStyle={st.list}
          ListEmptyComponent={
            <View style={st.center}>
              <Text style={{ color: C.textSecondary }}>No accounts yet</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={st.card}>
              <View style={{ flex: 1 }}>
                <Text style={st.title}>{item.name}</Text>
                <Text style={st.sub}>
                  {item.type} · ₹{(item.balance ?? 0).toLocaleString('en-IN')}
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => {
                  setEditing(item);
                  setForm({
                    name: item.name,
                    type: (item as any).type ?? 'bank',
                    balance: String((item as any).balance ?? 0),
                  });
                  setModal(true);
                }}
                style={st.btn}
              >
                <Ionicons name={APP_ICONS.edit} size={18} color={C.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => del(item)}
                style={st.btn}
              >
                <Ionicons name={APP_ICONS.trash} size={18} color={C.error} />
              </TouchableOpacity>
            </View>
          )}
        />
      )}
      <Modal
        visible={modal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: C.card }}>
          <View style={st.mh}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setModal(false)}
            >
              <Text style={{ color: C.textSecondary, fontSize: 15 }}>
                Cancel
              </Text>
            </TouchableOpacity>
            <Text style={st.mt}>
              {editing ? 'Edit Account' : 'Add Account'}
            </Text>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={save}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color={C.primary} />
              ) : (
                <Text
                  style={{ color: C.primary, fontSize: 15, fontWeight: '600' }}
                >
                  Save
                </Text>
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
              {[
                ['Name *', 'name', 'default'],
                ['Balance', 'balance', 'numeric'],
              ].map(([lbl, key, kb]) => (
                <View key={key}>
                  <Text style={st.lbl}>{lbl}</Text>
                  <TextInput
                    style={st.inp}
                    value={(form as any)[key]}
                    onChangeText={v => setForm(f => ({ ...f, [key]: v }))}
                    placeholder={lbl}
                    placeholderTextColor={C.textSecondary}
                    keyboardType={kb as any}
                  />
                </View>
              ))}
              <Text style={st.lbl}>Type</Text>
              <View
                style={{ flexDirection: 'row', gap: S.sm, marginTop: S.xs }}
              >
                {TYPES.map(t => (
                  <TouchableOpacity
                    activeOpacity={0.9}
                    key={t}
                    onPress={() => setForm(f => ({ ...f, type: t }))}
                    style={[
                      st.typeBtn,
                      form.type === t && {
                        backgroundColor: C.primary,
                        borderColor: C.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        { fontSize: 13, color: C.textSecondary },
                        form.type === t && { color: '#fff', fontWeight: '700' },
                      ]}
                    >
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: S.xl,
  },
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
  title: { fontSize: 15, fontWeight: '600', color: C.text },
  sub: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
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
  lbl: {
    fontSize: 13,
    fontWeight: '500',
    color: C.text,
    marginBottom: S.xs,
    marginTop: S.md,
  },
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
  typeBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    paddingVertical: S.sm,
    alignItems: 'center',
  },
});
