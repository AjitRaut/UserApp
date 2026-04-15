import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  SafeAreaView,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  TextInput,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { launchCamera } from 'react-native-image-picker';
import { pick, types, errorCodes } from '@react-native-documents/picker';
import { masterdataApi } from '../../../services/api/masterdata';
import type {
  Batch,
  Course,
  Fee,
  Document as MasterDoc,
} from '../../../services/api/masterdata';
import { studentApi } from '../../../services/api/student';
import { useFileUpload } from '@/hooks/useFileUpload';
import { Building, Floor, hostelApi, Room } from '@/services/api';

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
const SP = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
const STATUS_OPTIONS = ['enrolled', 'inactive'] as const;

export type EditSection =
  | 'personal'
  | 'guardian'
  | 'courses'
  | 'batches'
  | 'documents'
  | 'fee'
  | 'room'
  | 'status'
  | null;

type DateFieldKey = 'dob' | 'enrollmentDate' | null;

interface DocFile {
  name: string;
  uri: string;
  type: string;
}

interface EditForm {
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  gender: string;
  dob: Date | null;
  status: string;
  guardianName: string;
  guardianRelation: string;
  guardianPhone: string;
  guardianEmail: string;
  courseIds: number[];
  batchIds: number[];
  feeId: string;
  enrollmentDate: Date | null;
  documents: Record<number, DocFile>;
  photoUri: string;
  buildingId: number | null;
  floorId: number | null;
  roomId: number | null;
}

interface Props {
  visible: boolean;
  section: EditSection;
  student: any;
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
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: any;
  multiline?: boolean;
}) {
  return (
    <View>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.inputMultiline]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textSecondary}
        keyboardType={keyboardType ?? 'default'}
        autoCapitalize="none"
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : undefined}
      />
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
            key={opt}
            activeOpacity={0.9}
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

function DateFieldInput({
  label,
  value,
  onPress,
}: {
  label: string;
  value: Date | null;
  onPress: () => void;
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
        style={[styles.input, styles.dateRow]}
        onPress={onPress}
      >
        <Text style={value ? styles.dateText : styles.datePlaceholder}>
          {display}
        </Text>
        <Text>📅</Text>
      </TouchableOpacity>
    </View>
  );
}

