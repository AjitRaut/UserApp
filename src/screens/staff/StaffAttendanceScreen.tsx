import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {
  filterEmployees,
  getAttendanceByDate,
  addAttendance,
} from '../../services/api';
import type { Employee, AttendanceRecord } from '../../services/api';
import { Loader } from '../../components/Loader';
import { EmptyState } from '../../components/EmptyState';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

type AttendanceStatus = 'present' | 'absent' | 'leave';

const STATUS_OPTIONS: { key: AttendanceStatus; label: string }[] = [
  { key: 'present', label: 'Present' },
  { key: 'absent', label: 'Absent' },
  { key: 'leave', label: 'Leave' },
];

function formatApiDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function StaffAttendanceScreen() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendanceMap, setAttendanceMap] = useState<
    Record<number, AttendanceStatus>
  >({});
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load employees once on mount
  useEffect(() => {
    loadEmployees();
  }, []);

  // Load attendance when date changes
  useEffect(() => {
    if (!loadingEmployees) {
      loadAttendanceForDate(selectedDate);
    }
  }, [selectedDate, loadingEmployees]);

  const loadEmployees = async () => {
    try {
      setLoadingEmployees(true);
      setError(null);
      const data = await filterEmployees(1, 100);
      setEmployees(data.results ?? []);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load employees');
    } finally {
      setLoadingEmployees(false);
    }
  };

  const loadAttendanceForDate = async (date: Date) => {
    const dateStr = formatApiDate(date);
    try {
      setLoadingAttendance(true);
      const records: AttendanceRecord[] = await getAttendanceByDate(dateStr);
      const map: Record<number, AttendanceStatus> = {};
      if (Array.isArray(records)) {
        records.forEach(rec => {
          const status = (rec.status ?? '').toLowerCase() as AttendanceStatus;
          if (['present', 'absent', 'leave'].includes(status)) {
            map[rec.employeeId] = status;
          }
        });
      }
      setAttendanceMap(map);
    } catch {
      // Non-fatal: just leave map empty for this date
      setAttendanceMap({});
    } finally {
      setLoadingAttendance(false);
    }
  };

  const handlePrevDay = () => setSelectedDate(prev => addDays(prev, -1));
  const handleNextDay = () => {
    const next = addDays(selectedDate, 1);
    // Prevent navigating to future dates beyond today
    if (next <= today) setSelectedDate(next);
  };

  const isNextDisabled = isSameDay(selectedDate, today);

  const handleStatusChange = useCallback(
    async (employeeId: number, status: AttendanceStatus) => {
      setAttendanceMap(prev => ({ ...prev, [employeeId]: status }));
      const dateStr = formatApiDate(selectedDate);
      try {
        await addAttendance({ date: dateStr, employeeId, status });
      } catch (e: any) {
        Alert.alert('Error', e?.message ?? 'Failed to save attendance.');
      }
    },
    [selectedDate],
  );

  const renderItem = ({ item }: { item: Employee }) => {
    const fullName = `${item?.firstName} ${item?.lastName}`;
    const currentStatus = attendanceMap[item?.id];

    return (
      <View style={styles.employeeItem}>
        <View style={styles.employeeInfo}>
          <View style={styles.employeeAvatar}>
            <Text style={styles.employeeAvatarText}>
              {fullName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={styles.employeeName} numberOfLines={1}>
              {fullName}
            </Text>
            <Text style={styles.employeeType} numberOfLines={1}>
              {item?.type?.type ?? 'Staff'}
            </Text>
          </View>
        </View>
        <View style={styles.statusButtons}>
          {STATUS_OPTIONS.map(opt => {
            const isSelected = currentStatus === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[
                  styles.statusBtn,
                  isSelected && styles[`statusBtn_${opt.key}`],
                ]}
                onPress={() => handleStatusChange(item?.id, opt.key)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.statusBtnText,
                    isSelected && styles[`statusBtnText_${opt.key}`],
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  if (loadingEmployees) {
    return <Loader visible text="Loading employees..." />;
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* Date Selector */}
      <View style={styles.dateSelectorRow}>
        <TouchableOpacity onPress={handlePrevDay} style={styles.arrowBtn}>
          <Text style={styles.arrowText}>‹</Text>
        </TouchableOpacity>
        <View style={styles.dateCenter}>
          <Text style={styles.dateText}>{formatDisplayDate(selectedDate)}</Text>
          {loadingAttendance ? (
            <ActivityIndicator
              size="small"
              color={colors.primary}
              style={{ marginTop: 2 }}
            />
          ) : null}
        </View>
        <TouchableOpacity
          onPress={handleNextDay}
          style={[styles.arrowBtn, isNextDisabled && styles.arrowBtnDisabled]}
          disabled={isNextDisabled}
        >
          <Text
            style={[
              styles.arrowText,
              isNextDisabled && styles.arrowTextDisabled,
            ]}
          >
            ›
          </Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={loadEmployees}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={employees}
            keyExtractor={item => String(item?.id)}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="👥"
                title="No employees found"
                subtitle="No staff members to mark attendance for"
              />
            }
          />

        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  dateSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  arrowBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: '#EEF2FF',
  },
  arrowBtnDisabled: {
    backgroundColor: colors.border,
  },
  arrowText: {
    fontSize: 28,
    color: colors.primary,
    lineHeight: 32,
    fontWeight: '300',
  },
  arrowTextDisabled: {
    color: colors.textSecondary,
  },
  dateCenter: {
    flex: 1,
    alignItems: 'center',
  },
  dateText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  list: {
    padding: spacing.lg,
    paddingBottom: 100,
  },
  employeeItem: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  employeeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  employeeAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  employeeAvatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  employeeName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  employeeType: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
    textTransform: 'capitalize',
  },
  statusButtons: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  statusBtn: {
    flex: 1,
    paddingVertical: spacing.xs + 2,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  statusBtn_present: {
    backgroundColor: '#D1FAE5',
    borderColor: colors.success,
  },
  statusBtn_absent: {
    backgroundColor: '#FEE2E2',
    borderColor: colors.error,
  },
  statusBtn_leave: {
    backgroundColor: '#FEF3C7',
    borderColor: colors.warning,
  },
  statusBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  statusBtnText_present: {
    color: colors.success,
  },
  statusBtnText_absent: {
    color: colors.error,
  },
  statusBtnText_leave: {
    color: colors.warning,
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
});
