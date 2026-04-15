import React from 'react'
import { View, Text, StyleSheet, ViewStyle } from 'react-native'

interface FormFieldProps {
  label: string
  error?: string
  required?: boolean
  children: React.ReactNode
  style?: ViewStyle
}

export function FormField({ label, error, required, children, style }: FormFieldProps) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {required && <Text style={styles.asterisk}> *</Text>}
      </View>
      {children}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 14,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    color: '#374151',
    lineHeight: 18,
  },
  asterisk: {
    fontSize: 13,
    color: '#EF4444',
    lineHeight: 18,
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
    lineHeight: 16,
  },
})
