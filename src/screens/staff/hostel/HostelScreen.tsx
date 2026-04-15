import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  hostelApi,
  type Allotment,
  type Building,
  type Floor,
  type Room,
} from '../../../services/api';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import Ionicons from '@react-native-vector-icons/ionicons';
import { APP_ICONS } from '@/constants/icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator';
import { getApiError } from '@/utils/apiError';

// ─── Modal form ───────────────────────────────────────────────────────────────

interface ModalFormProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  onSubmit: () => void;
  submitting: boolean;
  children: React.ReactNode;
}

function ModalForm({
  visible,
  title,
  onClose,
  onSubmit,
  submitting,
  children,
}: ModalFormProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          activeOpacity={0.9}
          style={mfStyles.overlay}
          onPress={onClose}
        >
          <TouchableOpacity activeOpacity={0.9} style={mfStyles.sheet}>
            <View style={mfStyles.handle} />
            <Text style={mfStyles.title}>{title}</Text>
            {children}
            <View style={mfStyles.actions}>
              <TouchableOpacity
                activeOpacity={0.9}
                style={mfStyles.cancelBtn}
                onPress={onClose}
              >
                <Text style={mfStyles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.9}
                style={[mfStyles.saveBtn, submitting && { opacity: 0.6 }]}
                onPress={onSubmit}
                disabled={submitting}
              >
                <Text style={mfStyles.saveText}>
                  {submitting ? 'Saving…' : 'Save'}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const mfStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.xl,
    paddingBottom: 36,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  cancelText: { fontSize: 15, color: colors.textSecondary, fontWeight: '500' },
  saveBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  saveText: { fontSize: 15, color: colors.white, fontWeight: '700' },
});

// ─── Labeled input ────────────────────────────────────────────────────────────

interface LabeledInputProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric';
}

function LabeledInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
}: LabeledInputProps) {
  return (
    <View style={liStyles.wrapper}>
      <Text style={liStyles.label}>{label}</Text>
      <TextInput
        style={liStyles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        keyboardType={keyboardType}
        placeholderTextColor={colors.textSecondary}
      />
    </View>
  );
}

const liStyles = StyleSheet.create({
  wrapper: { marginBottom: spacing.md },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.white,
  },
});

// ─── Status badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status?: string }) {
  const isOccupied =
    status?.toLowerCase() === 'occupied' ||
    status?.toLowerCase() === 'allotted';
  return (
    <View
      style={[
        badgeStyles.badge,
        { backgroundColor: isOccupied ? '#FEE2E2' : '#D1FAE5' },
      ]}
    >
      <Text
        style={[
          badgeStyles.text,
          { color: isOccupied ? colors.error : colors.success },
        ]}
      >
        {status ?? 'available'}
      </Text>
    </View>
  );
}

const badgeStyles = StyleSheet.create({
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  text: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
});

// ─── Allotment card ───────────────────────────────────────────────────────────

