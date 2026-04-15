import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SectionList,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator';
import { roleApi } from '../../../services/api/role';
import type { Permission } from '../../../services/api/role';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';

type Nav = NativeStackNavigationProp<StaffStackParamList>;
type RouteT = RouteProp<StaffStackParamList, 'RoleDetail'>;
const C = colors;
const S = spacing;

export function RoleDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteT>();
  const roleId = route.params?.roleId;

  const [name, setName] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<Set<string>>(new Set());
  const [groupedPerms, setGroupedPerms] = useState<
    { title: string; data: Permission[] }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const res = await roleApi.getPermissions();

      // ✅ Transform API response → UI format
      const formatted: Permission[] = res.flatMap((module: any) =>
        module.actions.map((a: any) => ({
          key: a.action, // ✅ required
          label: a.name, // ✅ required
          group: module.name, // ✅ required
        })),
      );

      // ✅ Group properly
      const groups: Record<string, Permission[]> = {};
      formatted.forEach(p => {
        if (!groups[p.group]) groups[p.group] = [];
        groups[p.group].push(p);
      });

      setGroupedPerms(
        Object.entries(groups).map(([title, data]) => ({
          title,
          data,
        })),
      );

      // ✅ Load role (edit mode)
      if (roleId) {
        const role = await roleApi.getRoleById(roleId);

        setName(role.name ?? '');
        setSelectedPerms(new Set(role.permissions ?? []));

        navigation.setOptions({ title: 'Edit Role' });
      } else {
        navigation.setOptions({ title: 'Create Role' });
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [roleId, navigation]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (roleId) {
      navigation.setOptions({
        headerRight: () => (
          <TouchableOpacity
            onPress={handleDelete}
            style={{ marginRight: S.sm }}
          >
            <Text style={{ fontSize: 15, color: C.error }}>Delete</Text>
          </TouchableOpacity>
        ),
      });
    }
  }, [roleId, navigation]);

  const togglePerm = (key: string) => {
    setSelectedPerms(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Validation', 'Role name is required');
      return;
    }
    try {
      setSaving(true);
      const payload = { name: name.trim(), permissions: [...selectedPerms] };
      if (roleId) {
        await roleApi.updateRole(roleId, payload);
      } else {
        await roleApi.createRole(payload);
      }
      navigation.goBack();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Role', 'Are you sure you want to delete this role?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await roleApi.deleteRole(roleId!);
            navigation.goBack();
          } catch (e: any) {
            Alert.alert('Error', e?.message ?? 'Failed to delete');
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SectionList
          sections={groupedPerms}
          keyExtractor={item => item.key}
          contentContainerStyle={{ paddingBottom: 100 }}
          ListHeaderComponent={
            <View style={styles.nameSection}>
              <Text style={styles.fieldLabel}>Role Name *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Manager, Receptionist"
                placeholderTextColor={C.textSecondary}
              />
              <Text style={styles.permHeading}>
                Permissions ({selectedPerms.size} selected)
              </Text>
            </View>
          }
          renderSectionHeader={({ section }) => (
            <View style={styles.groupHeader}>
              <Text style={styles.groupTitle}>{section.title}</Text>
            </View>
          )}
          renderItem={({ item }) => {
            const checked = selectedPerms.has(item.key);
            return (
              <TouchableOpacity
                style={styles.permRow}
                onPress={() => togglePerm(item.key)}
                activeOpacity={0.7}
              >
                <View
                  style={[styles.checkbox, checked && styles.checkboxChecked]}
                >
                  {checked && <Text style={styles.checkmark}>✓</Text>}
                </View>
                <Text style={styles.permLabel}>
                  {(item as any).label ?? item.key}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.saveBtn}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.8}
        >
          {saving ? (
            <ActivityIndicator size="small" color={C.white} />
          ) : (
            <Text style={styles.saveBtnText}>Save Role</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  nameSection: { padding: S.lg },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: C.text,
    marginBottom: S.xs,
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
  permHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: C.text,
    marginTop: S.xl,
  },
  groupHeader: {
    backgroundColor: C.background,
    paddingHorizontal: S.lg,
    paddingVertical: S.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  groupTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: C.primary,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.white,
    paddingHorizontal: S.lg,
    paddingVertical: S.sm + 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: C.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: S.md,
  },
  checkboxChecked: { backgroundColor: C.primary, borderColor: C.primary },
  checkmark: { color: C.white, fontSize: 13, fontWeight: '700' },
  permLabel: { fontSize: 14, color: C.text },
  footer: {
    padding: S.lg,
    backgroundColor: C.white,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  saveBtn: {
    backgroundColor: C.primary,
    borderRadius: 12,
    paddingVertical: S.md,
    alignItems: 'center',
  },
  saveBtnText: { color: C.white, fontSize: 15, fontWeight: '700' },
});
