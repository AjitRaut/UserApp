import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator';
import { studentApi } from '../../../services/api/student';
import type { Student } from '../../../services/api/student';
import { ListCard } from '../../../components/ListCard';
import { SearchBar } from '../../../components/SearchBar';
import { EmptyState } from '../../../components/EmptyState';
import { Loader } from '../../../components/Loader';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { AddStudentModal } from './AddStudentModal';
import Ionicons from '@react-native-vector-icons/ionicons';
import { APP_ICONS } from '@/constants/icons';

type Nav = NativeStackNavigationProp<StaffStackParamList>;
const PAGE_SIZE = 15;

const AVATAR_COLORS = [
  colors.primary,
  colors.secondary,
  '#0891B2',
  colors.success,
  colors.warning,
  colors.error,
];

function statusBadge(status?: string): { label: string; color: string } {
  const s = (status ?? '').toLowerCase();
  if (s === 'enrolled' || s === 'active')
    return { label: 'Enrolled', color: colors.success };
  if (s === 'inactive' || s === 'left')
    return { label: 'Inactive', color: colors.error };
  return { label: status ?? 'Unknown', color: colors.textSecondary };
}

export function StudentListScreen() {
  const isFirstRender = useRef(true);
  const navigation = useNavigation<Nav>();
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentSearch = useRef('');

  const load = useCallback(
    async (
      pageNum: number,
      term: string,
      append: boolean,
      isRefresh = false,
    ) => {
      try {
        if (pageNum === 1 && !isRefresh) setLoading(true);
        else if (pageNum > 1) setLoadingMore(true);
        setError(null);
        const data = await studentApi.filterStudents(
          pageNum,
          PAGE_SIZE,
          term || undefined,
        );
        const results: Student[] = (data as any)?.results ?? [];
        setStudents(prev => (append ? [...prev, ...results] : results));
        setTotalPages((data as any)?.pages ?? 1);
        setPage(pageNum);
      } catch (e: any) {
        setError(e?.message ?? 'Failed to load students');
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    load(1, '', false);
  }, [load]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (searchTimer.current) clearTimeout(searchTimer.current);

    searchTimer.current = setTimeout(() => {
      currentSearch.current = search;
      load(1, search, false);
    }, 400);

    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, [search, load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load(1, currentSearch.current, false, true);
  }, [load]);

  const onEndReached = () => {
    if (!loadingMore && !loading && page < totalPages) {
      load(page + 1, currentSearch.current, true);
    }
  };

  const handleSaved = () => {
    setAddModalVisible(false);
    load(1, currentSearch.current, false);
  };

  const handleDelete = (item: Student) => {
    Alert.alert(
      'Delete Student',
      `Are you sure you want to delete ${item.firstName} ${item.lastName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await studentApi.deleteStudent(item.id);
              load(1, currentSearch.current, false);
            } catch (e: any) {
              Alert.alert('Error', e?.message ?? 'Failed to delete student');
            }
          },
        },
      ],
    );
  };

  if (loading && !refreshing)
    return <Loader visible text="Loading students..." />;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.searchWrap}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name, roll no..."
        />
      </View>
      {error ? (
        <View style={styles.center}>
          <Text style={styles.errText}>{error}</Text>
          <TouchableOpacity onPress={() => load(1, '', false)}>
            <Text style={styles.retry}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={students}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          onEndReached={onEndReached}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                style={styles.footer}
                size="small"
                color={colors.primary}
              />
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              icon="🎓"
              title="No students found"
              subtitle={
                search ? `No results for "${search}"` : 'No students yet'
              }
            />
          }
          renderItem={({ item }) => {
            const name = `${item.firstName} ${item.lastName}`;
            const badge = statusBadge(item.status);
            const avatarColor =
              AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
            const initials = name
              .split(' ')
              .map(n => n[0])
              .join('')
              .toUpperCase()
              .slice(0, 2);

            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() =>
                  navigation.navigate('StudentDetail', { studentId: item.id })
                }
                activeOpacity={0.75}
              >
                <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
                  <Text style={styles.avatarText}>{initials}</Text>
                </View>

                <View style={styles.info}>
                  <Text style={styles.name} numberOfLines={1}>
                    {name}
                  </Text>
                  <View style={styles.metaRow}>
                    <Ionicons
                      name={APP_ICONS.receipt}
                      size={12}
                      color={colors.textSecondary}
                    />
                    <Text style={styles.metaText}>Roll: {item.rollNo}</Text>
                  </View>
                  {item.phone ? (
                    <View style={styles.metaRow}>
                      <Ionicons
                        name={APP_ICONS.call}
                        size={12}
                        color={colors.textSecondary}
                      />
                      <Text style={styles.metaText}>{item.phone}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.rightCol}>
                  <View
                    style={[
                      styles.badgePill,
                      { backgroundColor: `${badge.color}18` },
                    ]}
                  >
                    <Text style={[styles.badgeText, { color: badge.color }]}>
                      {badge.label}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDelete(item)}
                    activeOpacity={0.7}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Ionicons
                      name={APP_ICONS.trash}
                      size={15}
                      color={colors.error}
                    />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setAddModalVisible(true)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <AddStudentModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        onSaved={handleSaved}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  searchWrap: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  list: { paddingHorizontal: spacing.lg, paddingBottom: 80, gap: spacing.sm },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  errText: {
    fontSize: 14,
    color: colors.error,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  retry: { fontSize: 14, color: colors.primary, fontWeight: '600' },
  footer: { paddingVertical: spacing.lg },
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
  fabText: { fontSize: 28, color: colors.white, lineHeight: 32 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  cardWrap: {
    flex: 1,
  },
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
    gap: spacing.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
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
  rightCol: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginLeft: spacing.sm,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  deleteBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: `${colors.error}15`,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
