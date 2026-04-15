import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { masterdataApi } from '../../../services/api/masterdata';
import type {
  Batch,
  Course,
  Document,
  Fee,
} from '../../../services/api/masterdata';
import { studentApi } from '../../../services/api/student';
import { pick, types, errorCodes } from '@react-native-documents/picker';
import { useFileUpload } from '@/hooks/useFileUpload';
import { Building, Floor, hostelApi, Room } from '@/services/api';
import SignatureCanvas from 'react-native-signature-canvas';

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
};
const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

const GENDER_OPTIONS = ['male', 'female', 'other'] as const;

type DateField = 'dob' | 'enrollmentDate' | 'nextDueDate' | null;

interface DocumentFile {
  name: string;
  uri: string;
  type: string;
  size?: number;
}

interface FormState {
  rollNo: string;
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  state: string;
  city: string;
  country: string;
  gender: string;
  dob: Date | null;
  photoUri: string;
  guardianName: string;
  guardianRelation: string;
  guardianPhone: string;
  guardianEmail: string;
  courseIds: number[];
  batchIds: number[];
  feeId: string;
  enrollmentDate: Date | null;
  nextDueDate: Date | null;
  status: string;
  documents: Record<number, DocumentFile>;
  buildingId: number | null;
  floorId: number | null;
  roomId: number | null;
  isNew: boolean;
  signature: string;
}

const EMPTY_FORM: FormState = {
  rollNo: '',
  firstName: '',
  middleName: '',
  lastName: '',
  email: '',
  phone: '',
  address: '',
  state: '',
  city: '',
  country: 'India',
  gender: 'male',
  dob: null,
  photoUri: '',
  guardianName: '',
  guardianRelation: '',
  guardianPhone: '',
  guardianEmail: '',
  courseIds: [],
  batchIds: [],
  documents: {},
  buildingId: null,
  floorId: null,
  roomId: null,
  feeId: '',
  enrollmentDate: null,
  nextDueDate: null,
  status: 'enrolled',
  isNew: false,
  signature: '',
};

interface Props {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  error,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: any;
  multiline?: boolean;
  error?: string;
}) {
  return (
    <View>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          error ? styles.inputError : undefined,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textSecondary}
        keyboardType={keyboardType ?? 'default'}
        autoCapitalize="none"
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : undefined}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