function MultiDropdown<T extends { id: number; name: string }>({
  label,
  items,
  selectedIds,
  onToggle,
}: {
  label: string;
  items: T[];
  selectedIds: number[];
  onToggle: (id: number) => void;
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
        style={[styles.input, styles.dropdownTrigger]}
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
      {open && (
        <View style={styles.dropdownMenu}>
          {items.map(item => {
            const selected = selectedIds.includes(item.id);
            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.9}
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
                {selected && <Text style={{ color: COLORS.primary }}>✓</Text>}
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

function SingleDropdown<T extends { id: number; name: string }>({
  label,
  items,
  selectedId,
  onSelect,
}: {
  label: string;
  items: T[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = items.find(i => i.id === selectedId);
  return (
    <View>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TouchableOpacity
        activeOpacity={0.9}
        style={[styles.input, styles.dropdownTrigger]}
        onPress={() => setOpen(o => !o)}
      >
        <Text
          style={selected ? styles.dropdownText : styles.dropdownPlaceholder}
          numberOfLines={1}
        >
          {selected?.name ?? `Select ${label.toLowerCase()}...`}
        </Text>
        <Text style={styles.dropdownArrow}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      {open && (
        <View style={styles.dropdownMenu}>
          {items.map(item => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.9}
              style={[
                styles.dropdownItem,
                selectedId === item.id && styles.dropdownItemActive,
              ]}
              onPress={() => {
                onSelect(item.id);
                setOpen(false);
              }}
            >
              <Text
                style={[
                  styles.dropdownItemText,
                  selectedId === item.id && styles.dropdownItemTextActive,
                ]}
              >
                {item.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

function sectionTitle(s: EditSection) {
  switch (s) {
    case 'status':
      return 'Update Status';
    case 'personal':
      return 'Edit Personal Info';
    case 'guardian':
      return 'Edit Guardian Info';
    case 'courses':
      return 'Edit Courses';
    case 'batches':
      return 'Edit Batches';
    case 'documents':
      return 'Edit Documents';
    case 'fee':
      return 'Edit Fee Plan';
    case 'room':
      return 'Edit Room Allotment';
    default:
      return 'Edit';
  }
}

function buildInitialForm(student: any): EditForm {
  const parseDob = (v: string | null) => {
    if (!v) return null;
    const d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  };
  return {
    firstName: student?.firstName ?? '',
    middleName: student?.middleName ?? '',
    lastName: student?.lastName ?? '',
    email: student?.email ?? '',
    phone: student?.phone ?? '',
    address: student?.address ?? '',
    city: student?.city ?? '',
    state: student?.state ?? '',
    country: student?.country ?? '',
    gender: student?.gender ?? 'male',
    dob: parseDob(student?.dob),
    status: student?.status ?? 'enrolled',
    guardianName: student?.guardianName ?? '',
    guardianRelation: student?.guardianRelation ?? 'father',
    guardianPhone: student?.guardianPhone ?? '',
    guardianEmail: student?.guardianEmail ?? '',
    courseIds: (student?.courseId ?? []).map((c: any) => c.id ?? c),
    batchIds: (student?.batchId ?? []).map((b: any) => b.id ?? b),
    feeId: student?.fee?.feeId ? String(student.fee.feeId) : '',
    enrollmentDate: parseDob(student?.enrollmentDate),
    documents: {},
    photoUri: student?.photo ?? '',
    buildingId: student?.roomId?.buildingId ?? null,
    floorId: student?.roomId?.floorId ?? null,
    roomId: student?.roomId?.id ?? null,
  };
}

export function EditStudentModal({
  visible,
  section,
  student,
  onClose,
  onSaved,
}: Props) {
  const [form, setForm] = useState<EditForm>(() => buildInitialForm(student));
  const [saving, setSaving] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [fees, setFees] = useState<Fee[]>([]);
  const [masterDocs, setMasterDocs] = useState<MasterDoc[]>([]);
  const [activeDateField, setActiveDateField] = useState<DateFieldKey>(null);
  const [buildings, setBuildings] = useState<Building[]>([]);

  const docUpload = useFileUpload();
  const photoUpload = useFileUpload();

  const set =
    <K extends keyof EditForm>(key: K) =>
    (val: EditForm[K]) =>
      setForm(prev => ({ ...prev, [key]: val }));
  const setStr = (key: keyof EditForm) => (val: string) =>
    setForm(prev => ({ ...prev, [key]: val }));

  const loadDropdowns = useCallback(async () => {
    const [c, b, f, docs] = await Promise.all([
      masterdataApi.getAllCourses().catch(() => []),
      masterdataApi.getAllBatches().catch(() => []),
      masterdataApi.getAllFees().catch(() => []),
      masterdataApi.getAllDocuments().catch(() => []),
      hostelApi
        .getAvailable()
        .then(setBuildings)
        .catch(() => {}),
    ]);
    setCourses(c);
    setBatches(b);
    setFees(f);
    setMasterDocs(docs);
  }, []);

  useEffect(() => {
    if (visible && student) {
      setForm(buildInitialForm(student));
      setActiveDateField(null);
      if (
        section === 'courses' ||
        section === 'batches' ||
        section === 'fee' ||
        section === 'documents' ||
        section === 'room'
      ) {
        loadDropdowns();
      }
    }
  }, [visible, student, section, loadDropdowns]);

  useEffect(() => {
    if (
      !visible ||
      section !== 'documents' ||
      !masterDocs.length ||
      !student?.documents?.length
    )
      return;
    const docMap: Record<number, DocFile> = {};
    for (const sd of student.documents) {
      const master = masterDocs.find((d: MasterDoc) => d.name === sd.name);
      if (master) {
        docMap[master.id] = {
          name: sd.name,
          uri: sd.url,
          type: 'application/octet-stream',
        };
      }
    }
    setForm(prev => ({ ...prev, documents: docMap }));
  }, [masterDocs, visible, section, student]);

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
          setForm(prev => ({
            ...prev,
            documents: {
              ...prev.documents,
              [docId]: { name, uri, type: 'image/jpeg' },
            },
          }));
          const remote = await docUpload.uploadFile(
            uri,
            'documents',
            undefined,
            'image/jpeg',
          );
          if (remote)
            setForm(prev => ({
              ...prev,
              documents: {
                ...prev.documents,
                [docId]: { ...prev.documents[docId], uri: remote },
              },
            }));
        },
      },
      {
        text: 'File / Gallery',
        onPress: async () => {
          try {
            const [res] = await pick({
              allowMultiSelection: false,
              type: [types.pdf, types.images, types.doc, types.docx],
            });
            const file: DocFile = {
              name: res.name ?? 'Document',
              uri: res.uri,
              type: res.type ?? 'application/octet-stream',
            };
            setForm(prev => ({
              ...prev,
              documents: { ...prev.documents, [docId]: file },
            }));
            const remote = await docUpload.uploadFile(
              res.uri,
              'documents',
              undefined,
              res.type ?? undefined,
            );
            if (remote)
              setForm(prev => ({
                ...prev,
                documents: {
                  ...prev.documents,
                  [docId]: { ...prev.documents[docId], uri: remote },
                },
              }));
          } catch (e: any) {
            if (e?.code !== errorCodes.OPERATION_CANCELED)
              Alert.alert('Error', 'Could not pick document');
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handlePickPhoto = async () => {
    Alert.alert('Update Photo', undefined, [
      {
        text: 'Camera',
        onPress: async () => {
          const result = await launchCamera({
            mediaType: 'photo',
            quality: 0.8,
          });
          const uri = result.assets?.[0]?.uri;
          if (!uri) return;
          setForm(prev => ({ ...prev, photoUri: uri }));
          const remote = await photoUpload.uploadFile(
            uri,
            'photos',
            undefined,
            'image/jpeg',
          );
          if (remote) setForm(prev => ({ ...prev, photoUri: remote }));
        },
      },
      {
        text: 'Gallery',
        onPress: async () => {
          try {
            const [res] = await pick({
              allowMultiSelection: false,
              type: [types.images],
            });
            setForm(prev => ({ ...prev, photoUri: res.uri }));
            const remote = await photoUpload.uploadFile(
              res.uri,
              'photos',
              undefined,
              res.type ?? undefined,
            );
            if (remote) setForm(prev => ({ ...prev, photoUri: remote }));
          } catch (e: any) {
            if (e?.code !== errorCodes.OPERATION_CANCELED)
              Alert.alert('Error', 'Could not pick photo');
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleDateChange = (_: any, date?: Date) => {
    if (Platform.OS === 'android') setActiveDateField(null);
    if (!date || !activeDateField) return;
    set(activeDateField)(date);
  };

  const toIso = (d: Date | null) => d?.toISOString();

  const buildPayload = () => {
    switch (section) {
      case 'status':
        return { status: form.status };
      case 'personal':
        return {
          photo: form.photoUri || undefined,
          firstName: form.firstName.trim(),
          middleName: form.middleName.trim() || undefined,
          lastName: form.lastName.trim(),
          email: form.email.trim() || undefined,
          phone: form.phone.trim(),
          address: form.address.trim() || undefined,
          city: form.city.trim() || undefined,
          state: form.state.trim() || undefined,
          country: form.country.trim() || undefined,
          gender: form.gender,
          dob: toIso(form.dob),
          status: form.status,
          enrollmentDate: toIso(form.enrollmentDate),
        };
      case 'guardian':
        return {
          guardianName: form.guardianName.trim() || undefined,
          guardianRelation: form.guardianRelation || undefined,
          guardianPhone: form.guardianPhone.trim() || undefined,
          guardianEmail: form.guardianEmail.trim() || undefined,
        };
      case 'courses':
        return { courseId: form.courseIds.map(String) };
      case 'batches':
        return { batchId: form.batchIds.map(String) };
      case 'fee':
        return { feeId: form.feeId || undefined };
      case 'room':
        return {
          buildingId: form.buildingId ? String(form.buildingId) : undefined,
          roomId: form.roomId ? String(form.roomId) : undefined,
        };
      case 'documents': {
        const existing: Array<{ name: string; url: string }> = (
          student?.documents ?? []
        ).filter(
          (sd: any) =>
            !masterDocs.find(
              (d: MasterDoc) => d.name === sd.name && form.documents[d.id],
            ),
        );
        const updated = Object.entries(form.documents).map(([docId, f]) => ({
          name: masterDocs.find(d => d.id === Number(docId))?.name ?? f.name,
          url: f.uri,
        }));
        return { documents: [...updated, ...existing] };
      }
      default:
        return {};
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      if (section === 'room') {
        if (form.roomId) {
          await studentApi.assignRoom(student.id, form.roomId);
        }
      } else {
        const payload = buildPayload();
        await studentApi.updateStudent(student.id, payload);
      }
      onSaved();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed to update student');
    } finally {
      setSaving(false);
    }
  };

  const dateValue = activeDateField
    ? (form[activeDateField] as Date | null) ?? new Date()
    : new Date();

  const renderSection = () => {
    switch (section) {
      case 'status':
        return (
          <Toggle
            label="Status"
            options={STATUS_OPTIONS}
            value={form.status}
            onChange={setStr('status')}
          />
        );
      case 'personal':
        return (
          <>
            {/* Photo */}
            <Text style={styles.fieldLabel}>Photo</Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handlePickPhoto}
              style={styles.photoWrap}
            >
              {form.photoUri ? (
                <Image
                  source={{ uri: form.photoUri }}
                  style={styles.photoPreview}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Text style={{ fontSize: 36 }}>👤</Text>
                </View>
              )}
              <View style={styles.cameraIcon}>
                <Text style={{ fontSize: 13 }}>📷</Text>
              </View>
            </TouchableOpacity>
            {photoUpload.uploading && (
              <ActivityIndicator
                size="small"
                color={COLORS.primary}
                style={{ marginTop: SP.xs }}
              />
            )}
            <Field
              label="First Name *"
              value={form.firstName}
              onChangeText={setStr('firstName')}
              placeholder="First name"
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
            />
            <Field
              label="Email"
              value={form.email}
              onChangeText={setStr('email')}
              placeholder="Email"
              keyboardType="email-address"
            />
            <Field
              label="Phone"
              value={form.phone}
              onChangeText={v => {
                const c = v.replace(/[^0-9]/g, '');
                if (c.length <= 10) setStr('phone')(c);
              }}
              placeholder="Phone"
              keyboardType="phone-pad"
            />
            <Toggle
              label="Gender"
              options={GENDER_OPTIONS}
              value={form.gender}
              onChange={setStr('gender')}
            />
            <DateFieldInput
              label="Date of Birth"
              value={form.dob}
              onPress={() => setActiveDateField('dob')}
            />
            <Field
              label="Address"
              value={form.address}
              onChangeText={setStr('address')}
              placeholder="Address"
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
            <DateFieldInput
              label="Enrollment Date"
              value={form.enrollmentDate}
              onPress={() => setActiveDateField('enrollmentDate')}
            />
            <Toggle
              label="Status"
              options={STATUS_OPTIONS}
              value={form.status}
              onChange={setStr('status')}
            />
          </>
        );
      case 'guardian':
        return (
          <>
            <Field
              label="Guardian Name"
              value={form.guardianName}
              onChangeText={setStr('guardianName')}
              placeholder="Full name"
            />
            <Field
              label="Guardian Phone"
              value={form.guardianPhone}
              onChangeText={v => {
                const c = v.replace(/[^0-9]/g, '');
                if (c.length <= 10) setStr('guardianPhone')(c);
              }}
              placeholder="Phone"
              keyboardType="phone-pad"
            />
            <Field
              label="Guardian Email"
              value={form.guardianEmail}
              onChangeText={setStr('guardianEmail')}
              placeholder="Email"
              keyboardType="email-address"
            />
            <Field
              label="Relation"
              value={form.guardianRelation}
              onChangeText={setStr('guardianRelation')}
              placeholder="e.g. Father, Mother, Guardian"
            />
          </>
        );
      case 'courses':
        return (
          <MultiDropdown
            label="Courses"
            items={courses.map(c => ({ id: c.id, name: c.title }))}
            selectedIds={form.courseIds}
            onToggle={toggleCourse}
          />
        );
      case 'room': {
        const floors: Floor[] =
          buildings.find(b => b.id === form.buildingId)?.floors ?? [];
        const rooms: Room[] =
          floors.find(f => f.id === form.floorId)?.rooms ?? [];
        return (
          <>
            <SingleDropdown
              label="Building"
              items={buildings.map(b => ({ id: b.id, name: b.name }))}
              selectedId={form.buildingId}
              onSelect={id =>
                setForm(prev => ({
                  ...prev,
                  buildingId: id,
                  floorId: null,
                  roomId: null,
                }))
              }
            />
            {form.buildingId && (
              <SingleDropdown
                label="Floor"
                items={floors.map(f => ({ id: f.id, name: f.name }))}
                selectedId={form.floorId}
                onSelect={id =>
                  setForm(prev => ({ ...prev, floorId: id, roomId: null }))
                }
              />
            )}
            {form.floorId && (
              <SingleDropdown
                label="Room"
                items={rooms.map(r => ({ id: r.id, name: r.name }))}
                selectedId={form.roomId}
                onSelect={id => setForm(prev => ({ ...prev, roomId: id }))}
              />
            )}
          </>
        );
      }
      case 'batches':
        return (
          <MultiDropdown
            label="Batches"
            items={batches}
            selectedIds={form.batchIds}
            onToggle={toggleBatch}
          />
        );
      case 'fee':
        return (
          <SingleDropdown
            label="Fee Plan"
            items={fees.map(f => ({ id: f.id, name: f.title }))}
            selectedId={form.feeId ? Number(form.feeId) : null}
            onSelect={id => setStr('feeId')(String(id))}
          />
        );
      case 'documents':
        return (
          <>
            {masterDocs.map(doc => {
              const attached = form.documents[doc.id];
              return (
                <TouchableOpacity
                  key={doc.id}
                  activeOpacity={0.9}
                  onPress={() => pickDocumentFor(doc.id)}
                  style={styles.docItem}
                >
                  <View style={styles.docItemRow}>
                    <View style={styles.docIconWrap}>
                      <Text style={{ fontSize: 18 }}>
                        {attached ? '📄' : '📎'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.docName}>{doc.name}</Text>
                      {attached && (
                        <Text style={styles.docSub} numberOfLines={1}>
                          {attached.name}
                        </Text>
                      )}
                    </View>
                    {!attached && (
                      <View style={styles.docAddBtn}>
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
                        style={styles.removeBtn}
                        onPress={() =>
                          setForm(prev => {
                            const d = { ...prev.documents };
                            delete d[doc.id];
                            return { ...prev, documents: d };
                          })
                        }
                      >
                        <Text style={styles.removeBtnText}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                  {attached && !attached.type.includes('image') && (
                    <TouchableOpacity
                      style={styles.removeBtn}
                      onPress={() =>
                        setForm(prev => {
                          const d = { ...prev.documents };
                          delete d[doc.id];
                          return { ...prev, documents: d };
                        })
                      }
                    >
                      <Text style={styles.removeBtnText}>✕</Text>
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              );
            })}
          </>
        );
      default:
        return null;
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.card }}>
        <View style={styles.header}>
          <TouchableOpacity activeOpacity={0.9} onPress={onClose}>
            <Text style={styles.cancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{sectionTitle(section)}</Text>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Text style={styles.save}>Save</Text>
            )}
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {renderSection()}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SP.lg,
    paddingVertical: SP.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  cancel: { fontSize: 15, color: COLORS.textSecondary },
  title: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  save: { fontSize: 15, color: COLORS.primary, fontWeight: '600' },
  body: { padding: SP.lg },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: SP.xs,
    marginTop: SP.md,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: SP.md,
    paddingVertical: SP.sm + 2,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: COLORS.card,
  },
  inputMultiline: { minHeight: 72, paddingTop: SP.md },
  toggleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SP.sm },
  toggleBtn: {
    paddingHorizontal: SP.md,
    paddingVertical: SP.xs + 2,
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
    marginLeft: SP.sm,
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
    paddingHorizontal: SP.md,
    paddingVertical: SP.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dropdownItemActive: { backgroundColor: COLORS.primaryLight },
  dropdownItemText: { fontSize: 15, color: COLORS.text, flex: 1 },
  dropdownItemTextActive: { color: COLORS.primary, fontWeight: '600' },
  docItem: {
    marginTop: SP.sm,
    padding: SP.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    position: 'relative',
  },
  docItemRow: { flexDirection: 'row', alignItems: 'center', gap: SP.sm },
  docIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docName: { fontSize: 14, fontWeight: '500', color: COLORS.text },
  docSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  docAddBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docImagePreview: {
    width: '100%',
    height: 120,
    borderRadius: 8,
    marginTop: SP.sm,
  },
  removeBtn: {
    position: 'absolute',
    top: SP.sm,
    right: SP.sm,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtnText: { fontSize: 11, color: COLORS.card, fontWeight: '700' },
  iosDoneRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: 'flex-end',
    paddingHorizontal: SP.lg,
    paddingVertical: SP.sm,
  },
  iosDoneBtn: { paddingVertical: SP.xs },
  iosDoneText: { fontSize: 16, color: COLORS.primary, fontWeight: '600' },
  photoWrap: {
    position: 'relative',
    width: 80,
    height: 80,
    marginTop: SP.xs,
  },
  photoPreview: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  photoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  cameraIcon: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.card,
  },
});
