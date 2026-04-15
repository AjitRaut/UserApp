import React from 'react'
import { View, Text, StyleSheet, SafeAreaView, ScrollView } from 'react-native'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'
import { ErrorView } from '@/components/ErrorView'

export function PaymentsScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={typography.h2}>Payments</Text>
        <Text style={[typography.bodySmall, styles.subtitle]}>Your fee history and dues</Text>
        <ErrorView message="No payment records found. Contact your academy for details." />
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.xl, flex: 1 },
  subtitle: { marginTop: spacing.xs, marginBottom: spacing.xl },
})
