import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import { settingsApi } from '../../../services/api/settings';
import { APP_ICONS } from '@/constants/icons';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { getApiError } from '@/utils/apiError';

const C = colors;
const S = spacing;

type StorageDriver = 'local' | 's3';

export function StorageSettingsScreen() {
  const [driver, setDriver] = useState<StorageDriver>('local');
  const [bucketName, setBucketName] = useState('');
  const [region, setRegion] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [secretVisible, setSecretVisible] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const data = await settingsApi.getSettings();
      setDriver((data?.settings_storageDriver ?? 'local') as StorageDriver);
      setBucketName(data?.settings_storage_bucketName ?? '');
      setRegion(data?.settings_storage_region ?? '');
      setAccessKey(data?.settings_storage_accessKey ?? '');
      setSecretKey(data?.settings_storage_secretKey ?? '');
    } catch (e) {
      Alert.alert('Error', getApiError(e, 'Failed to load settings'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload: Record<string, string> = { settings_storageDriver: driver };
      if (driver === 's3') {
        payload.settings_storage_bucketName = bucketName;
        payload.settings_storage_region = region;
        payload.settings_storage_accessKey = accessKey;
        payload.settings_storage_secretKey = secretKey;
      }
      await settingsApi.updateSettings(payload);
      Alert.alert('Saved', 'Storage settings updated.');
    } catch (e) {
      Alert.alert('Error', getApiError(e, 'Failed to save settings'));
    } finally {
      setSaving(false);
    }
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
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerSection}>
            <Text style={styles.headerTitle}>File Storage</Text>
            <Text style={styles.headerSubtitle}>
              Choose where uploaded files are stored — on this server or in AWS S3.
            </Text>
          </View>

          <View style={styles.optionsRow}>
            <OptionCard
              label="Local / Server"
              desc="Files are stored on this server's disk. No external services needed."
              icon={APP_ICONS.terminal}
              active={driver === 'local'}
              onPress={() => setDriver('local')}
            />
            <OptionCard
              label="AWS S3"
              desc="Files are uploaded to an S3 bucket. Requires AWS credentials."
              icon={APP_ICONS.cloud}
              active={driver === 's3'}
              onPress={() => setDriver('s3')}
            />
          </View>

          {driver === 's3' && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>S3 Configuration</Text>
              </View>
              <View style={styles.sectionBody}>
                <Field label="Bucket Name" value={bucketName} onChange={setBucketName} />
                <Field
                  label="Region"
                  value={region}
                  onChange={setRegion}
                  placeholder="e.g. ap-south-1"
                />
                <Field label="Access Key ID" value={accessKey} onChange={setAccessKey} />
                <View style={{ marginBottom: S.md }}>
                  <Text style={styles.fieldLabel}>Secret Access Key</Text>
                  <View style={styles.secretWrap}>
                    <TextInput
                      style={styles.secretInput}
                      value={secretKey}
                      onChangeText={setSecretKey}
                      placeholder="Secret key"
                      placeholderTextColor={C.textSecondary}
                      secureTextEntry={!secretVisible}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity
                      onPress={() => setSecretVisible(v => !v)}
                      style={styles.eyeBtn}
                    >
                      <Ionicons
                        name={secretVisible ? APP_ICONS.eye : APP_ICONS.eyeOff}
                        size={18}
                        color={C.textSecondary}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>
          )}

          <View style={{ height: 16 }} />

          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.7 }]}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.85}
          >
            {saving ? (
              <ActivityIndicator color={C.white} size="small" />
            ) : (
              <Text style={styles.saveBtnText}>Save</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function OptionCard({
  label,
  desc,
  icon,
  active,
  onPress,
}: {
  label: string;
  desc: string;
  icon: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.optionCard, active && styles.optionCardActive]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.optionTop}>
        <View style={[styles.radio, active && styles.radioActive]}>
          {active && <View style={styles.radioDot} />}
        </View>
        <Ionicons
          name={icon as any}
          size={16}
          color={active ? C.primary : C.textSecondary}
          style={{ marginLeft: 6 }}
        />
        <Text style={[styles.optionTitle, active && styles.optionTitleActive]}>
          {label}
        </Text>
      </View>
      <Text style={styles.optionDesc}>{desc}</Text>
    </TouchableOpacity>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder ?? label}
        placeholderTextColor={colors.textSecondary}
        autoCapitalize="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  scroll: { padding: S.lg, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  headerSection: { marginBottom: S.lg },
  headerTitle: { fontSize: 20, fontWeight: '700', color: C.text, marginBottom: 4 },
  headerSubtitle: { fontSize: 13, color: C.textSecondary, lineHeight: 18 },

  optionsRow: { flexDirection: 'row', gap: S.sm, marginBottom: S.lg },
  optionCard: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: C.border,
    borderRadius: 12,
    padding: S.md,
    backgroundColor: C.white,
  },
  optionCardActive: {
    borderColor: C.primary,
    backgroundColor: '#EEF4FF',
  },
  optionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: S.xs,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: C.primary },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.primary,
  },
  optionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: C.textSecondary,
    marginLeft: 4,
  },
  optionTitleActive: { color: C.primary },
  optionDesc: { fontSize: 11, color: C.textSecondary, lineHeight: 16 },

  section: {
    backgroundColor: C.white,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  sectionHeader: {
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
  sectionBody: { padding: S.lg, paddingBottom: S.sm },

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
  secretWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    backgroundColor: C.white,
    paddingRight: S.sm,
  },
  secretInput: {
    flex: 1,
    paddingHorizontal: S.md,
    paddingVertical: S.sm + 2,
    fontSize: 15,
    color: C.text,
  },
  eyeBtn: { padding: S.xs },

  saveBtn: {
    backgroundColor: C.primary,
    borderRadius: 12,
    paddingVertical: S.md,
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 15, fontWeight: '600', color: C.white },
});