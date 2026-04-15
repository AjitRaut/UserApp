import React, { useEffect, useState } from 'react'
import { View, Text, ScrollView, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native'
import { RouteProp, useRoute } from '@react-navigation/native'
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator'
import { studentApi } from '../../../services/api/student'
import { Badge } from '../../../components/Badge'
import { colors } from '../../../theme/colors'
import { spacing } from '../../../theme/spacing'

type RouteT = RouteProp<StaffStackParamList, 'InvoiceDetail'>
const C = colors
const S = spacing

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, bold && styles.bold]}>{value}</Text>
    </View>
  )
}

function invoiceStatusColor(s?: string): 'green' | 'red' | 'yellow' | 'gray' {
  if (s === 'paid') return 'green'
  if (s === 'unpaid') return 'red'
  if (s === 'partial_paid') return 'yellow'
  return 'gray'
}

export function InvoiceDetailScreen() {
  const route = useRoute<RouteT>()
  const { invoiceId } = route.params
  const [invoice, setInvoice] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    studentApi.getInvoiceById(invoiceId)
      .then(data => setInvoice((data as any)?.invoice ?? data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [invoiceId])

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}><ActivityIndicator size="large" color={C.primary} /></View>
      </SafeAreaView>
    )
  }

  if (!invoice) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}><Text style={{ color: C.error }}>Invoice not found</Text></View>
      </SafeAreaView>
    )
  }

  const items: any[] = invoice.items ?? []
  const balance = (invoice.grandTotal ?? 0) - (invoice.paid ?? 0)

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.invNumber}>{invoice.invoiceNumber}</Text>
          <Badge label={invoice.status ?? 'unpaid'} color={invoiceStatusColor(invoice.status)} />
        </View>

        <View style={styles.card}>
          <Row label="Date" value={invoice.date?.split('T')[0] ?? '—'} />
          <Row label="Due Date" value={invoice.dueDate?.split('T')[0] ?? '—'} />
          {invoice.note ? <Row label="Note" value={invoice.note} /> : null}
        </View>

        {/* Items */}
        {items.length > 0 && (
          <View style={[styles.card, { marginTop: S.sm }]}>
            <Text style={styles.sectionTitle}>Items</Text>
            {items.map((item: any, i: number) => (
              <View key={i} style={[styles.itemRow, i < items.length - 1 && styles.itemBorder]}>
                <Text style={styles.itemDesc}>{item.description ?? item.itemType}</Text>
                <View style={styles.itemMeta}>
                  <Text style={styles.metaText}>Qty: {item.quantity ?? 1}</Text>
                  <Text style={styles.metaText}>Rate: ₹{(item.unitCost ?? 0).toLocaleString('en-IN')}</Text>
                  {(item.taxAmount ?? 0) > 0 && (
                    <Text style={styles.metaText}>Tax: ₹{item.taxAmount.toLocaleString('en-IN')}</Text>
                  )}
                  <Text style={[styles.metaText, styles.bold]}>
                    ₹{(item.subTotal ?? item.unitCost ?? 0).toLocaleString('en-IN')}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Summary */}
        <View style={[styles.card, { marginTop: S.sm }]}>
          <Text style={styles.sectionTitle}>Summary</Text>
          {(invoice.taxTotal ?? 0) > 0 && (
            <Row label="Tax" value={`₹${(invoice.taxTotal).toLocaleString('en-IN')}`} />
          )}
          <Row label="Grand Total" value={`₹${(invoice.grandTotal ?? 0).toLocaleString('en-IN')}`} bold />
          <Row label="Paid" value={`₹${(invoice.paid ?? 0).toLocaleString('en-IN')}`} />
          <View style={[styles.row, styles.balanceRow]}>
            <Text style={styles.balanceLabel}>Balance Due</Text>
            <Text style={[styles.balanceValue, { color: balance > 0 ? C.error : C.success }]}>
              ₹{balance.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  scroll: { padding: S.lg, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: S.md },
  invNumber: { fontSize: 20, fontWeight: '700', color: C.text },
  card: {
    backgroundColor: C.white, borderRadius: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 1, overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: 11, fontWeight: '700', color: C.primary,
    letterSpacing: 0.8, textTransform: 'uppercase',
    paddingHorizontal: S.lg, paddingVertical: S.sm + 2,
    borderBottomWidth: 1, borderBottomColor: C.border,
  },
  row: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: S.lg, paddingVertical: S.sm + 2,
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  rowLabel: { fontSize: 13, color: C.textSecondary },
  rowValue: { fontSize: 13, color: C.text },
  bold: { fontWeight: '700' },
  itemRow: { paddingHorizontal: S.lg, paddingVertical: S.sm + 2 },
  itemBorder: { borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  itemDesc: { fontSize: 14, fontWeight: '500', color: C.text },
  itemMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm, marginTop: 4 },
  metaText: { fontSize: 12, color: C.textSecondary },
  balanceRow: { borderBottomWidth: 0 },
  balanceLabel: { fontSize: 14, fontWeight: '700', color: C.text },
  balanceValue: { fontSize: 16, fontWeight: '700' },
})
