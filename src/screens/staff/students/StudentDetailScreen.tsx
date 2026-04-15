import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  RefreshControl,
  Image,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import RNFS from 'react-native-fs';
import { generatePDF } from 'react-native-html-to-pdf';
import { generateStudentInvoiceHTML } from '@/utils/generateStudentInvoiceHTML';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator';
import { studentApi } from '../../../services/api/student';
import { Loader } from '../../../components/Loader';
import { Badge } from '../../../components/Badge';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { EditSection, EditStudentModal } from './EditStudentModal';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { APP_ICONS } from '@/constants/icons';

type Nav = NativeStackNavigationProp<StaffStackParamList>;
type RouteT = RouteProp<StaffStackParamList, 'StudentDetail'>;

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
  action,
}: {
  title: string;
  children: React.ReactNode;
  onEdit?: () => void;
  action?: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
          {action}
          {onEdit && (
            <TouchableOpacity onPress={onEdit} activeOpacity={0.8}>
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
      {children}
    </View>
  );
}

function invoiceStatusColor(
  status?: string,
): 'green' | 'red' | 'yellow' | 'gray' {
  if (status === 'paid') return 'green';
  if (status === 'unpaid') return 'red';
  if (status === 'partial_paid') return 'yellow';
  return 'gray';
}

function AllInvoicesPDFBtn({
  invoices,
  student,
}: {
  invoices: any[];
  student: any;
}) {
  const [generating, setGenerating] = useState(false);

  const handlePress = async () => {
    if (invoices.length === 0) return;
    // download the first/latest unpaid invoice, or show picker
    const inv = invoices[0];
    try {
      setGenerating(true);
      const data = {
        invoiceNumber: inv.invoiceNumber,
        date: inv.date,
        dueDate: inv.dueDate,
        grandTotal: inv.grandTotal ?? 0,
        taxTotal: inv.taxTotal ?? 0,
        paid: inv.paid ?? 0,
        status: inv.status ?? 'unpaid',
        note: inv.note,
        items: inv.items ?? [],
        transactions: inv.transactions ?? [],
        student: {
          firstName: student.firstName ?? '',
          middleName: student.middleName,
          lastName: student.lastName ?? '',
          email: student.email,
          phone: student.phone,
          address: student.address,
          city: student.city,
          state: student.state,
          country: student.country,
        },
      };
      const fullName = `${student.firstName} ${student.middleName ?? ''} ${
        student.lastName
      }`.trim();
      const now = new Date();
      const day = String(now.getDate()).padStart(2, '0');
      const monthNames = [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
      ];
      const month = monthNames[now.getMonth()];
      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
      const formattedHours = String(hours).padStart(2, '0');
      const formattedDateTime = `${day}${month}-${formattedHours}.${minutes}${ampm}`;
      const html = generateStudentInvoiceHTML(data);
      const temp = await generatePDF({
        html,
        fileName: `${fullName}-${formattedDateTime}`,
        directory: 'Documents',
        width: 595,
        height: 842,
      });
      if (temp.filePath) {
        if (Platform.OS === 'ios') {
          ReactNativeBlobUtil.ios.openDocument(temp.filePath);
        } else {
          ReactNativeBlobUtil.android.actionViewIntent(
            temp.filePath,
            'application/pdf',
          );
        }
      }
    } catch (e) {
      console.error('PDF error:', e);
      Alert.alert('Error', String(e));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={generating}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      style={{ opacity: generating ? 0.4 : 1 }}
      activeOpacity={0.7}
    >
      <Ionicons name="download-outline" size={16} color={C.primary} />
    </TouchableOpacity>
  );
}

export function StudentDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteT>();
  const { studentId } = route.params;
  const [student, setStudent] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [feePayments, setFeePayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editSection, setEditSection] = useState<EditSection>(null);
  const [roomAllotments, setRoomAllotments] = useState<any[]>([]);

  const load = useCallback(
    async (isRefresh = false) => {
      try {
        if (!isRefresh) setLoading(true);
        const data = await studentApi.getStudentById(studentId);
        const s = (data as any)?.student ?? data;
        setStudent(s);
        setInvoices((data as any)?.invoices ?? []);
        setFeePayments((data as any)?.feePayments ?? []);
        setRoomAllotments((data as any)?.roomAllotments ?? []);
        navigation.setOptions({ title: `${s.firstName} ${s.lastName}` });
      } catch {
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [studentId, navigation],
  );

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loader visible text="Loading student..." />;

  if (!student) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={{ color: C.error }}>Failed to load student.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const unpaidTotal = invoices
    .filter((i: any) => i.status !== 'paid')
    .reduce(
      (sum: number, i: any) =>
        sum + parseFloat(i.grandTotal ?? 0) - parseFloat(i.paid ?? 0),
      0,
    );
  const paidTotal = invoices.reduce(
    (sum: number, i: any) => sum + parseFloat(i.paid ?? 0),
    0,
  );

  const courses: any[] = student.courseId ?? [];
  const batches: any[] = student.batchId ?? [];
  const fee = student.fee;
  const feeDetail = fee?.fee;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load(true);
            }}
            tintColor={C.primary}
          />
        }
      >
        {/* Header card */}
        <View style={styles.headerCard}>
          {student.photo ? (
            <Image
              source={{ uri: student.photo }}
              style={styles.avatarImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>
                {student.firstName?.[0]}
                {student.lastName?.[0]}
              </Text>
            </View>
          )}
          <Text style={styles.fullName}>
            {student.firstName}{' '}
            {student.middleName ? student.middleName + ' ' : ''}
            {student.lastName}
          </Text>
          <Text style={styles.rollNo}>Roll No: {student.rollNo}</Text>
          <TouchableOpacity
            style={styles.badgeRow}
            onPress={() => setEditSection('status')}
            activeOpacity={0.9}
          >
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor:
                    student.status === 'enrolled'
                      ? `${C.success}18`
                      : `${C.error}18`,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusPillText,
                  {
                    color: student.status === 'enrolled' ? C.success : C.error,
                  },
                ]}
              >
                {student.status ?? 'enrolled'}
              </Text>
              <Ionicons
                name={APP_ICONS.edit}
                size={15}
                color={student.status === 'enrolled' ? C.success : C.error}
              />
            </View>
          </TouchableOpacity>
          <Text style={styles.enrollDate}>
            Enrolled: {student.enrollmentDate?.split('T')[0] ?? '—'}
          </Text>
        </View>

        {/* Fee summary */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryVal}>{invoices.length}</Text>
            <Text style={styles.summaryLabel}>Invoices</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryVal, { color: C.error }]}>
              ₹{unpaidTotal.toLocaleString('en-IN')}
            </Text>
            <Text style={styles.summaryLabel}>Outstanding</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryVal, { color: C.success }]}>
              ₹{paidTotal.toLocaleString('en-IN')}
            </Text>
            <Text style={styles.summaryLabel}>Paid</Text>
          </View>
        </View>

        {/* Quick actions */}
        <TouchableOpacity
          style={styles.payBtn}
          onPress={() =>
            navigation.navigate('StudentPayment', {
              studentId: student.id,
              studentName: `${student.firstName} ${student.lastName}`,
              invoices: invoices.filter((i: any) => i.status !== 'paid'),
              amount: unpaidTotal,
            })
          }
          activeOpacity={0.8}
        >
          <Text style={styles.payBtnText}>💳 Record Payment</Text>
        </TouchableOpacity>

        {/* Personal */}
        <Section
          title="Personal Info"
          onEdit={() => setEditSection('personal')}
        >
          <InfoRow label="DOB" value={student.dob?.split('T')[0]} />
          <InfoRow label="Gender" value={student.gender} />
          <InfoRow
            label="Address"
            value={[
              student.address,
              student.city,
              student.state,
              student.country,
            ]
              .filter(Boolean)
              .join(', ')}
          />
        </Section>

        {/* Contact Info */}
        <Section title="Contact Info" onEdit={() => setEditSection('personal')}>
          <InfoRow label="Phone" value={student.phone} />
          <InfoRow label="Email" value={student.email} />
        </Section>

        {/* Guardian */}
        <Section title="Guardian" onEdit={() => setEditSection('guardian')}>
          {!student.guardianName && !student.guardianPhone ? (
            <Text style={styles.emptyText}>No guardian info added.</Text>
          ) : (
            <>
              <InfoRow label="Name" value={student.guardianName} />
              <InfoRow label="Relation" value={student.guardianRelation} />
              <InfoRow label="Phone" value={student.guardianPhone} />
              <InfoRow label="Email" value={student.guardianEmail} />
            </>
          )}
        </Section>

        {/* Courses */}
        {courses.length > 0 && (
          <Section title="Courses" onEdit={() => setEditSection('courses')}>
            {courses.map((c: any) => (
              <View key={c.id} style={styles.listCard}>
                <Text style={styles.listCardTitle}>{c.title}</Text>
                {c.description ? (
                  <Text style={styles.listCardSub}>{c.description}</Text>
                ) : null}
                {c.subjects?.length > 0 && (
                  <Text style={styles.listCardSub}>
                    Subjects: {c.subjects.join(', ')}
                  </Text>
                )}
              </View>
            ))}
          </Section>
        )}

        {/* Batches */}
        {batches.length > 0 && (
          <Section title="Batches" onEdit={() => setEditSection('batches')}>
            {batches.map((b: any) => (
              <View key={b.id} style={styles.listCard}>
                <View style={styles.listCardRow}>
                  <Text style={styles.listCardTitle}>{b.name}</Text>
                  <Badge
                    label={b.isActive ? 'Active' : 'Inactive'}
                    color={b.isActive ? 'green' : 'gray'}
                    size="sm"
                  />
                </View>
                {b.description ? (
                  <Text style={styles.listCardSub}>{b.description}</Text>
                ) : null}
                <Text style={styles.listCardSub}>
                  Start: {b.startDate?.split('T')[0]}
                </Text>
              </View>
            ))}
          </Section>
        )}

        {/* Fee Plan */}
        {/* {feeDetail && (
          <Section title="Fee Plan" onEdit={() => setEditSection('fee')}>
            <InfoRow label="Plan" value={feeDetail.title} />
            <InfoRow
              label="Amount"
              value={`₹${parseFloat(feeDetail.amount).toLocaleString('en-IN')}`}
            />
            <InfoRow label="Frequency" value={fee.frequency} />
            <InfoRow label="Start Date" value={fee.startDate?.split('T')[0]} />
            <InfoRow label="Next Due" value={fee.nextDueDate?.split('T')[0]} />
            <InfoRow label="Recurring" value={fee.isRecurring ? 'Yes' : 'No'} />
          </Section>
        )} */}

        {/* Documents */}
        <Section
          title={`Documents${
            (student.documents ?? []).length > 0
              ? ` (${student.documents.length})`
              : ''
          }`}
          onEdit={() => setEditSection('documents')}
        >
          {(student.documents ?? []).length === 0 ? (
            <Text style={styles.emptyText}>No documents uploaded.</Text>
          ) : (
            (student.documents ?? []).map((doc: any, idx: number) => (
              <TouchableOpacity
                key={doc.id ?? idx}
                style={styles.documentCard}
                activeOpacity={0.75}
                onPress={() =>
                  Alert.alert('Document', `Open ${doc.name}?`, [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Open', onPress: () => Linking.openURL(doc.url) },
                  ])
                }
              >
                <Text style={styles.listCardTitle} numberOfLines={1}>
                  {doc.name}
                </Text>
                {doc.url ? (
                  <Text style={styles.listCardSub} numberOfLines={1}>
                    {doc.url}
                  </Text>
                ) : null}
              </TouchableOpacity>
            ))
          )}
        </Section>

        {/* Fee Payments */}
        {feePayments.length > 0 && (
          <Section title="Payments">
            {feePayments.map((p: any) => (
              <View key={p.id} style={styles.listCard}>
                <View style={styles.listCardRow}>
                  <Text style={styles.listCardTitle}>
                    ₹{parseFloat(p.amount).toLocaleString('en-IN')}
                  </Text>
                  <Badge label={p.status ?? 'paid'} color="green" size="sm" />
                </View>
                <Text style={styles.listCardSub}>{p.date?.split('T')[0]}</Text>
              </View>
            ))}
          </Section>
        )}

        {/* Room Allotment */}
        {roomAllotments.length > 0 && (
          <Section
            title="Allotment History"
            onEdit={() => setEditSection('room')}
          >
            {roomAllotments.map((a: any) => (
              <View key={a.id} style={styles.listCard}>
                <View style={styles.listCardRow}>
                  <Text style={styles.listCardTitle}>
                    {a.room?.name ?? '—'}
                  </Text>
                  <Badge
                    label={a.status}
                    color={a.status === 'allotted' ? 'green' : 'gray'}
                    size="sm"
                  />
                </View>
                <Text style={styles.listCardSub}>
                  Allotted: {a.allotmentDate?.split('T')[0]}
                </Text>
                {a.vacatedDate && (
                  <Text style={styles.listCardSub}>
                    Vacated: {a.vacatedDate?.split('T')[0]}
                  </Text>
                )}
              </View>
            ))}
          </Section>
        )}

        {/* Invoices */}
        {invoices.length > 0 && (
          <Section
            title="Invoices"
            action={<AllInvoicesPDFBtn invoices={invoices} student={student} />}
          >
            {invoices.map((inv: any) => (
              <TouchableOpacity
                key={inv.id}
                style={styles.invoiceCard}
                onPress={() =>
                  navigation.navigate('InvoiceDetail', { invoiceId: inv.id })
                }
                activeOpacity={0.75}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.invNumber}>{inv.invoiceNumber}</Text>
                  <Text style={styles.invDate}>
                    Due: {inv.dueDate?.split('T')[0]}
                  </Text>
                  {inv.note ? (
                    <Text style={styles.invDate}>{inv.note}</Text>
                  ) : null}
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={styles.invAmount}>
                    ₹{parseFloat(inv.grandTotal ?? 0).toLocaleString('en-IN')}
                  </Text>
                  <Badge
                    label={inv.status ?? 'unpaid'}
                    color={invoiceStatusColor(inv.status)}
                    size="sm"
                  />
                </View>
              </TouchableOpacity>
            ))}
          </Section>
        )}
      </ScrollView>

      <EditStudentModal
        visible={editSection !== null}
        section={editSection}
        student={student}
        onClose={() => setEditSection(null)}
        onSaved={() => {
          setEditSection(null);
          load();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  scroll: { paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerCard: {
    backgroundColor: C.white,
    alignItems: 'center',
    paddingVertical: S.xxl,
    paddingHorizontal: S.lg,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  documentCard: {
    paddingHorizontal: S.lg,
    paddingVertical: S.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 3,
  },
  avatarImage: {
    width: 72,
    height: 72,
    borderRadius: 36,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: C.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: S.sm,
  },
  avatarText: { fontSize: 26, fontWeight: '700', color: C.white },
  fullName: { fontSize: 20, fontWeight: '700', color: C.text },
  rollNo: { fontSize: 13, color: C.textSecondary, marginTop: 2 },
  badgeRow: {
    marginTop: S.sm,
    marginBottom: 4,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusPillText: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  enrollDate: { fontSize: 12, color: C.textSecondary },
  summaryRow: {
    flexDirection: 'row',
    backgroundColor: C.white,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  summaryItem: { flex: 1, alignItems: 'center', paddingVertical: S.md },
  summaryVal: { fontSize: 18, fontWeight: '700', color: C.text },
  summaryLabel: { fontSize: 11, color: C.textSecondary, marginTop: 2 },
  payBtn: {
    margin: S.lg,
    backgroundColor: C.primary,
    borderRadius: 12,
    paddingVertical: S.md,
    alignItems: 'center',
  },
  payBtnText: { color: C.white, fontSize: 15, fontWeight: '600' },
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
    paddingTop: S.md,
    paddingBottom: S.sm,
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
  editBtnText: {
    fontSize: 13,
    color: C.primary,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    paddingHorizontal: S.lg,
    paddingVertical: S.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoLabel: { width: 90, fontSize: 13, color: C.textSecondary },
  infoValue: { flex: 1, fontSize: 13, color: C.text, fontWeight: '500' },
  listCard: {
    paddingHorizontal: S.lg,
    paddingVertical: S.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 3,
  },
  listCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listCardTitle: { fontSize: 14, fontWeight: '600', color: C.text },
  listCardSub: { fontSize: 12, color: C.textSecondary },
  emptyText: {
    fontSize: 13,
    color: C.textSecondary,
    paddingHorizontal: S.lg,
    paddingVertical: S.md,
  },
  invoiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: S.lg,
    paddingVertical: S.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  invNumber: { fontSize: 14, fontWeight: '600', color: C.text },
  invDate: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
  invAmount: { fontSize: 14, fontWeight: '700', color: C.text },
});
