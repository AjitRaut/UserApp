import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { StaffStackParamList } from '../../app/navigators/StaffNavigator';
import {
  masterdataApi,
  type DashboardData,
} from '../../services/api/masterdata';
import { StatCard } from '../../components/StatCard';
import { SectionHeader } from '../../components/SectionHeader';
import { Loader } from '../../components/Loader';
import { ErrorView } from '../../components/ErrorView';
import { useAuth } from '../../hooks/useAuth';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import Ionicons from '@react-native-vector-icons/ionicons';
import { APP_ICONS } from '@/constants/icons';

type Nav = NativeStackNavigationProp<StaffStackParamList>;

function formatNumber(n: number | undefined): string {
  if (n == null) return '0';
  return n.toLocaleString('en-IN');
}

function formatCurrency(n: number | undefined): string {
  if (n == null) return '₹0';
  return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

export function DashboardScreen() {
  const navigation = useNavigation<Nav>();
  const { user } = useAuth();
  const firstName = user?.firstName ?? 'there';

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      setError(null);
      const data = await masterdataApi.getDashboard();
      setDashboardData(data);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load(true);
  }, [load]);

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={styles.safe}>
        <Loader visible text="Loading dashboard..." />
      </SafeAreaView>
    );
  }

  if (error && !dashboardData) {
    return (
      <SafeAreaView style={styles.safe}>
        <ErrorView message={error} onRetry={() => load()} />
      </SafeAreaView>
    );
  }

  const d = dashboardData ?? {};

  const quickActions: Array<{
    label: string;
    icon: string;
    color: string;
    onPress: () => void;
  }> = [
    {
      label: 'Students',
      icon: APP_ICONS.people,
      color: '#EEF2FF',
      onPress: () => navigation.navigate('StaffTabs', { screen: 'Students' }),
    },
    {
      label: 'Attendance',
      icon: APP_ICONS.calendar,
      color: '#FFF7ED',
      onPress: () => navigation.navigate('StaffAttendance'),
    },
    {
      label: 'Transactions',
      icon: APP_ICONS.card,
      color: '#F0FDF4',
      onPress: () => navigation.navigate('TransactionList'),
    },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Dashboard</Text>
          <Text style={styles.greeting}>Hello, {firstName} 👋</Text>
        </View>

        {/* Stats grid */}
        <SectionHeader title="Overview" style={styles.sectionHeader} />
        <View style={styles.grid}>
          <StatCard
            label="Total Students"
            value={formatNumber(d.totalStudents)}
            icon={
              <Ionicons
                name={APP_ICONS.people}
                size={22}
                color={colors.primary}
              />
            }
            color={colors.primary}
            style={styles.gridItem}
          />
          <StatCard
            label="Active Students"
            value={formatNumber(d.activeStudents)}
            icon={
              <Ionicons
                name={APP_ICONS.check}
                size={22}
                color={colors.success}
              />
            }
            color={colors.success}
            style={styles.gridItem}
          />
          <StatCard
            label="Total Staff"
            value={formatNumber(d.totalStaff)}
            icon={
              <Ionicons
                name={APP_ICONS.briefcase}
                size={22}
                color={colors.warning}
              />
            }
            color={colors.warning}
            style={styles.gridItem}
          />
          <StatCard
            label="Pending Fees"
            value={formatCurrency(d.pendingFees)}
            icon={
              <Ionicons
                name={APP_ICONS.hourglass}
                size={22}
                color={colors.error}
              />
            }
            color={colors.error}
            style={styles.gridItem}
          />
          <StatCard
            label="Total Revenue"
            value={formatCurrency(d.totalRevenue)}
            icon={
              <Ionicons
                name={APP_ICONS.cash}
                size={22}
                color={colors.success}
              />
            }
            color={colors.success}
            style={styles.gridItemFull}
          />
        </View>

        {/* Quick Actions */}
        <SectionHeader title="Quick Actions" style={styles.sectionHeader} />
        <View style={styles.actionsRow}>
          {quickActions.map(action => (
            <TouchableOpacity
              key={action.label}
              style={[styles.actionBtn, { backgroundColor: action.color }]}
              onPress={action.onPress}
              activeOpacity={0.75}
            >
              <Ionicons
                name={action.icon as any}
                size={26}
                color={colors.text}
                style={{ marginBottom: 4 }}
              />
              <Text style={styles.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Payments summary */}
        {d.recentPayments != null && (
          <>
            <SectionHeader
              title="Recent Activity"
              style={styles.sectionHeader}
            />
            <View style={styles.recentCard}>
              <Text style={styles.recentLabel}>Recent Payments</Text>
              <Text style={styles.recentValue}>
                {typeof d.recentPayments === 'number'
                  ? formatNumber(d.recentPayments)
                  : Array.isArray(d.recentPayments)
                  ? d.recentPayments.length
                  : '–'}
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: 40 },
  header: { marginBottom: spacing.xl },
  title: { fontSize: 26, fontWeight: '700', color: colors.text },
  greeting: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  sectionHeader: { marginTop: spacing.lg, marginBottom: spacing.sm },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  gridItem: { width: '47.5%' },
  gridItemFull: { width: '100%' },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  actionEmoji: { fontSize: 26, marginBottom: 4 },
  actionLabel: { fontSize: 12, fontWeight: '600', color: colors.text },
  recentCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  recentLabel: { fontSize: 14, color: colors.text, fontWeight: '500' },
  recentValue: { fontSize: 18, fontWeight: '700', color: colors.primary },
});
