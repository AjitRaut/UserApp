// StudentMarksScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator';
import { assessmentApi } from '../../../services/api/assessment';
import { studentApi } from '../../../services/api/student';
import { APP_ICONS } from '../../../constants/icons';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';

const C = colors;
const S = spacing;

type RouteParams = RouteProp<StaffStackParamList, 'StudentMarks'>;

// ─── Per-student row with its own save logic ─────────────────────────────────

interface StudentMarksRowProps {
  student: any;
  testId: number;
  typeId: number;
  maxMarks: number;
  initialMarks?: number;
}

const StudentMarksRow = React.memo(
  ({
    student,
    testId,
    typeId,
    maxMarks,
    initialMarks,
  }: StudentMarksRowProps) => {
    const [marks, setMarks] = useState(
      initialMarks !== undefined ? String(initialMarks) : '',
    );
    const [saved, setSaved] = useState(initialMarks !== undefined);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | undefined>();

    const handleChange = useCallback(
      (val: string) => {
        const num = parseFloat(val);
        if (!isNaN(num) && num > maxMarks) {
          setError(`Max ${maxMarks}`);
          return;
        }
        setMarks(val);
        setSaved(false);
        setError(undefined);
      },
      [maxMarks],
    );

    const handleSave = useCallback(async () => {
      const num = parseFloat(marks);
      if (isNaN(num) || num < 0) {
        setError('Invalid');
        return;
      }
      if (num > maxMarks) {
        setError(`Max ${maxMarks}`);
        return;
      }
      try {
        setSaving(true);
        await assessmentApi.createAssessmentAttempt({
          studentId: Number(student.id),
          testId: Number(testId),
          typeId: Number(typeId),
          marksObtained: num,
        });
        setSaved(true);
        setError(undefined);
      } catch (e: any) {
        Alert.alert('Error', 'Failed to save marks. Please try again.');
      } finally {
        setSaving(false);
      }
    }, [marks, maxMarks, student.id, testId, typeId]);

    const numMark = Number(marks);
    const isPassing = numMark >= 35;

    return (
      <View style={ss.studentRow}>
        <View style={ss.avatarSm}>
          <Text style={{ color: C.white, fontSize: 12, fontWeight: '700' }}>
            {student.firstName?.[0]}
            {student.lastName?.[0]}
          </Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={ss.studentName} numberOfLines={1}>
            {student.firstName} {student.lastName}
          </Text>
          {initialMarks !== undefined && (
            <Text style={ss.existingLabel}>existing</Text>
          )}
        </View>

        <View style={{ alignItems: 'flex-end' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TextInput
              style={[ss.marksInput, saved && { borderColor: C.primary }]}
              value={marks}
              onChangeText={handleChange}
              placeholder="—"
              placeholderTextColor={C.textSecondary}
              keyboardType="numeric"
              maxLength={5}
              editable={!saved}
            />
            <Text style={ss.maxHint}>/{maxMarks}</Text>

            {marks.trim() !== '' && !saved && (
              <View
                style={[
                  ss.passBadge,
                  { backgroundColor: isPassing ? '#D1FAE5' : '#FEE2E2' },
                ]}
              >
                <Ionicons
                  name={isPassing ? APP_ICONS.checkmark : APP_ICONS.close}
                  size={11}
                  color={isPassing ? '#065F46' : '#991B1B'}
                  style={{ marginRight: 2 }}
                />
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '700',
                    color: isPassing ? '#065F46' : '#991B1B',
                  }}
                >
                  {isPassing ? 'PASS' : 'FAIL'}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[
                ss.saveBtn,
                saved && { backgroundColor: '#D1FAE5' },
                (!marks.trim() || saving) && { opacity: 0.5 },
              ]}
              onPress={handleSave}
              disabled={saving || !marks.trim() || saved}
              activeOpacity={0.8}
            >
              {saving ? (
                <ActivityIndicator size="small" color={C.white} />
              ) : saved ? (
                <Ionicons
                  name={APP_ICONS.checkmark}
                  size={16}
                  color="#065F46"
                />
              ) : (
                <Text style={ss.saveBtnText}>Save</Text>
              )}
            </TouchableOpacity>
          </View>
          {error && <Text style={ss.errorText}>{error}</Text>}
        </View>
      </View>
    );
  },
  (prev, next) =>
    prev.student.id === next.student.id &&
    prev.testId === next.testId &&
    prev.maxMarks === next.maxMarks &&
    prev.initialMarks === next.initialMarks,
);

// ─── Main screen ──────────────────────────────────────────────────────────────

export function StudentMarksScreen() {
  const route = useRoute<RouteParams>();
  const { testId, typeId, maxMarks, testName } = route.params;

  const [students, setStudents] = useState<any[]>([]);
  const [attemptsMap, setAttemptsMap] = useState<Map<number, number>>(
    new Map(),
  );
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [attemptsLoading, setAttemptsLoading] = useState(true);

  // 1. Fetch existing attempts once
  useEffect(() => {
    setAttemptsLoading(true);
    assessmentApi
      .filterAssessmentAttempts(1, 1000, { testId, typeId })
      .then((data: any) => {
        const results: any[] = Array.isArray(data) ? data : data?.results ?? [];
        const map = new Map<number, number>();
        results.forEach((a: any) => {
          const sId = Number(a.studentId);
          if (sId && a.marksObtained !== undefined)
            map.set(sId, a.marksObtained);
        });
        setAttemptsMap(map);
      })
      .catch(() => {})
      .finally(() => setAttemptsLoading(false));
  }, [testId, typeId]);

  // 2. Fetch students — only once, properly
useEffect(() => {
  setStudentsLoading(true);

  assessmentApi
    .getAssessmentTestById(testId)
    .then(async (test: any) => {
      const batchIds: number[] = test?.batchId ?? [];

      const data = await studentApi.filterStudents(1, 1000, undefined, {
        batchId: batchIds,
      });

      setStudents(data?.results ?? []);
    })
    .catch(() => setStudents([]))
    .finally(() => setStudentsLoading(false));
}, [testId]);

  if (attemptsLoading) {
    return (
      <SafeAreaView style={ss.safe}>
        <View style={ss.center}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={ss.safe}>
      {/* Context strip */}
      <View style={ss.contextStrip}>
        <Text style={ss.contextTest} numberOfLines={1}>
          {testName}
        </Text>
        <View style={ss.maxMarksBadge}>
          <Text style={ss.maxMarksText}>Max: {maxMarks}</Text>
        </View>
      </View>

      {/* Student list */}
      <View style={{ flex: 1 }}>
        {studentsLoading ? (
          <View style={ss.center}>
            <ActivityIndicator size="large" color={C.primary} />
          </View>
        ) : (
          <FlatList
            data={students}
            keyExtractor={s => String(s.id)}
            contentContainerStyle={{
              paddingHorizontal: S.lg,
              paddingTop: S.sm,
              paddingBottom: 40,
            }}
            ListEmptyComponent={
              <View style={ss.center}>
                <Ionicons
                  name={APP_ICONS.people}
                  size={40}
                  color={C.textSecondary}
                  style={{ marginBottom: S.md }}
                />
                <Text
                  style={{
                    color: C.textSecondary,
                    fontSize: 14,
                    textAlign: 'center',
                  }}
                >
                  No students found
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <StudentMarksRow
                student={item}
                testId={testId}
                typeId={typeId}
                maxMarks={maxMarks}
                initialMarks={attemptsMap.get(Number(item.id))}
              />
            )}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const ss = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: S.xl,
    paddingTop: 60,
  },

  // ── Header strip ──────────────────────────────────────────────────────────
  contextStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: S.lg,
    paddingVertical: S.sm,
    backgroundColor: C.white,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  contextTest: {
    fontSize: 14,
    fontWeight: '600',
    color: C.text,
    flex: 1,
    marginRight: S.sm,
  },
  maxMarksBadge: {
    backgroundColor: '#EFF6FF',
    borderRadius: 6,
    paddingHorizontal: S.sm,
    paddingVertical: S.xs,
  },
  maxMarksText: { fontSize: 12, fontWeight: '600', color: '#1D4ED8' },

  // ── Student list ──────────────────────────────────────────────────────────
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.white,
    borderRadius: 10,
    padding: S.md,
    marginBottom: S.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  avatarSm: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: S.sm,
  },
  studentName: { fontSize: 14, fontWeight: '500', color: C.text },
  existingLabel: {
    fontSize: 10,
    color: C.primary,
    fontWeight: '600',
    marginTop: 1,
  },
  marksInput: {
    width: 56,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    paddingHorizontal: S.sm,
    paddingVertical: S.xs,
    fontSize: 14,
    color: C.text,
    textAlign: 'center',
    backgroundColor: C.white,
    marginLeft: S.sm,
  },
  maxHint: {
    fontSize: 11,
    color: C.textSecondary,
    fontWeight: '500',
    marginHorizontal: 4,
  },
  passBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: S.sm,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  saveBtn: {
    backgroundColor: C.primary,
    borderRadius: 8,
    paddingHorizontal: S.sm,
    paddingVertical: S.xs + 2,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 52,
    height: 34,
    marginLeft: S.xs,
  },
  saveBtnText: { color: C.white, fontSize: 13, fontWeight: '600' },
  errorText: { fontSize: 10, color: colors.error, marginTop: 2 },
});
