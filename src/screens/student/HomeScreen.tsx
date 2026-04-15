import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native'
import { useAuth } from '@/hooks/useAuth'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'

interface StatCardProps {
  label: string
  value: string
  emoji: string
  color: string
}

function StatCard({ label, value, emoji, color }: StatCardProps) {
  return (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <Text style={styles.statEmoji}>{emoji}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  )
}

export function StudentHomeScreen() {
  const { fullName, student, academy, logout } = useAuth()

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>Good morning 👋</Text>
            <Text style={typography.h2}>{fullName}</Text>
            {academy ? (
              <Text style={[typography.bodySmall, { marginTop: 2 }]}>
                {String(academy.name ?? '')}
              </Text>
            ) : null}
          </View>
          <TouchableOpacity style={styles.avatar}>
            <Text style={styles.avatarText}>{fullName.charAt(0).toUpperCase()}</Text>
          </TouchableOpacity>
        </View>

        {/* Student Info Card */}
        {student ? (
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>My Details</Text>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Roll No</Text>
              <Text style={styles.infoValue}>{student.rollNo ?? '—'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Status</Text>
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor:
                      student.status === 'active' ? colors.successLight : colors.errorLight,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    { color: student.status === 'active' ? colors.success : colors.error },
                  ]}
                >
                  {String(student.status ?? '')}
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        {/* Stats */}
        <Text style={[typography.h3, styles.sectionTitle]}>Overview</Text>
        <View style={styles.statsGrid}>
          <StatCard label="Attendance" value="—" emoji="📅" color={colors.primary} />
          <StatCard label="Fees Due" value="—" emoji="💰" color={colors.warning} />
          <StatCard label="Tests" value="—" emoji="📝" color={colors.secondary} />
          <StatCard
            label="Courses"
            value={String((student?.courseId as unknown[])?.length ?? 0)}
            emoji="📚"
            color={colors.success}
          />
        </View>

        {/* Quick Actions */}
        <Text style={[typography.h3, styles.sectionTitle]}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {[
            { label: 'Pay Fees', emoji: '💳', color: '#EEF2FF' },
            { label: 'Attendance', emoji: '📅', color: '#FFF7ED' },
            { label: 'Results', emoji: '📊', color: '#F0FDF4' },
            { label: 'Documents', emoji: '📄', color: '#FDF4FF' },
          ].map((action) => (
            <TouchableOpacity
              key={action.label}
              style={[styles.actionBtn, { backgroundColor: action.color }]}
            >
              <Text style={styles.actionEmoji}>{action.emoji}</Text>
              <Text style={styles.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.xl, paddingBottom: 40 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xl,
  },
  greeting: { fontSize: 13, color: colors.textSecondary, marginBottom: 2 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.white, fontWeight: '700', fontSize: 18 },
  infoCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  infoTitle: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: spacing.md },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  infoLabel: { fontSize: 13, color: colors.textSecondary },
  infoValue: { fontSize: 13, fontWeight: '500', color: colors.text },
  badge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  sectionTitle: { marginBottom: spacing.md },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    borderLeftWidth: 3,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  statEmoji: { fontSize: 22, marginBottom: spacing.xs },
  statValue: { fontSize: 20, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  actionBtn: { width: '47%', borderRadius: 12, padding: spacing.md, alignItems: 'center' },
  actionEmoji: { fontSize: 28, marginBottom: spacing.xs },
  actionLabel: { fontSize: 13, fontWeight: '500', color: colors.text },
  logoutBtn: { alignItems: 'center', padding: spacing.md, marginTop: spacing.md },
  logoutText: { fontSize: 14, color: colors.error, fontWeight: '500' },
})