function AllotmentCard({
  item,
  onDeallocate,
}: {
  item: Allotment;
  onDeallocate: (studentId: number) => void;
}) {
  const hasRoom = item.room != null;

  return (
    <View style={acStyles.card}>
      {/* Student row */}
      <View style={acStyles.studentRow}>
        {item.student!.photo ? (
          <Image
            source={{ uri: item.student!.photo }}
            style={acStyles.avatar}
          />
        ) : (
          <View style={acStyles.avatarPlaceholder}>
            <Text style={acStyles.avatarInitial}>
              {item.student!.firstName[0].toUpperCase()}
            </Text>
          </View>
        )}
        <View style={acStyles.studentInfo}>
          <Text style={acStyles.studentName}>
            {item.student!.firstName}{' '}
            {item.student!.middleName ? item.student!.middleName + ' ' : ''}
            {item.student!.lastName}
          </Text>
          <Text style={acStyles.studentMeta}>
            Roll #{item.student!.rollNo} · {item.student!.phone}
          </Text>
        </View>
        <StatusBadge status={item.status} />
      </View>

      {/* Room info chips */}
      {hasRoom && (
        <View style={acStyles.chipsRow}>
          <View style={acStyles.chip}>
            <Ionicons name={APP_ICONS.home} size={11} color={colors.primary} />
            <Text style={acStyles.chipText}> {item.room!.name}</Text>
          </View>
          <View style={acStyles.chip}>
            <Ionicons
              name={APP_ICONS.layers}
              size={11}
              color={colors.primary}
            />
            <Text style={acStyles.chipText}> {item.room!.floor.name}</Text>
          </View>
          <View style={acStyles.chip}>
            <Ionicons
              name={APP_ICONS.business}
              size={11}
              color={colors.primary}
            />
            <Text style={acStyles.chipText}>
              {' '}
              {item.room!.floor.building.name}
            </Text>
          </View>
          <View style={acStyles.chip}>
            <Ionicons
              name={APP_ICONS.people}
              size={11}
              color={colors.primary}
            />
            <Text style={acStyles.chipText}> Cap {item.room!.capacity}</Text>
          </View>
        </View>
      )}

      {/* Dates row */}
      <View style={acStyles.datesRow}>
        <View style={acStyles.dateItem}>
          <Ionicons
            name={APP_ICONS.calendar}
            size={11}
            color={colors.textSecondary}
          />
          <Text style={acStyles.dateText}>
            {' '}
            Allotted:{' '}
            {new Date(item.allotmentDate).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        </View>
        {item.vacatedDate && (
          <View style={acStyles.dateItem}>
            <Ionicons name={APP_ICONS.logout} size={11} color={colors.error} />
            <Text style={[acStyles.dateText, { color: colors.error }]}>
              {' '}
              Vacated:{' '}
              {new Date(item.vacatedDate).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </Text>
          </View>
        )}
      </View>
      {item.status?.toLowerCase() === 'allotted' && (
        <TouchableOpacity
          style={acStyles.deallocateBtn}
          onPress={() => onDeallocate(item.student!.id)}
          activeOpacity={0.7}
        >
          <Ionicons
            name={APP_ICONS.personRemove}
            size={13}
            color={colors.error}
          />
          <Text style={acStyles.deallocateBtnText}>Deallocate</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const acStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: spacing.lg,
    marginBottom: spacing.md,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: spacing.md,
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary + '22',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarInitial: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
  },
  studentInfo: { flex: 1 },
  studentName: { fontSize: 14, fontWeight: '700', color: colors.text },
  studentMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    borderRadius: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  chipText: { fontSize: 11, color: colors.primary, fontWeight: '600' },
  datesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  dateItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: { fontSize: 11, color: colors.textSecondary },
  deallocateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.error,
    backgroundColor: `${colors.error}10`,
  },
  deallocateBtnText: {
    fontSize: 12,
    color: colors.error,
    fontWeight: '600',
  },
});

function AllotmentsTab({
  allotments,
  onDeallocate,
}: {
  allotments: Allotment[];
  onDeallocate: (studentId: number) => void;
}) {
  const [selectedRoom, setSelectedRoom] = useState<number | null>(null);

  // Build unique room list from allotted records that have a room
  const rooms = useMemo(() => {
    const map = new Map<number, string>();
    allotments.forEach(a => {
      if (a.room && a.student) map.set(a.room.id, a.room.name);
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [allotments]);

  // Set default selection to first room
  useEffect(() => {
    if (rooms.length > 0 && selectedRoom === null) {
      setSelectedRoom(rooms[0].id);
    }
  }, [rooms]);

  const filtered = useMemo(() => {
    if (selectedRoom === null) return allotments.filter(a => a.student);
    return allotments.filter(a => a.student && a.room?.id === selectedRoom);
  }, [allotments, selectedRoom]);

  if (allotments.filter(a => a.student).length === 0) {
    return (
      <View style={atStyles.empty}>
        <Ionicons name={APP_ICONS.people} size={48} color={colors.border} />
        <Text style={atStyles.emptyText}>No allotments found</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Room sub-tabs */}
      <View style={atStyles.subTabWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={atStyles.subTabBar}
        >
          <TouchableOpacity
            style={[
              atStyles.subTab,
              selectedRoom === null && atStyles.subTabActive,
            ]}
            onPress={() => setSelectedRoom(null)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                atStyles.subTabText,
                selectedRoom === null && atStyles.subTabTextActive,
              ]}
            >
              All
            </Text>
          </TouchableOpacity>
          {rooms.map(room => (
            <TouchableOpacity
              key={room.id}
              style={[
                atStyles.subTab,
                selectedRoom === room.id && atStyles.subTabActive,
              ]}
              onPress={() => setSelectedRoom(room.id)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={APP_ICONS.home}
                size={11}
                color={
                  selectedRoom === room.id
                    ? colors.primary
                    : colors.textSecondary
                }
              />
              <Text
                style={[
                  atStyles.subTabText,
                  selectedRoom === room.id && atStyles.subTabTextActive,
                ]}
              >
                {' '}
                {room.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Allotment cards */}
      <ScrollView
        contentContainerStyle={atStyles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 ? (
          <View style={atStyles.empty}>
            <Text style={atStyles.emptyText}>No allotments for this room</Text>
          </View>
        ) : (
          filtered.map(item => (
            <AllotmentCard
              key={item.id}
              item={item}
              onDeallocate={onDeallocate}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const atStyles = StyleSheet.create({
  subTabWrapper: {
    height: 52,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  subTabBar: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    alignItems: 'center',
    height: '100%',
  },
  subTab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    height: 32,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  subTabActive: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}12`,
  },
  subTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  subTabTextActive: {
    color: colors.primary,
  },
  scroll: { padding: spacing.lg, paddingBottom: 40 },
  empty: { alignItems: 'center', paddingTop: 60, gap: spacing.md },
  emptyText: { fontSize: 15, color: colors.textSecondary },
});

// ─── Main screen ──────────────────────────────────────────────────────────────

export function HostelScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<StaffStackParamList>>();
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Tab
  const [activeTab, setActiveTab] = useState<'buildings' | 'allotments'>(
    'buildings',
  );

  // Allotments
  const [allotments, setAllotments] = useState<Allotment[]>([]);
  const [allotmentsLoading, setAllotmentsLoading] = useState(false);

  // Accordion state
  const [expandedBuilding, setExpandedBuilding] = useState<number | null>(null);
  const [expandedFloor, setExpandedFloor] = useState<number | null>(null);

  // Context for adding floor/room
  const [contextBuildingId, setContextBuildingId] = useState<number | null>(
    null,
  );
  const [contextFloorId, setContextFloorId] = useState<number | null>(null);

  // Modal visibility
  const [addBuildingModal, setAddBuildingModal] = useState(false);
  const [editBuildingModal, setEditBuildingModal] = useState(false);
  const [addFloorModal, setAddFloorModal] = useState(false);
  const [editFloorModal, setEditFloorModal] = useState(false);
  const [addRoomModal, setAddRoomModal] = useState(false);
  const [editRoomModal, setEditRoomModal] = useState(false);

  // Form state: building
  const [bldgName, setBldgName] = useState('');
  const [bldgDescription, setBldgDescription] = useState('');
  const [editBldgId, setEditBldgId] = useState<number | null>(null);

  // Form state: floor
  const [floorName, setFloorName] = useState('');
  const [editFlrId, setEditFlrId] = useState<number | null>(null);

  // Form state: room
  const [roomName, setRoomName] = useState('');
  const [roomCapacity, setRoomCapacity] = useState('');
  const [editRoomId, setEditRoomId] = useState<number | null>(null);

  // ── Loaders ────────────────────────────────────────────────────────────────

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await hostelApi.getBuildings();
      setBuildings(data ?? []);
    } catch (e) {
      Alert.alert('Error', getApiError(e, 'Failed to load hostel data'));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAllotments = useCallback(async () => {
    setAllotmentsLoading(true);
    try {
      const data = await hostelApi.getAllotments();
      setAllotments((data ?? []).filter(a => a.student !== null));
    } catch (e) {
      Alert.alert('Error', getApiError(e, 'Failed to load allotments'));
    } finally {
      setAllotmentsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (activeTab === 'allotments') loadAllotments();
  }, [activeTab, loadAllotments]);

  useEffect(() => {
    navigation.setOptions({
      headerRight:
        activeTab === 'buildings'
          ? () => (
              <TouchableOpacity
                onPress={openAddBuilding}
                style={{ marginRight: spacing.md }}
              >
                <Ionicons
                  name={APP_ICONS.add}
                  size={26}
                  color={colors.primary}
                />
              </TouchableOpacity>
            )
          : undefined,
    });
  }, [navigation, activeTab]);

  // ── Building handlers ──────────────────────────────────────────────────────

  const openAddBuilding = () => {
    setBldgName('');
    setBldgDescription('');
    setAddBuildingModal(true);
  };

  const openEditBuilding = (b: Building) => {
    setEditBldgId(b.id);
    setBldgName(b.name);
    setBldgDescription(b.description ?? '');
    setEditBuildingModal(true);
  };

  const handleAddBuilding = async () => {
    if (!bldgName.trim())
      return Alert.alert('Validation', 'Building name is required');
    setSubmitting(true);
    try {
      await hostelApi.createBuilding({
        name: bldgName.trim(),
        description: bldgDescription.trim(),
      });
      setAddBuildingModal(false);
      load();
    } catch (e) {
      Alert.alert('Error', getApiError(e, 'Failed to add building'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditBuilding = async () => {
    if (!bldgName.trim() || editBldgId == null) return;
    setSubmitting(true);
    try {
      await hostelApi.updateBuilding(editBldgId, {
        name: bldgName.trim(),
        description: bldgDescription.trim(),
      });
      setEditBuildingModal(false);
      load();
    } catch (e) {
      Alert.alert('Error', getApiError(e, 'Failed to update building'));
    } finally {
      setSubmitting(false);
    }
  };

  // ── Floor handlers ─────────────────────────────────────────────────────────

  const openAddFloor = (buildingId: number) => {
    setContextBuildingId(buildingId);
    setFloorName('');
    setAddFloorModal(true);
  };

  const openEditFloor = (floor: Floor) => {
    setEditFlrId(floor.id);
    setFloorName(floor.name);
    setEditFloorModal(true);
  };

  const handleAddFloor = async () => {
    if (!floorName.trim() || contextBuildingId == null)
      return Alert.alert('Validation', 'Floor name is required');
    setSubmitting(true);
    try {
      await hostelApi.createFloor({
        name: floorName.trim(),
        buildingId: contextBuildingId,
      });
      setAddFloorModal(false);
      load();
    } catch (e) {
      Alert.alert('Error', getApiError(e, 'Failed to add floor'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditFloor = async () => {
    if (!floorName.trim() || editFlrId == null) return;
    setSubmitting(true);
    try {
      await hostelApi.updateFloor(editFlrId, { name: floorName.trim() });
      setEditFloorModal(false);
      load();
    } catch (e) {
      Alert.alert('Error', getApiError(e, 'Failed to update floor'));
    } finally {
      setSubmitting(false);
    }
  };

  // ── Room handlers ──────────────────────────────────────────────────────────

  const openAddRoom = (floorId: number, buildingId: number) => {
    setContextFloorId(floorId);
    setContextBuildingId(buildingId);
    setRoomName('');
    setRoomCapacity('');
    setAddRoomModal(true);
  };

  const openEditRoom = (room: Room) => {
    setEditRoomId(room.id);
    setRoomName(room.name);
    setRoomCapacity(room.capacity != null ? String(room.capacity) : '');
    setEditRoomModal(true);
  };

  const handleAddRoom = async () => {
    if (!roomName.trim() || contextFloorId == null)
      return Alert.alert('Validation', 'Room name is required');
    setSubmitting(true);
    try {
      await hostelApi.createRoom({
        name: roomName.trim(),
        capacity: roomCapacity ? parseInt(roomCapacity, 10) : undefined,
        floorId: contextFloorId,
        buildingId: contextBuildingId,
      });
      setAddRoomModal(false);
      load();
    } catch (e) {
      Alert.alert('Error', getApiError(e, 'Failed to add room'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditRoom = async () => {
    if (!roomName.trim() || editRoomId == null) return;
    setSubmitting(true);
    try {
      await hostelApi.updateRoom(editRoomId, {
        name: roomName.trim(),
        capacity: roomCapacity ? parseInt(roomCapacity, 10) : undefined,
      });
      setEditRoomModal(false);
      load();
    } catch (e) {
      Alert.alert('Error', getApiError(e, 'Failed to update room'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRoom = (room: Room) => {
    Alert.alert('Delete Room', `Delete "${room.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await hostelApi.deleteRoom(room.id);
            load();
          } catch (e) {
            Alert.alert('Error', getApiError(e, 'Failed to delete room'));
          }
        },
      },
    ]);
  };

  const handleDeleteFloor = (floor: Floor) => {
    Alert.alert('Delete Floor', `Delete "${floor.name}" and all its rooms?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await hostelApi.deleteFloor(floor.id);
            load();
          } catch (e) {
            Alert.alert('Error', getApiError(e, 'Failed to delete floor'));
          }
        },
      },
    ]);
  };

  const handleDeleteBuilding = (building: Building) => {
    Alert.alert(
      'Delete Building',
      `Delete "${building.name}" and all its floors?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await hostelApi.deleteBuilding(building.id);
              load();
            } catch (e) {
              Alert.alert('Error', getApiError(e, 'Failed to delete building'));
            }
          },
        },
      ],
    );
  };

  const handleDeallocate = (studentId: number) => {
    Alert.alert(
      'Deallocate Room',
      'Are you sure you want to remove this student from the room?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deallocate',
          style: 'destructive',
          onPress: async () => {
            try {
              await hostelApi.deallocateStudent(studentId);
              loadAllotments();
            } catch (e) {
              Alert.alert('Error', getApiError(e, 'Failed to deallocate room'));
            }
          },
        },
      ],
    );
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safe}>
      {/* Tab bar */}
      <View style={styles.tabBar}>
        {(['buildings', 'allotments'] as const).map(tab => (
          <TouchableOpacity
            activeOpacity={0.9}
            key={tab}
            style={[styles.tabItem, activeTab === tab && styles.tabItemActive]}
            onPress={() => setActiveTab(tab)}
          >
            <View style={styles.tabInner}>
              <Ionicons
                name={
                  tab === 'buildings' ? APP_ICONS.business : APP_ICONS.people
                }
                size={15}
                color={
                  activeTab === tab ? colors.primary : colors.textSecondary
                }
              />
              <Text
                style={[
                  styles.tabLabel,
                  activeTab === tab && styles.tabLabelActive,
                ]}
              >
                {tab === 'buildings' ? ' Buildings' : ' Allotments'}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Buildings tab */}
      {activeTab === 'buildings' ? (
        loading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            {buildings.length === 0 && (
              <View style={styles.empty}>
                <Ionicons
                  name={APP_ICONS.business}
                  size={48}
                  color={colors.border}
                />
                <Text style={styles.emptyText}>No buildings added yet</Text>
              </View>
            )}

            {buildings.map(building => {
              const floorCount = building.floors?.length ?? 0;
              const totalRooms =
                building.floors?.reduce(
                  (acc, f) => acc + (f.rooms?.length ?? 0),
                  0,
                ) ?? 0;
              const totalCapacity =
                building.floors?.reduce(
                  (acc, f) =>
                    acc +
                    (f.rooms?.reduce((ra, r) => ra + (r.capacity ?? 0), 0) ??
                      0),
                  0,
                ) ?? 0;
              const isBldgExpanded = expandedBuilding === building.id;

              return (
                <View key={building.id} style={styles.buildingCard}>
                  {/* Building header row */}
                  <TouchableOpacity
                    activeOpacity={0.9}
                    style={styles.buildingHeader}
                    onPress={() =>
                      setExpandedBuilding(isBldgExpanded ? null : building.id)
                    }
                  >
                    <View style={styles.buildingInfo}>
                      <Text style={styles.buildingName}>{building.name}</Text>
                      {building.description ? (
                        <Text style={styles.buildingDescription}>
                          {building.description}
                        </Text>
                      ) : null}
                      <View style={styles.buildingMeta}>
                        <Text style={styles.metaText}>
                          {floorCount} floor{floorCount !== 1 ? 's' : ''}
                        </Text>
                        <Text style={styles.metaDot}>·</Text>
                        <Text style={styles.metaText}>{totalRooms} rooms</Text>
                        <Text style={styles.metaDot}>·</Text>
                        <Text style={styles.metaText}>cap {totalCapacity}</Text>
                      </View>
                    </View>
                    <View style={styles.rowActions}>
                      <TouchableOpacity
                        activeOpacity={0.9}
                        style={styles.editIcon}
                        onPress={() => openEditBuilding(building)}
                      >
                        <Ionicons
                          name={APP_ICONS.edit}
                          size={15}
                          color={colors.primary}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        activeOpacity={0.9}
                        style={styles.deleteIcon}
                        onPress={() => handleDeleteBuilding(building)}
                      >
                        <Ionicons
                          name={APP_ICONS.trash}
                          size={15}
                          color={colors.error}
                        />
                      </TouchableOpacity>
                      <Ionicons
                        name={
                          isBldgExpanded
                            ? APP_ICONS.chevronUp
                            : APP_ICONS.chevronDown
                        }
                        size={16}
                        color={colors.textSecondary}
                      />
                    </View>
                  </TouchableOpacity>

                  {/* Floors */}
                  {isBldgExpanded && (
                    <View style={styles.floorsContainer}>
                      <TouchableOpacity
                        activeOpacity={0.9}
                        style={styles.addFloorBtn}
                        onPress={() => openAddFloor(building.id)}
                      >
                        <Text style={styles.addFloorText}>+ Add Floor</Text>
                      </TouchableOpacity>

                      {(building.floors ?? []).map(floor => {
                        const isFloorExpanded = expandedFloor === floor.id;
                        return (
                          <View key={floor.id} style={styles.floorCard}>
                            {/* Floor row */}
                            <TouchableOpacity
                              activeOpacity={0.9}
                              style={styles.floorRow}
                              onPress={() =>
                                setExpandedFloor(
                                  isFloorExpanded ? null : floor.id,
                                )
                              }
                            >
                              <View style={styles.floorInfo}>
                                <Text style={styles.floorName}>
                                  {floor.name}
                                </Text>
                                <Text style={styles.floorMeta}>
                                  {floor.rooms?.length ?? 0} rooms
                                </Text>
                              </View>
                              <View style={styles.rowActions}>
                                <TouchableOpacity
                                  activeOpacity={0.9}
                                  style={styles.editIcon}
                                  onPress={() => openEditFloor(floor)}
                                >
                                  <Ionicons
                                    name={APP_ICONS.edit}
                                    size={15}
                                    color={colors.primary}
                                  />
                                </TouchableOpacity>
                                <TouchableOpacity
                                  activeOpacity={0.9}
                                  style={styles.deleteIcon}
                                  onPress={() => handleDeleteFloor(floor)}
                                >
                                  <Ionicons
                                    name={APP_ICONS.trash}
                                    size={15}
                                    color={colors.error}
                                  />
                                </TouchableOpacity>
                                <TouchableOpacity
                                  activeOpacity={0.9}
                                  style={styles.addRoomIconBtn}
                                  onPress={() =>
                                    openAddRoom(floor.id, building.id)
                                  }
                                >
                                  <Ionicons
                                    name={APP_ICONS.add}
                                    size={18}
                                    color={colors.white}
                                  />
                                </TouchableOpacity>
                                <Ionicons
                                  name={
                                    isFloorExpanded
                                      ? APP_ICONS.chevronUp
                                      : APP_ICONS.chevronDown
                                  }
                                  size={16}
                                  color={colors.textSecondary}
                                />
                              </View>
                            </TouchableOpacity>

                            {/* Rooms */}
                            {isFloorExpanded && (
                              <View style={styles.roomsContainer}>
                                {(floor.rooms ?? []).length === 0 && (
                                  <Text style={styles.noRooms}>
                                    No rooms yet
                                  </Text>
                                )}
                                {(floor.rooms ?? []).map(room => (
                                  <View key={room.id} style={styles.roomRow}>
                                    <View style={styles.roomInfo}>
                                      <Text style={styles.roomName}>
                                        {room.name}
                                      </Text>
                                      {room.capacity != null && (
                                        <Text style={styles.roomCapacity}>
                                          Cap: {room.capacity}
                                        </Text>
                                      )}
                                    </View>
                                    <View style={styles.rowActions}>
                                      <StatusBadge status={room.status} />
                                      <TouchableOpacity
                                        activeOpacity={0.9}
                                        style={[
                                          styles.editIcon,
                                          { marginLeft: spacing.sm },
                                        ]}
                                        onPress={() => openEditRoom(room)}
                                      >
                                        <Ionicons
                                          name={APP_ICONS.edit}
                                          size={15}
                                          color={colors.primary}
                                        />
                                      </TouchableOpacity>
                                      <TouchableOpacity
                                        activeOpacity={0.9}
                                        style={[
                                          styles.deleteIcon,
                                          { marginLeft: spacing.sm },
                                        ]}
                                        onPress={() => handleDeleteRoom(room)}
                                      >
                                        <Ionicons
                                          name={APP_ICONS.trash}
                                          size={15}
                                          color={colors.error}
                                        />
                                      </TouchableOpacity>
                                    </View>
                                  </View>
                                ))}
                              </View>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
        )
      ) : allotmentsLoading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <AllotmentsTab
          allotments={allotments}
          onDeallocate={handleDeallocate}
        />
      )}
      {/* ── Modals ── */}

      <ModalForm
        visible={addBuildingModal}
        title="Add Building"
        onClose={() => setAddBuildingModal(false)}
        onSubmit={handleAddBuilding}
        submitting={submitting}
      >
        <LabeledInput
          label="Name"
          value={bldgName}
          onChangeText={setBldgName}
          placeholder="e.g. Block A"
        />
        <LabeledInput
          label="Description"
          value={bldgDescription}
          onChangeText={setBldgDescription}
          placeholder="Building description"
        />
      </ModalForm>

      <ModalForm
        visible={editBuildingModal}
        title="Edit Building"
        onClose={() => setEditBuildingModal(false)}
        onSubmit={handleEditBuilding}
        submitting={submitting}
      >
        <LabeledInput
          label="Name"
          value={bldgName}
          onChangeText={setBldgName}
          placeholder="e.g. Block A"
        />
        <LabeledInput
          label="Description"
          value={bldgDescription}
          onChangeText={setBldgDescription}
          placeholder="Building description"
        />
      </ModalForm>

      <ModalForm
        visible={addFloorModal}
        title="Add Floor"
        onClose={() => setAddFloorModal(false)}
        onSubmit={handleAddFloor}
        submitting={submitting}
      >
        <LabeledInput
          label="Floor Name"
          value={floorName}
          onChangeText={setFloorName}
          placeholder="e.g. Ground Floor"
        />
      </ModalForm>

      <ModalForm
        visible={editFloorModal}
        title="Edit Floor"
        onClose={() => setEditFloorModal(false)}
        onSubmit={handleEditFloor}
        submitting={submitting}
      >
        <LabeledInput
          label="Floor Name"
          value={floorName}
          onChangeText={setFloorName}
          placeholder="e.g. Ground Floor"
        />
      </ModalForm>

      <ModalForm
        visible={addRoomModal}
        title="Add Room"
        onClose={() => setAddRoomModal(false)}
        onSubmit={handleAddRoom}
        submitting={submitting}
      >
        <LabeledInput
          label="Room Name"
          value={roomName}
          onChangeText={setRoomName}
          placeholder="e.g. 101"
        />
        <LabeledInput
          label="Capacity"
          value={roomCapacity}
          onChangeText={setRoomCapacity}
          placeholder="e.g. 4"
          keyboardType="numeric"
        />
      </ModalForm>

      <ModalForm
        visible={editRoomModal}
        title="Edit Room"
        onClose={() => setEditRoomModal(false)}
        onSubmit={handleEditRoom}
        submitting={submitting}
      >
        <LabeledInput
          label="Room Name"
          value={roomName}
          onChangeText={setRoomName}
          placeholder="e.g. 101"
        />
        <LabeledInput
          label="Capacity"
          value={roomCapacity}
          onChangeText={setRoomCapacity}
          placeholder="e.g. 4"
          keyboardType="numeric"
        />
      </ModalForm>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  addBtn: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  addBtnText: { fontSize: 13, color: colors.white, fontWeight: '600' },

  deleteIcon: {
    backgroundColor: `${colors.error}15`,
    borderRadius: 6,
    padding: 6,
  },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabItem: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: { borderBottomColor: colors.primary },
  tabInner: { flexDirection: 'row', alignItems: 'center' },
  tabLabel: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  tabLabelActive: { color: colors.primary },

  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: spacing.lg, paddingBottom: 40 },

  empty: { alignItems: 'center', paddingTop: 80, gap: spacing.md },
  emptyText: { fontSize: 15, color: colors.textSecondary },

  buildingCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    marginBottom: spacing.md,
    overflow: 'hidden',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  buildingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
  },
  buildingInfo: { flex: 1 },
  buildingName: { fontSize: 16, fontWeight: '700', color: colors.text },
  buildingDescription: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  buildingMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  metaText: { fontSize: 12, color: colors.textSecondary },
  metaDot: { fontSize: 12, color: colors.textSecondary, marginHorizontal: 4 },

  rowActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  editIcon: { backgroundColor: '#EEF2FF', borderRadius: 6, padding: 6 },

  floorsContainer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.md,
  },
  addFloorBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.primary,
    marginBottom: spacing.sm,
  },
  addFloorText: { fontSize: 12, color: colors.primary, fontWeight: '600' },

  floorCard: {
    backgroundColor: colors.background,
    borderRadius: 10,
    marginBottom: spacing.sm,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  floorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
  },
  floorInfo: { flex: 1 },
  floorName: { fontSize: 14, fontWeight: '600', color: colors.text },
  floorMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  addRoomIconBtn: {
    backgroundColor: colors.primary,
    borderRadius: 5,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },

  roomsContainer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.sm,
  },
  noRooms: { fontSize: 12, color: colors.textSecondary, padding: spacing.sm },
  roomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  roomInfo: { flex: 1 },
  roomName: { fontSize: 13, fontWeight: '600', color: colors.text },
  roomCapacity: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
});
