import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Image } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { useFileUpload } from '@/hooks/useFileUpload';
import { useAuth } from '@/hooks/useAuth';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { authApi } from '@/services/api/auth';

export function StaffProfileScreen() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editModal, setEditModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    phone: '',
  });

  const photoUpload = useFileUpload();
  const { logout } = useAuth(); // ✅ added

  const fetchProfile = async () => {
    try {
      const res = await authApi.getProfile();
      setProfile(res.data);
    } catch (err) {
      console.error('Profile fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  // ✅ derived values
  const fullName = `${profile?.firstName ?? ''} ${profile?.middleName ?? ''} ${profile?.lastName ?? ''}`.trim();

  const fields = [
    { label: 'Full Name', value: fullName || '—' },
    { label: 'Email', value: profile?.email ?? '—' },
    { label: 'Phone', value: profile?.phone ?? '—' },
    {
      label: 'Role',
      value:
        profile?.type === 'admin'
          ? 'Administrator'
          : 'Staff Member',
    },
    { label: 'Status', value: profile?.status ?? '—' },
  ];

  const openEdit = () => {
    setForm({
      firstName: profile?.firstName ?? '',
      middleName: profile?.middleName ?? '',
      lastName: profile?.lastName ?? '',
      phone: profile?.phone ?? '',
    });
    setEditModal(true);
  };

  const handlePickPhoto = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
    });

    const asset = result.assets?.[0];
    if (!asset?.uri) return;

    const remote = await photoUpload.uploadFile(
      asset.uri,
      'photos',
      undefined,
      asset.type ?? 'image/jpeg',
    );
    if (!remote) return;

    try {
      await authApi.updateProfile({ profilePicture: remote });
      fetchProfile();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to update photo');
    }
  };

  const handleSave = async () => {
    if (!form.firstName.trim()) {
      Alert.alert('Validation', 'First name is required');
      return;
    }
    if (!form.lastName.trim()) {
      Alert.alert('Validation', 'Last name is required');
      return;
    }

    try {
      setSaving(true);

      await authApi.updateProfile({
        firstName: form.firstName.trim(),
        middleName: form.middleName.trim() || undefined,
        lastName: form.lastName.trim(),
        phone: form.phone.trim() || undefined,
      });

      fetchProfile();
      setEditModal(false);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.avatarSection}>
          <TouchableOpacity
            style={styles.avatarWrap}
            onPress={handlePickPhoto}
            disabled={photoUpload.uploading}
          >
            {profile?.profilePicture ? (
              <Image
                source={{ uri: profile.profilePicture }}
                style={styles.avatarImg}
              />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {fullName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            <View style={styles.avatarEditIcon}>
              {photoUpload.uploading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={{ fontSize: 12 }}>✏️</Text>
              )}
            </View>
          </TouchableOpacity>

          <Text style={typography.h2}>{fullName}</Text>

          <View
            style={[
              styles.badge,
              {
                backgroundColor:
                  profile?.type === 'admin' ? '#FFF7ED' : '#EEF2FF',
              },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                {
                  color:
                    profile?.type === 'admin'
                      ? colors.warning
                      : colors.primary,
                },
              ]}
            >
              {profile?.type === 'admin'
                ? 'Administrator'
                : 'Staff Member'}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          {fields.map((f, i) => (
            <View
              key={f.label}
              style={[
                styles.row,
                i < fields.length - 1 && styles.rowBorder,
              ]}
            >
              <Text style={styles.rowLabel}>{f.label}</Text>
              <Text style={styles.rowValue}>{f.value}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity style={styles.editBtn} onPress={openEdit}>
          <Text style={styles.editBtnText}>Edit Profile</Text>
        </TouchableOpacity>

        {/* ✅ Logout button added */}
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>🚪 Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={editModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEditModal(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setEditModal(false)}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>

            <Text style={styles.modalTitle}>Edit Profile</Text>

            <TouchableOpacity onPress={handleSave} disabled={saving}>
              {saving ? (
                <ActivityIndicator size="small" color={colors.primary} />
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
              style={{ padding: spacing.lg }}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.fieldLabel}>First Name *</Text>
              <TextInput
                style={styles.input}
                value={form.firstName}
                onChangeText={v =>
                  setForm(f => ({ ...f, firstName: v }))
                }
                placeholder="First name"
                placeholderTextColor={colors.textSecondary}
              />

              <Text style={styles.fieldLabel}>Middle Name</Text>
              <TextInput
                style={styles.input}
                value={form.middleName}
                onChangeText={v =>
                  setForm(f => ({ ...f, middleName: v }))
                }
                placeholder="Middle name"
                placeholderTextColor={colors.textSecondary}
              />

              <Text style={styles.fieldLabel}>Last Name *</Text>
              <TextInput
                style={styles.input}
                value={form.lastName}
                onChangeText={v =>
                  setForm(f => ({ ...f, lastName: v }))
                }
                placeholder="Last name"
                placeholderTextColor={colors.textSecondary}
              />

              <Text style={styles.fieldLabel}>Phone</Text>
              <TextInput
                style={styles.input}
                value={form.phone}
                onChangeText={v => {
                  const c = v.replace(/[^0-9]/g, '');
                  if (c.length <= 10)
                    setForm(f => ({ ...f, phone: c }));
                }}
                placeholder="Phone number"
                placeholderTextColor={colors.textSecondary}
                keyboardType="phone-pad"
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.xl, paddingBottom: 40 },
  avatarSection: { alignItems: 'center', marginBottom: spacing.xl },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  avatarText: { color: colors.white, fontWeight: '700', fontSize: 32 },
  badge: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: { fontSize: 12, fontWeight: '600' },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLabel: { fontSize: 14, color: colors.textSecondary },
  avatarWrap: { position: 'relative', marginBottom: spacing.md },
  avatarImg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: colors.border,
  },
  avatarEditIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  rowValue: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
    maxWidth: '60%',
    textAlign: 'right',
  },
  editBtn: {
    marginTop: spacing.lg,
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: 12,
  },
  editBtnText: { fontSize: 15, color: colors.white, fontWeight: '600' },
  logoutBtn: {
    marginTop: spacing.md,
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.errorLight,
    borderRadius: 12,
  },
  logoutText: { fontSize: 15, color: colors.error, fontWeight: '600' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalCancel: { fontSize: 15, color: colors.textSecondary },
  modalTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  modalSave: { fontSize: 15, color: colors.primary, fontWeight: '600' },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.text,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.white,
  },
});
