import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
} from 'react-native'
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native'
import type { NativeStackNavigationProp} from '@react-navigation/native-stack'
import type { StaffStackParamList } from '../../app/navigators/StaffNavigator'
import { employeeApi, type Employee } from '../../services/api'
import { Loader } from '../../components/Loader'
import { Badge } from '../../components/Badge'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type Nav = NativeStackNavigationProp<StaffStackParamList>
type Route = RouteProp<StaffStackParamList, 'StaffDetail'>

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  )
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  )
}

function formatSalary(amount?: number): string {
  if (amount == null) return '—'
  return `₹${amount.toLocaleString('en-IN')}`
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return '—'
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  } catch {
    return dateStr
  }
}

export function StaffDetailScreen() {
  const navigation = useNavigation<Nav>()
  const route = useRoute<Route>()
  const { staffId } = route.params

  const [employee, setEmployee] = useState<Employee | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadEmployee()
  }, [staffId])

  const loadEmployee = async () => {
    try {
      setLoading(true)
      setError(null)
     const data = await employeeApi.getEmployeeById(staffId)
      setEmployee(data)
      const fullName = `${data.firstName} ${data.lastName}`
      navigation.setOptions({ title: fullName })
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load staff details')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <Loader visible text="Loading..." />
  }
  console.log(error,employee)

  if (error || !employee) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error ?? 'Staff not found'}</Text>
          <TouchableOpacity onPress={loadEmployee}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  const fullName = `${employee.firstName} ${employee.lastName}`
  const initials = `${employee.firstName.charAt(0)}${employee.lastName.charAt(0)}`.toUpperCase()
  const isActive = (employee.status ?? '').toLowerCase() === 'active'

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header Card: Avatar, Name, Type, Status */}
        <View style={styles.headerCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.fullName}>{fullName}</Text>
          {employee.type ? (
            <Text style={styles.employeeType}>{employee.type.type}</Text>
          ) : null}
          <Badge
            label={isActive ? 'Active' : (employee.status ?? 'Unknown')}
            variant={isActive ? 'success' : 'error'}
            style={styles.statusBadge}
          />
        </View>

        {/* Contact Section */}
        <SectionCard title="Contact">
          <InfoRow label="Phone" value={employee.phone} />
          <InfoRow label="Email" value={employee.email} />
        </SectionCard>

        {/* Details Section */}
        <SectionCard title="Details">
          <InfoRow label="Joining Date" value={formatDate(employee.created_at)} />
          {employee.address ? (
            <View style={styles.addressRow}>
              <Text style={styles.infoLabel}>Address</Text>
              <Text style={[styles.infoValue, styles.addressValue]}>{employee.address}</Text>
            </View>
          ) : null}
        </SectionCard>

        {/* Documents Section */}
        {employee.documents && employee.documents.length > 0 ? (
          <SectionCard title="Documents">
            {employee.documents.map((doc: any, index: number) => (
              <View key={index} style={styles.documentItem}>
                <Text style={styles.documentIcon}>📄</Text>
                <Text style={styles.documentName} numberOfLines={1}>
                  {doc?.name ?? doc?.fileName ?? `Document ${index + 1}`}
                </Text>
              </View>
            ))}
          </SectionCard>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  headerCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  avatarText: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.white,
  },
  fullName: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  employeeType: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    textTransform: 'capitalize',
  },
  statusBadge: {
    alignSelf: 'center',
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  infoLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    flex: 1,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
    flex: 2,
    textAlign: 'right',
  },
  addressRow: {
    paddingVertical: spacing.xs + 2,
  },
  addressValue: {
    textAlign: 'left',
    marginTop: spacing.xs,
    lineHeight: 20,
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  documentIcon: {
    fontSize: 18,
    marginRight: spacing.sm,
  },
  documentName: {
    fontSize: 14,
    color: colors.text,
    flex: 1,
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
})
