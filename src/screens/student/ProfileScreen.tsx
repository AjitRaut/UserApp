import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
} from 'react-native'
import { useAuth } from '@/hooks/useAuth'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'

export function StudentProfileScreen() {
  const { user, student, fullName, logout } = useAuth()

  const fields = [
    { label: 'Full Name', value: fullName },
    { label: 'Email', value: user?.email ?? '—' },
    { label: 'Phone', value: user?.phone ?? '—' },
    { label: 'Roll No', value: student?.rollNo ?? '—' },
    { label: 'Status', value: student?.status ?? user?.status ?? '—' },
  ]

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{fullName.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={typography.h2}>{fullName}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Student</Text>
          </View>
        </View>

        <View style={styles.card}>
          {fields.map((f, i) => (
            <View
              key={f.label}
              style={[styles.row, i < fields.length - 1 && styles.rowBorder]}
            >
              <Text style={styles.rowLabel}>{f.label}</Text>
              <Text style={styles.rowValue}>{f.value}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>🚪 Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.xl, paddingBottom: 40 },
  avatarSection: { alignItems: 'center', marginBottom: spacing.xl },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  avatarText: { color: colors.white, fontWeight: '700', fontSize: 32 },
  badge: {
    marginTop: spacing.xs,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.md },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLabel: { fontSize: 14, color: colors.textSecondary },
  rowValue: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
    maxWidth: '60%',
    textAlign: 'right',
  },
  logoutBtn: {
    marginTop: spacing.xl,
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.errorLight,
    borderRadius: 12,
  },
  logoutText: { fontSize: 15, color: colors.error, fontWeight: '600' },
})