function Toggle({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.toggleRow}>
        {options.map(opt => (
          <TouchableOpacity
            activeOpacity={0.9}
            key={opt}
            style={[styles.toggleBtn, value === opt && styles.toggleActive]}
            onPress={() => onChange(opt)}
          >
            <Text
              style={[
                styles.toggleText,
                value === opt && styles.toggleTextActive,
              ]}
            >
              {opt.charAt(0).toUpperCase() + opt.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

function DateField({
  label,
  value,
  onPress,
  error,
}: {
  label: string;
  value: Date | null;
  onPress: () => void;
  error?: string;
}) {
  const display = value
    ? value.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'Select date...';
  return (
    <View>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TouchableOpacity
        activeOpacity={0.9}
        style={[
          styles.input,
          styles.dateRow,
          error ? styles.inputError : undefined,
        ]}
        onPress={onPress}
      >
        <Text style={value ? styles.dateText : styles.datePlaceholder}>
          {display}
        </Text>
        <Text style={styles.dateIcon}>📅</Text>
      </TouchableOpacity>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

function Dropdown<T extends { id: number; name: string }>({
  label,
  items,
  selectedIds,
  onToggle,
  error,
}: {
  label: string;
  items: T[];
  selectedIds: number[];
  onToggle: (id: number) => void;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const summary = selectedIds.length
    ? items
        .filter(i => selectedIds.includes(i.id))
        .map(i => i.name)
        .join(', ')
    : null;

  return (
    <View>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TouchableOpacity
        activeOpacity={0.9}
        style={[
          styles.input,
          styles.dropdownTrigger,
          error ? styles.inputError : undefined,
        ]}
        onPress={() => setOpen(o => !o)}
      >
        <Text
          style={summary ? styles.dropdownText : styles.dropdownPlaceholder}
          numberOfLines={1}
        >
          {summary ?? `Select ${label.toLowerCase()}...`}
        </Text>
        <Text style={styles.dropdownArrow}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {open && (
        <View style={styles.dropdownMenu}>
          {items.map(item => {
            const selected = selectedIds.includes(item.id);
            return (
              <TouchableOpacity
                activeOpacity={0.9}
                key={item.id}
                style={[
                  styles.dropdownItem,
                  selected && styles.dropdownItemActive,
                ]}
                onPress={() => onToggle(item.id)}
              >
                <Text
                  style={[
                    styles.dropdownItemText,
                    selected && styles.dropdownItemTextActive,
                  ]}
                >
                  {item.name}
                </Text>
                {selected && <Text style={styles.checkmark}>✓</Text>}
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

export function AddStudentModal({ visible, onClose, onSaved }: Props) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [fees, setFees] = useState<Fee[]>([]);
  const [masterDocs, setMasterDocs] = useState<Document[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [activeDateField, setActiveDateField] = useState<DateField>(null);
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const signatureRef = useRef<any>(null);

  const photoUpload = useFileUpload();
  const docUpload = useFileUpload();

  const set =
    <K extends keyof FormState>(key: K) =>
    (val: FormState[K]) =>
      setForm(prev => ({ ...prev, [key]: val }));

  const setStr = (key: keyof FormState) => (val: string) =>
    setForm(prev => ({ ...prev, [key]: val }));

  const loadNextRollNo = useCallback(async () => {
    try {
      const nextRoll = await studentApi.getNextRollNo();
      setForm(prev => ({
        ...prev,
        rollNo: String(nextRoll),
      }));
    } catch (e) {
      console.log('Failed to fetch roll no');
    }
  }, []);

  const loadDropdowns = useCallback(async () => {
    const [c, b, f, docs] = await Promise.all([
      masterdataApi.getAllCourses().catch(() => []),
      masterdataApi.getAllBatches().catch(() => []),
      masterdataApi.getAllFees().catch(() => []),
      masterdataApi.getAllDocuments().catch(() => []),
    ]);
    setCourses(c);
    setBatches(b);
    setFees(f);
    setMasterDocs(docs);

    hostelApi
      .getAvailable()
      .then(setBuildings)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (visible) {
      setForm(EMPTY_FORM);
      setErrors({});
      setActiveDateField(null);
      loadDropdowns();
      loadNextRollNo();
    }
  }, [visible, loadDropdowns, loadNextRollNo]);

  const toggleCourse = (id: number) =>
    setForm(prev => ({
      ...prev,
      courseIds: prev.courseIds.includes(id)
        ? prev.courseIds.filter(x => x !== id)
        : [...prev.courseIds, id],
    }));

  const toggleBatch = (id: number) =>
    setForm(prev => ({
      ...prev,
      batchIds: prev.batchIds.includes(id)
        ? prev.batchIds.filter(x => x !== id)
        : [...prev.batchIds, id],
    }));

  const floors: Floor[] =
    buildings.find(b => b.id === form.buildingId)?.floors ?? [];
  const rooms: Room[] = floors.find(f => f.id === form.floorId)?.rooms ?? [];

  const pickDocumentFor = async (docId: number) => {
    Alert.alert('Select Document', undefined, [
      {
        text: 'Camera',
        onPress: async () => {
          const result = await launchCamera({
            mediaType: 'photo',
            quality: 0.8,
          });
          const uri = result.assets?.[0]?.uri;
          if (!uri) return;
          const name = `photo_${Date.now()}.jpg`;
          const type = 'image/jpeg';
          setForm(prev => ({
            ...prev,
            documents: { ...prev.documents, [docId]: { name, uri, type } },
          }));
          const remoteUrl = await docUpload.uploadFile(
            uri,
            'documents',
            undefined,
            'image/jpeg',
          );
          if (remoteUrl) {
            setForm(prev => ({
              ...prev,
              documents: {
                ...prev.documents,
                [docId]: { ...prev.documents[docId], uri: remoteUrl },
              },
            }));
          }
        },
      },
      {
        text: 'File / Gallery',
        onPress: async () => {
          try {
            const [result] = await pick({
              allowMultiSelection: false,
              type: [types.pdf, types.images, types.doc, types.docx],
            });
            const localUri = result.uri;
            const name = result.name ?? 'Document';
            const type = result.type ?? 'application/octet-stream';
            setForm(prev => ({
              ...prev,
              documents: {
                ...prev.documents,
                [docId]: {
                  name,
                  uri: localUri,
                  type,
                  size: result.size ?? undefined,
                },
              },
            }));
            const remoteUrl = await docUpload.uploadFile(
              localUri,
              'documents',
              undefined,
              type,
            );
            if (remoteUrl) {
              setForm(prev => ({
                ...prev,
                documents: {
                  ...prev.documents,
                  [docId]: { ...prev.documents[docId], uri: remoteUrl },
                },
              }));
            }
          } catch (e: any) {
            if (e?.code !== errorCodes.OPERATION_CANCELED) {
              Alert.alert('Error', 'Could not pick document');
            }
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleImagePicked = async (uri: string, mimeType = 'image/jpeg') => {
    await photoUpload.reset();
    set('photoUri')(uri);
    const uploaded = await photoUpload.uploadFile(
      uri,
      'photos',
      undefined,
      mimeType,
    );
    if (uploaded) set('photoUri')(uploaded);
  };

  const pickImage = () => {
    Alert.alert('Select Photo', undefined, [
      {
        text: 'Camera',
        onPress: async () => {
          const result = await launchCamera({
            mediaType: 'photo',
            quality: 0.8,
          });
          const uri = result.assets?.[0]?.uri;
          if (uri) handleImagePicked(uri, 'image/jpeg');
        },
      },
      {
        text: 'Gallery',
        onPress: async () => {
          const result = await launchImageLibrary({
            mediaType: 'photo',
            quality: 0.8,
          });
          const asset = result.assets?.[0];
          if (asset?.uri)
            handleImagePicked(asset.uri, asset.type ?? 'image/jpeg');
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleDateChange = (_: any, date?: Date) => {
    if (Platform.OS === 'android') setActiveDateField(null);
    if (!date || !activeDateField) return;
    if (activeDateField === 'dob') set('dob')(date);
    else if (activeDateField === 'enrollmentDate') set('enrollmentDate')(date);
    else if (activeDateField === 'nextDueDate') set('nextDueDate')(date);
  };

  const toIso = (d: Date | null) => d?.toISOString();

  const handleSave = async () => {
    const e: Record<string, string> = {};
    if (!form.rollNo.trim()) e.rollNo = 'Roll number is required';
    if (!form.firstName.trim()) e.firstName = 'First name is required';
    if (!form.lastName.trim()) e.lastName = 'Last name is required';
    if (!form.dob) e.dob = 'Date of birth is required';
    if (!form.feeId) e.feeId = 'Fee is required';
    if (!form.isNew && !form.nextDueDate)
      e.nextDueDate = 'Next due date is required for existing students';
    if (!form.email.trim()) {
      e.email = 'Email is required';
    } else if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      e.email = 'Enter valid email';
    }
    if (Object.keys(e).length) {
      setErrors(e);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const res = await studentApi.createStudent({
        rollNo: form.rollNo ? Number(form.rollNo) : undefined,
        firstName: form.firstName.trim(),
        middleName: form.middleName.trim() || undefined,
        lastName: form.lastName.trim(),
        email: form.email.trim() || undefined,
        phone: form.phone.trim(),
        address: form.address.trim() || undefined,
        state: form.state.trim() || undefined,
        city: form.city.trim() || undefined,
        country: form.country.trim() || undefined,
        gender: form.gender,
        dob: toIso(form.dob),
        photo: form.photoUri || undefined,
        isNew: true,
        documents: Object.entries(form.documents).length
          ? Object.entries(form.documents).map(([docId, f]) => ({
              name:
                masterDocs.find(d => d.id === Number(docId))?.name ?? f.name,
              url: f.uri,
            }))
          : undefined,
        guardianName: form.guardianName.trim() || undefined,
        guardianRelation: form.guardianRelation || undefined,
        guardianPhone: form.guardianPhone.trim() || undefined,
        guardianEmail: form.guardianEmail.trim() || undefined,
        courseId: form.courseIds.length
          ? form.courseIds.map(String)
          : undefined,
        batchId: form.batchIds.length ? form.batchIds.map(String) : undefined,
        buildingId: form.buildingId ? String(form.buildingId) : undefined,
        roomId: form.roomId ? String(form.roomId) : undefined,
        feeId: form.feeId.trim() || undefined,
        enrollmentDate: toIso(form.enrollmentDate),
        nextDueDate: toIso(form.nextDueDate),
        signature: form.signature || undefined,
      });
      onSaved();
      console.log('res', res);
    } catch (err: any) {
      Alert.alert('Error', err?.message ?? 'Failed to create student');
    } finally {
      setSaving(false);
    }
  };

  const dateValue = activeDateField
    ? (form[activeDateField] as Date | null) ?? new Date()
    : new Date();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.card }}>
        <View style={styles.modalHeader}>
          <TouchableOpacity activeOpacity={0.9} onPress={onClose}>
            <Text style={styles.modalCancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Add Student</Text>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleSave}
            disabled={saving}
          >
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
          <ScrollView
            style={styles.modalBody}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <SectionHeader title="Personal Info" />

            <Field
              label="Roll No"
              value={form.rollNo}
              onChangeText={setStr('rollNo')}
              placeholder="1"
              keyboardType="numeric"
              error={errors.rollNo}
            />
            <Field
              label="First Name *"
              value={form.firstName}
              onChangeText={setStr('firstName')}
              placeholder="First name"
              error={errors.firstName}
            />
            <Field
              label="Middle Name"
              value={form.middleName}
              onChangeText={setStr('middleName')}
              placeholder="Middle name"
            />
            <Field
              label="Last Name *"
              value={form.lastName}
              onChangeText={setStr('lastName')}
              placeholder="Last name"
              error={errors.lastName}
            />
            <Field
              label="Email"
              value={form.email}
              onChangeText={setStr('email')}
              placeholder="student@email.com"
              keyboardType="email-address"
              error={errors.email}
            />
            <Field
              label="Phone *"
              value={form.phone}
              onChangeText={val => {
                const cleaned = val.replace(/[^0-9]/g, '');
                if (cleaned.length <= 10) setStr('phone')(cleaned);
              }}
              placeholder="9876543210"
              keyboardType="phone-pad"
              error={errors.phone}
            />
            <DateField
              label="Date of Birth"
              value={form.dob}
              onPress={() => setActiveDateField('dob')}
              error={errors.dob}
            />
            <Toggle
              label="Gender"
              options={GENDER_OPTIONS}
              value={form.gender}
              onChange={setStr('gender')}
            />

            <View>
              <Text style={styles.fieldLabel}>Photo</Text>
              <TouchableOpacity
                activeOpacity={0.9}
                style={[styles.input, styles.photoBtn]}
                onPress={pickImage}
              >
                {photoUpload.uploading ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <Text
                    style={
                      form.photoUri
                        ? styles.dropdownText
                        : styles.dropdownPlaceholder
                    }
                    numberOfLines={1}
                  >
                    {form.photoUri
                      ? '✓ Image selected'
                      : 'Choose from gallery...'}
                  </Text>
                )}
                <Text>🖼️</Text>
              </TouchableOpacity>
              {form.photoUri && !photoUpload.uploading && (
                <View>
                  <Image
                    source={{ uri: form.photoUri }}
                    style={styles.photoPreview}
                    resizeMode="cover"
                  />
                  <TouchableOpacity
                    activeOpacity={0.9}
                    style={styles.imageRemoveBtn}
                    onPress={async () => {
                      await photoUpload.reset();
                      set('photoUri')('');
                    }}
                  >
                    <Text style={styles.imageRemoveText}>✕</Text>
                    {errors.photo ? (
                      <Text style={styles.errorText}>{errors.photo}</Text>
                    ) : null}
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <SectionHeader title="Address" />
            <Field
              label="Address"
              value={form.address}
              onChangeText={setStr('address')}
              placeholder="Street address"
              multiline
            />
            <Field
              label="City"
              value={form.city}
              onChangeText={setStr('city')}
              placeholder="City"
            />
            <Field
              label="State"
              value={form.state}
              onChangeText={setStr('state')}
              placeholder="State"
            />
            <Field
              label="Country"
              value={form.country}
              onChangeText={setStr('country')}
              placeholder="Country"
            />

            <SectionHeader title="Guardian" />
            <Field
              label="Guardian Name"
              value={form.guardianName}
              onChangeText={setStr('guardianName')}
              placeholder="Full name"
            />
            <Field
              label="Guardian Phone"
              value={form.guardianPhone}
              onChangeText={val => {
                const cleaned = val.replace(/[^0-9]/g, '');
                if (cleaned.length <= 10) setStr('guardianPhone')(cleaned);
              }}
              placeholder="9876543200"
              keyboardType="phone-pad"
            />
            <Field
              label="Guardian Email"
              value={form.guardianEmail}
              onChangeText={setStr('guardianEmail')}
              placeholder="guardian@email.com"
              keyboardType="email-address"
            />
            <Field
              label="Relation"
              value={form.guardianRelation}
              onChangeText={setStr('guardianRelation')}
              placeholder="e.g. Father, Mother, Guardian"
            />

            <SectionHeader title="Documents" />

            {masterDocs.map(doc => {
              const attached = form.documents[doc.id];
              return (
                <TouchableOpacity
                  key={doc.id}
                  activeOpacity={0.9}
                  onPress={() => pickDocumentFor(doc.id)}
                  disabled={docUpload.uploading}
                  style={[
                    styles.docItem,
                    styles.docItemColumn,
                    styles.docItemRelative,
                  ]}
                >
                  <View style={styles.docItemRow}>
                    <View style={styles.docIconWrap}>
                      <Text style={styles.docIcon}>
                        {attached ? '📄' : '📎'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.docName}>{doc.name}</Text>
                      {attached && (
                        <Text style={styles.docSize} numberOfLines={1}>
                          {attached.name}
                        </Text>
                      )}
                    </View>
                    {!attached && (
                      <View
                        style={[
                          styles.docRemoveBtn,
                          { backgroundColor: COLORS.primaryLight },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            color: COLORS.primary,
                            fontWeight: '700',
                          }}
                        >
                          +
                        </Text>
                      </View>
                    )}
                  </View>
                  {attached && attached.type.includes('image') && (
                    <View>
                      <Image
                        source={{ uri: attached.uri }}
                        style={styles.docImagePreview}
                        resizeMode="cover"
                      />
                      <TouchableOpacity
                        activeOpacity={0.9}
                        style={styles.imageRemoveBtn}
                        onPress={() =>
                          setForm(prev => {
                            const next = { ...prev.documents };
                            delete next[doc.id];
                            return { ...prev, documents: next };
                          })
                        }
                      >
                        <Text style={styles.imageRemoveText}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                  {attached && !attached.type.includes('image') && (
                    <TouchableOpacity
                      activeOpacity={0.9}
                      style={styles.imageRemoveBtn}
                      onPress={() =>
                        setForm(prev => {
                          const next = { ...prev.documents };
                          delete next[doc.id];
                          return { ...prev, documents: next };
                        })
                      }
                    >
                      <Text style={styles.imageRemoveText}>✕</Text>
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              );
            })}

            <SectionHeader title="Enrollment" />
            <Dropdown
              label="Courses"
              items={courses.map(c => ({ id: c.id, name: c.title }))}
              selectedIds={form.courseIds}
              onToggle={toggleCourse}
            />
            <Dropdown
              label="Batches"
              items={batches}
              selectedIds={form.batchIds}
              onToggle={toggleBatch}
            />
            <Dropdown
              label="Fee"
              items={fees.map(f => ({ id: f.id, name: f.title }))}
              selectedIds={form.feeId ? [Number(form.feeId)] : []}
              onToggle={id =>
                setForm(prev => ({
                  ...prev,
                  feeId: prev.feeId === String(id) ? '' : String(id),
                }))
              }
              error={errors.feeId}
            />
            <Dropdown
              label="Building"
              items={buildings.map(b => ({ id: b.id, name: b.name }))}
              selectedIds={form.buildingId ? [form.buildingId] : []}
              onToggle={id =>
                setForm(prev => ({
                  ...prev,
                  buildingId: prev.buildingId === id ? null : id,
                  floorId: null,
                  roomId: null,
                }))
              }
            />
            {form.buildingId && (
              <Dropdown
                label="Floor"
                items={floors.map(f => ({ id: f.id, name: f.name }))}
                selectedIds={form.floorId ? [form.floorId] : []}
                onToggle={id =>
                  setForm(prev => ({
                    ...prev,
                    floorId: prev.floorId === id ? null : id,
                    roomId: null,
                  }))
                }
              />
            )}
            {form.floorId && (
              <Dropdown
                label="Room"
                items={rooms.map(r => ({ id: r.id, name: r.name }))}
                selectedIds={form.roomId ? [form.roomId] : []}
                onToggle={id =>
                  setForm(prev => ({
                    ...prev,
                    roomId: prev.roomId === id ? null : id,
                  }))
                }
              />
            )}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: SPACING.md,
              }}
            >
              <Text style={styles.fieldLabel}>Is New Student?</Text>
              <Switch
                value={form.isNew}
                onValueChange={val =>
                  setForm(prev => ({
                    ...prev,
                    isNew: val,
                    nextDueDate: val ? null : prev.nextDueDate,
                  }))
                }
              />
            </View>
            <DateField
              label="Enrollment Date"
              value={form.enrollmentDate}
              onPress={() => setActiveDateField('enrollmentDate')}
            />
            {!form.isNew && (
              <DateField
                label="Next Due Date"
                value={form.nextDueDate}
                onPress={() => setActiveDateField('nextDueDate')}
                error={errors.nextDueDate}
              />
            )}
            {/* Signature */}
            <SectionHeader title="Signature" />
            <View>
              <Text style={styles.fieldLabel}>Student Signature</Text>
              {form.signature ? (
                <View style={{ position: 'relative' }}>
                  <Image
                    source={{ uri: form.signature }}
                    style={styles.photoPreview}
                    resizeMode="contain"
                    onError={() => set('signature')('')}
                  />
                  <TouchableOpacity
                    activeOpacity={0.9}
                    style={styles.imageRemoveBtn}
                    onPress={() => set('signature')('')}
                  >
                    <Text style={styles.imageRemoveText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.9}
                  style={[styles.input, styles.photoBtn]}
                  onPress={() => setShowSignaturePad(true)}
                >
                  <Text style={styles.dropdownPlaceholder}>Tap to sign...</Text>
                  <Text>✍️</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Signature Modal */}
            <Modal
              visible={showSignaturePad}
              animationType="slide"
              presentationStyle="pageSheet"
            >
              <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.card }}>
                <View style={styles.modalHeader}>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => setShowSignaturePad(false)}
                  >
                    <Text style={styles.modalCancel}>Cancel</Text>
                  </TouchableOpacity>
                  <Text style={styles.modalTitle}>Sign Here</Text>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => signatureRef.current?.readSignature()}
                  >
                    <Text style={styles.modalSave}>Done</Text>
                  </TouchableOpacity>
                </View>

                {/* Previous signature preview strip */}
                {form.signature ? (
                  <View style={styles.signaturePreviewStrip}>
                    <Text style={styles.signaturePreviewLabel}>
                      Previous signature
                    </Text>
                    <Image
                      source={{ uri: form.signature }}
                      style={styles.signaturePreviewThumb}
                      resizeMode="contain"
                    />
                  </View>
                ) : null}

                <SignatureCanvas
                  ref={signatureRef}
                  onOK={async (sig: string) => {
                    try {
                      const base64Data = sig.replace(
                        'data:image/png;base64,',
                        '',
                      );
                      const filePath = `${
                        require('react-native-blob-util').default.fs.dirs
                          .CacheDir
                      }/signature_${Date.now()}.png`;
                      await require('react-native-blob-util').default.fs.writeFile(
                        filePath,
                        base64Data,
                        'base64',
                      );
                      const fileUri = `file://${filePath}`;
                      const remoteUrl = await docUpload.uploadFile(
                        fileUri,
                        'signatures',
                        undefined,
                        'image/png',
                      );
                      console.log(remoteUrl);
                      if (remoteUrl) {
                        setForm(prev => ({ ...prev, signature: remoteUrl }));
                      }
                    } catch (e) {
                      console.log('signature upload error', e);
                    }
                    setShowSignaturePad(false);
                  }}
                  onEmpty={() =>
                    Alert.alert('Please draw your signature first')
                  }
                  descriptionText=""
                  clearText="Clear"
                  confirmText=""
                  trimWhitespace
                  webStyle={`
    .m-signature-pad { box-shadow: none; border: none; height: 100%; }
    .m-signature-pad--body { border: none; }
    .m-signature-pad--footer .save { display: none; }
    body, html { width: 100%; height: 100%; }
  `}
                />
              </SafeAreaView>
            </Modal>
            <View style={{ height: 40 }} />
          </ScrollView>
        </KeyboardAvoidingView>

        {activeDateField && (
          <DateTimePicker
            value={dateValue}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleDateChange}
            maximumDate={activeDateField === 'dob' ? new Date() : undefined}
          />
        )}
        {activeDateField && Platform.OS === 'ios' && (
          <View style={styles.iosDoneRow}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setActiveDateField(null)}
              style={styles.iosDoneBtn}
            >
              <Text style={styles.iosDoneText}>Done</Text>
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: SPACING.xl,
    marginBottom: SPACING.sm,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: SPACING.xs,
    marginTop: SPACING.md,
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
  inputMultiline: { minHeight: 72, paddingTop: SPACING.md },
  inputError: { borderColor: COLORS.error },
  errorText: { fontSize: 12, color: COLORS.error, marginTop: 3 },
  toggleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  toggleBtn: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  toggleActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  toggleText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
  toggleTextActive: { color: COLORS.card },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateText: { fontSize: 15, color: COLORS.text },
  datePlaceholder: { fontSize: 15, color: COLORS.textSecondary },
  dateIcon: { fontSize: 16 },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: { fontSize: 15, color: COLORS.text, flex: 1 },
  dropdownPlaceholder: { fontSize: 15, color: COLORS.textSecondary, flex: 1 },
  dropdownArrow: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
  },
  dropdownMenu: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    marginTop: 4,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dropdownItemActive: { backgroundColor: COLORS.primaryLight },
  dropdownItemText: { fontSize: 15, color: COLORS.text, flex: 1 },
  dropdownItemTextActive: { color: COLORS.primary, fontWeight: '600' },
  checkmark: { fontSize: 14, color: COLORS.primary },
  iosDoneRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: 'flex-end',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  iosDoneBtn: { paddingVertical: SPACING.xs },
  iosDoneText: { fontSize: 16, color: COLORS.primary, fontWeight: '600' },
  docItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    backgroundColor: COLORS.card,
  },
  docIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docIcon: { fontSize: 18 },
  docName: { fontSize: 14, fontWeight: '500', color: COLORS.text },
  docSize: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  docRemoveBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.error + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docRemoveText: { fontSize: 12, color: COLORS.error, fontWeight: '700' },
  docAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    backgroundColor: COLORS.primaryLight,
  },
  docAddIcon: { fontSize: 16 },
  docAddText: { fontSize: 14, color: COLORS.primary, fontWeight: '600' },
  photoPreview: {
    width: '100%',
    height: 180,
    borderRadius: 10,
    marginTop: SPACING.sm,
  },
  docImagePreview: {
    width: '100%',
    height: 120,
    borderRadius: 8,
    marginTop: SPACING.sm,
  },
  docItemColumn: { flexDirection: 'column', alignItems: 'stretch' },
  docItemRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  imageRemoveBtn: {
    position: 'absolute',
    top: SPACING.sm + 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageRemoveText: { fontSize: 11, color: COLORS.card, fontWeight: '700' },
  docItemRelative: { position: 'relative' },
  signaturePreviewStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.background,
    gap: SPACING.md,
  },
  signaturePreviewLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  signaturePreviewThumb: {
    flex: 1,
    height: 48,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
});
