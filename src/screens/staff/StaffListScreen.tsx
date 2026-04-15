import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { StaffStackParamList } from '../../app/navigators/StaffNavigator';
import { employeeApi, filterEmployees } from '../../services/api';
import type { Employee } from '../../services/api';
import { SearchBar } from '../../components/SearchBar';
import { EmptyState } from '../../components/EmptyState';
import { Loader } from '../../components/Loader';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { AddEmployeeModal } from './AddStaffModal';
import Ionicons from '@react-native-vector-icons/ionicons';
import { APP_ICONS } from '@/constants/icons';

type Nav = NativeStackNavigationProp<StaffStackParamList>;

const PAGE_SIZE = 20;

const getInitials = (name: string) =>
  name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

const AVATAR_COLORS = [
  '#4F46E5',
  '#7C3AED',
  '#0891B2',
  '#059669',
  '#D97706',
  '#DC2626',
];
const getAvatarColor = (name: string) =>
  AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];

export function StaffListScreen() {
  const isFirstRender = useRef(true);
  const navigation = useNavigation<Nav>();

  const [search, setSearch] = useState('');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentSearch = useRef('');

  const loadEmployees = useCallback(
    async (pageNum: number, searchTerm: string, append: boolean) => {
      try {
        if (pageNum === 1) setLoading(true);
        else setLoadingMore(true);
        setError(null);

        const data = await filterEmployees(
          pageNum,
          PAGE_SIZE,
          searchTerm || undefined,
        );
        const results = data.results ?? [];

        setEmployees(prev => (append ? [...prev, ...results] : results));
        setTotalPages(data.pages ?? 1);
        setPage(pageNum);
      } catch (e: any) {
        setError(e?.message ?? 'Failed to load staff');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  useEffect(() => {
    loadEmployees(1, '', false);
  }, [loadEmployees]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      currentSearch.current = search;
      loadEmployees(1, search, false);
    }, 400);
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, [search, loadEmployees]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => (navigation as any).navigate('StaffAttendance')}
          style={styles.headerBtn}
        >
          <Text style={styles.headerBtnText}>Attendance</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const handleSaved = () => {
    setAddModalVisible(false);
    setEditingEmployee(null);
    loadEmployees(1, currentSearch.current, false);
  };

  const handleDelete = async (employee: Employee) => {
    Alert.alert(
      'Delete Staff',
      `Are you sure you want to delete ${employee.firstName} ${employee.lastName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await employeeApi.deleteEmployee(employee.id);
              loadEmployees(1, currentSearch.current, false);
            } catch (e: any) {
              Alert.alert('Error', e?.message ?? 'Failed to delete staff');
            }
          },
        },
      ],
    );
  };

  const handleLoadMore = () => {
    if (!loadingMore && !loading && page < totalPages) {
      loadEmployees(page + 1, currentSearch.current, true);
    }
  };

  const getStatusBadge = (status?: string) => {
    const s = (status ?? '').toLowerCase();
    if (s === 'active')
      return {
        label: 'Active',
        color: colors.success,
        bg: `${colors.success}18`,
      };
    if (s === 'inactive')
      return {
        label: 'Inactive',
        color: colors.error,
        bg: `${colors.error}18`,
      };
    return {
      label: status ?? 'Unknown',
      color: colors.textSecondary,
      bg: `${colors.textSecondary}18`,
    };
  };

  const renderItem = ({ item }: { item: Employee }) => {
    const fullName = `${item.firstName} ${item.lastName}`;
    const badge = getStatusBadge(item.status);
    const avatarColor = getAvatarColor(fullName);
    const initials = getInitials(fullName);
    const staffType = item?.type?.type ?? 'Staff';

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() =>
          (navigation as any).navigate('StaffDetail', { staffId: item.id })
        }
        activeOpacity={0.75}
      >
        {/* Avatar */}
        <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>

        {/* Main info */}
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {fullName}
          </Text>
          <View style={styles.metaRow}>
            <Ionicons
              name="briefcase-outline"
              size={12}
              color={colors.textSecondary}
            />
            <Text style={styles.metaText}>{staffType}</Text>
          </View>
          {item.phone ? (
            <View style={styles.metaRow}>
              <Ionicons
                name="call-outline"
                size={12}
                color={colors.textSecondary}
              />
              <Text style={styles.metaText}>{item.phone}</Text>
            </View>
          ) : null}
        </View>

        {/* Right column: badge + edit */}
        <View style={styles.rightCol}>
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.badgeText, { color: badge.color }]}>
              {badge.label}
            </Text>
          </View>
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => setEditingEmployee(item)}
              activeOpacity={0.7}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ionicons
                name={APP_ICONS.edit}
                size={15}
                color={colors.primary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => handleDelete(item)}
              activeOpacity={0.7}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ionicons name={APP_ICONS.trash} size={15} color={colors.error} />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footer}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  };

  if (loading) return <Loader visible text="Loading staff..." />;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.searchContainer}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search staff by name..."
        />
      </View>

      {error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => loadEmployees(1, search, false)}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={employees}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={
            !loading ? (
              <EmptyState
                icon="👥"
                title="No staff found"
                subtitle={
                  search ? `No results for "${search}"` : 'No staff members yet'
                }
              />
            ) : null
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setAddModalVisible(true)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <AddEmployeeModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        onSaved={handleSaved}
      />
      <AddEmployeeModal
        visible={editingEmployee !== null}
        employee={editingEmployee ?? undefined}
        onClose={() => setEditingEmployee(null)}
        onSaved={handleSaved}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.sm,
  },

  // ── Card ──────────────────────────────────────────
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    shadowColor: colors.black,
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },

  // ── Avatar ────────────────────────────────────────
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // ── Info ──────────────────────────────────────────
  info: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: colors.textSecondary,
  },

  // ── Right column ──────────────────────────────────
  rightCol: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginLeft: spacing.sm,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  editBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: `${colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  deleteBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: `${colors.error}15`,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Misc ──────────────────────────────────────────
  footer: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  errorText: {
    fontSize: 14,
    color: colors.error,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  retryText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
  headerBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  headerBtnText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  fabText: {
    fontSize: 28,
    color: colors.white,
    lineHeight: 32,
  },
});
