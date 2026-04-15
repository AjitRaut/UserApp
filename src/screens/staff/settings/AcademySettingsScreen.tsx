import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { settingsApi } from '../../../services/api/settings';
import { useFileUpload } from '@/hooks/useFileUpload';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { getApiError } from '@/utils/apiError';
import Ionicons from '@react-native-vector-icons/ionicons';
import { APP_ICONS } from '@/constants/icons';

const C = colors;
const S = spacing;

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function Section({
  title,
  children,
  onEdit,
}: {
  title: string;
  children: React.ReactNode;
  onEdit?: () => void;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {onEdit && (
          <TouchableOpacity onPress={onEdit} activeOpacity={0.8}>
            <Text style={styles.editBtnText}>Edit</Text>
          </TouchableOpacity>
        )}
      </View>
      {children}
    </View>
  );
}

type EditType = 'basic' | 'address' | 'invoice' | null;

export function AcademySettingsScreen() {
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editType, setEditType] = useState<EditType>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const logoUpload = useFileUpload();
  const bannerUpload = useFileUpload();

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await settingsApi.getSettings();
      setSettings(data ?? {});
    } catch (e) {
      Alert.alert('Error', getApiError(e, 'Failed to load settings'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = (type: EditType) => {
    if (!settings) return;
    setForm({
      name: settings.name ?? '',
      email: settings.email ?? '',
      phone: settings.phone ?? '',
      website: settings.website ?? '',
      establishedYear: settings.establishedYear ?? '',
      studentCapacity: String(settings.studentCapacity ?? ''),
      registrationId: settings.registrationId ?? '',
      address_line1: settings.address_line1 ?? '',
      address_line2: settings.address_line2 ?? '',
      address_city: settings.address_city ?? '',
      address_district: settings.address_district ?? '',
      address_state: settings.address_state ?? '',
      address_country: settings.address_country ?? '',
      address_pincode: settings.address_pincode ?? '',
      settings_invoicePrefix: settings.settings_invoicePrefix ?? '',
      settings_invoiceStarting: String(settings.settings_invoiceStarting ?? ''),
    });
    setEditType(type);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await settingsApi.updateSettings(form);
      setEditType(null);
      load();
    } catch (e) {
      Alert.alert('Error', getApiError(e, 'Failed to save settings'));
    } finally {
      setSaving(false);
    }
  };

  const handlePickImage = async (field: 'logoUrl' | 'bannerUrl') => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
    });
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    const uploader = field === 'logoUrl' ? logoUpload : bannerUpload;
    const remote = await uploader.uploadFile(
      asset.uri,
      'photos',
      undefined,
      asset.type ?? 'image/jpeg',
    );
    if (!remote) return;
    try {
      await settingsApi.updateSettings({ [field]: remote });
      load();
    } catch (e) {
      Alert.alert('Error', getApiError(e, 'Failed to update image'));
    }
  };

  const f = (key: string) => (v: string) =>
    setForm(prev => ({ ...prev, [key]: v }));

  const renderEditFields = () => {
    if (editType === 'basic')
      return (
        <>
          <Field label="Academy Name" value={form.name} onChange={f('name')} />
          <Field
            label="Email"
            value={form.email}
            onChange={f('email')}
            keyboardType="email-address"
          />
          <Field
            label="Phone"
            value={form.phone}
            onChange={f('phone')}
            keyboardType="phone-pad"
          />
          <Field label="Website" value={form.website} onChange={f('website')} />
          <Field
            label="Established Year"
            value={form.establishedYear}
            onChange={f('establishedYear')}
            keyboardType="numeric"
          />
          <Field
            label="Student Capacity"
            value={form.studentCapacity}
            onChange={f('studentCapacity')}
            keyboardType="numeric"
          />
          <Field
            label="Registration ID"
            value={form.registrationId}
            onChange={f('registrationId')}
          />
        </>
      );
    if (editType === 'address')
      return (
        <>
          <Field
            label="Line 1"
            value={form.address_line1}
            onChange={f('address_line1')}
          />
          <Field
            label="Line 2"
            value={form.address_line2}
            onChange={f('address_line2')}
          />
          <Field
            label="City"
            value={form.address_city}
            onChange={f('address_city')}
          />
          <Field
            label="District"
            value={form.address_district}
            onChange={f('address_district')}
          />
          <Field
            label="State"
            value={form.address_state}
            onChange={f('address_state')}
          />
          <Field
            label="Country"
            value={form.address_country}
            onChange={f('address_country')}
          />
          <Field
            label="Pincode"
            value={form.address_pincode}
            onChange={f('address_pincode')}
            keyboardType="numeric"
          />
        </>
      );
    if (editType === 'invoice')
      return (
        <>
          <Field
            label="Invoice Prefix"
            value={form.settings_invoicePrefix}
            onChange={f('settings_invoicePrefix')}
          />
          <Field
            label="Invoice Starting No."
            value={form.settings_invoiceStarting}
            onChange={f('settings_invoiceStarting')}
            keyboardType="numeric"
          />
        </>
      );
    return null;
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
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Banner + Logo */}
        <View style={styles.mediaSection}>
          <TouchableOpacity
            style={styles.bannerWrap}
            onPress={() => handlePickImage('bannerUrl')}
            activeOpacity={0.85}
          >
            {settings?.bannerUrl ? (
              <Image
                source={{ uri: settings.bannerUrl }}
                style={styles.bannerImg}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.bannerPlaceholder}>
                <Ionicons
                  name={APP_ICONS.image}
                  size={28}
                  color={C.textSecondary}
                />
                <Text style={styles.mediaPlaceholderText}>
                  Tap to set Banner
                </Text>
              </View>
            )}
            {bannerUpload.uploading && (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator color={C.white} />
              </View>
            )}
            <View style={styles.mediaEditBadge}>
              <Ionicons name={APP_ICONS.camera} size={13} color={C.white} />
              <Text style={styles.mediaEditBadgeText}> Banner</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.logoRow}>
            <TouchableOpacity
              style={styles.logoWrap}
              onPress={() => handlePickImage('logoUrl')}
              activeOpacity={0.85}
            >
              {settings?.logoUrl ? (
                <Image
                  source={{ uri: settings.logoUrl }}
                  style={styles.logoImg}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.logoPlaceholder}>
                  <Ionicons
                    name={APP_ICONS.business}
                    size={28}
                    color={C.textSecondary}
                  />
                </View>
              )}
              {logoUpload.uploading ? (
                <View style={styles.logoEditIcon}>
                  <ActivityIndicator size="small" color={C.white} />
                </View>
              ) : (
                <View style={styles.logoEditIcon}>
                  <Ionicons name={APP_ICONS.camera} size={10} color={C.white} />
                </View>
              )}
            </TouchableOpacity>
            <Text style={styles.logoLabel}>Logo</Text>
          </View>
        </View>

        {/* Basic Info */}
        <Section title="Academy Info" onEdit={() => openEdit('basic')}>
          <InfoRow label="Name" value={settings?.name} />
          <InfoRow label="Email" value={settings?.email} />
          <InfoRow label="Phone" value={settings?.phone} />
          <InfoRow label="Website" value={settings?.website} />
          <InfoRow label="Est. Year" value={settings?.establishedYear} />
          <InfoRow
            label="Capacity"
            value={
              settings?.studentCapacity
                ? String(settings.studentCapacity)
                : null
            }
          />
          <InfoRow label="Reg. ID" value={settings?.registrationId} />
        </Section>

        {/* Address */}
        <Section title="Address" onEdit={() => openEdit('address')}>
          <InfoRow label="Line 1" value={settings?.address_line1} />
          <InfoRow label="Line 2" value={settings?.address_line2} />
          <InfoRow label="City" value={settings?.address_city} />
          <InfoRow label="District" value={settings?.address_district} />
          <InfoRow label="State" value={settings?.address_state} />
          <InfoRow label="Country" value={settings?.address_country} />
          <InfoRow label="Pincode" value={settings?.address_pincode} />
        </Section>

        {/* Invoice */}
        <Section title="Invoice Settings" onEdit={() => openEdit('invoice')}>
          <InfoRow label="Prefix" value={settings?.settings_invoicePrefix} />
          <InfoRow
            label="Starting No."
            value={
              settings?.settings_invoiceStarting
                ? String(settings.settings_invoiceStarting)
                : null
            }
          />
        </Section>
      </ScrollView>

      {/* Edit Modal */}
      <Modal
        visible={editType !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEditType(null)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: C.white }}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setEditType(null)}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {editType === 'basic'
                ? 'Edit Academy Info'
                : editType === 'address'
                ? 'Edit Address'
                : 'Edit Invoice Settings'}
            </Text>
            <TouchableOpacity onPress={handleSave} disabled={saving}>
              {saving ? (
                <ActivityIndicator size="small" color={C.primary} />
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
              style={{ padding: S.lg }}
              keyboardShouldPersistTaps="handled"
            >
              {renderEditFields()}
              <View style={{ height: 40 }} />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function Field({
  label,
  value,
  onChange,
  keyboardType,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  keyboardType?: any;
}) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        placeholder={label}
        placeholderTextColor={colors.textSecondary}
        keyboardType={keyboardType ?? 'default'}
        autoCapitalize="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  scroll: { paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  mediaSection: {
    backgroundColor: C.white,
    marginBottom: S.sm,
    alignItems: 'center',
    paddingBottom: S.md,
  },
  bannerWrap: { width: '100%', height: 140, position: 'relative' },
  bannerImg: { width: '100%', height: 140 },
  bannerPlaceholder: {
    width: '100%',
    height: 140,
    backgroundColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  mediaPlaceholderText: { fontSize: 13, color: C.textSecondary },
  uploadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaEditBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    flexDirection: 'row',
    alignItems: 'center',
  },
  mediaEditBadgeText: { fontSize: 11, color: C.white, fontWeight: '600' },

  logoRow: {
    marginTop: -28,
    alignItems: 'center',
    gap: 4,
  },
  logoWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    position: 'relative',
    borderWidth: 3,
    borderColor: C.white,
  },
  logoImg: { width: 66, height: 66, borderRadius: 33 },
  logoPlaceholder: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoEditIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: C.white,
  },
  logoLabel: {
    fontSize: 11,
    color: C.textSecondary,
    fontWeight: '500',
    marginTop: 2,
  },

  section: {
    backgroundColor: C.white,
    marginHorizontal: S.lg,
    marginTop: S.sm,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: S.lg,
    paddingVertical: S.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: C.primary,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  editBtnText: { fontSize: 13, color: C.primary, fontWeight: '600' },
  infoRow: {
    flexDirection: 'row',
    paddingHorizontal: S.lg,
    paddingVertical: S.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoLabel: { width: 90, fontSize: 13, color: C.textSecondary },
  infoValue: { flex: 1, fontSize: 13, color: C.text, fontWeight: '500' },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: S.lg,
    paddingVertical: S.md,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  modalCancel: { fontSize: 15, color: C.textSecondary },
  modalTitle: { fontSize: 16, fontWeight: '600', color: C.text },
  modalSave: { fontSize: 15, color: C.primary, fontWeight: '600' },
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
});
