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

export function StaffHomeScreen() {
  const { fullName, user, academy, logout } = useAuth()

  const quickLinks = [
    { label: 'Students', emoji: '🎓', color: '#EEF2FF' },
    { label: 'Attendance', emoji: '📅', color: '#FFF7ED' },
    { label: 'Fees', emoji: '💳', color: '#F0FDF4' },
    { label: 'Reports', emoji: '📊', color: '#FDF4FF' },
    { label: 'Staff', emoji: '👥', color: '#FFF1F2' },
    { label: 'Settings', emoji: '⚙️', color: '#F8FAFC' },
  ]

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>Welcome back 👋</Text>
            <Text style={typography.h2}>{fullName}</Text>
            <Text style={[typography.bodySmall, { marginTop: 2 }]}>
              {user?.type === 'admin' ? '🔑 Administrator' : '🏫 Staff Member'}
            </Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{fullName.charAt(0).toUpperCase()}</Text>
          </View>
        </View>

        {/* Academy Card */}
        {academy ? (
          <View style={styles.academyCard}>
            <Text style={styles.academyName}>{String(academy.name ?? '')}</Text>
            <Text style={styles.academySubtitle}>Academy Dashboard</Text>
          </View>
        ) : null}

        {/* Quick Links */}
        <Text style={[typography.h3, styles.sectionTitle]}>Quick Access</Text>
        <View style={styles.grid}>
          {quickLinks.map((link) => (
            <TouchableOpacity
              key={link.label}
              style={[styles.gridItem, { backgroundColor: link.color }]}
            >
              <Text style={styles.gridEmoji}>{link.emoji}</Text>
              <Text style={styles.gridLabel}>{link.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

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
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.white, fontWeight: '700', fontSize: 20 },
  academyCard: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
  academyName: { fontSize: 18, fontWeight: '700', color: colors.white },
  academySubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  sectionTitle: { marginBottom: spacing.md },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  gridItem: { width: '31%', borderRadius: 12, padding: spacing.md, alignItems: 'center' },
  gridEmoji: { fontSize: 28, marginBottom: spacing.xs },
  gridLabel: { fontSize: 12, fontWeight: '500', color: colors.text },
  logoutBtn: { alignItems: 'center', padding: spacing.md, marginTop: spacing.sm },
  logoutText: { fontSize: 14, color: colors.error, fontWeight: '500' },
})
