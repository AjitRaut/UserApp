import React from 'react'
import { View, Text, StyleSheet, ViewStyle } from 'react-native'

// Named color palette (used by color prop)
type BadgeColor = 'green' | 'red' | 'yellow' | 'blue' | 'gray'
type BadgeSize  = 'sm' | 'md'

// Legacy variant prop kept for backwards-compatibility with existing usages
type BadgeVariant = 'success' | 'error' | 'warning' | 'primary' | 'gray'

interface BadgeProps {
  label: string
  /** Semantic color name — preferred API */
  color?: BadgeColor
  /** Legacy variant name — maps to color internally */
  variant?: BadgeVariant
  size?: BadgeSize
  style?: ViewStyle
}

const COLOR_MAP: Record<BadgeColor, { bg: string; text: string }> = {
  green:  { bg: '#D1FAE5', text: '#065F46' },
  red:    { bg: '#FEE2E2', text: '#991B1B' },
  yellow: { bg: '#FEF3C7', text: '#92400E' },
  blue:   { bg: '#DBEAFE', text: '#1E40AF' },
  gray:   { bg: '#F3F4F6', text: '#374151' },
}

const VARIANT_TO_COLOR: Record<BadgeVariant, BadgeColor> = {
  success: 'green',
  error:   'red',
  warning: 'yellow',
  primary: 'blue',
  gray:    'gray',
}

export function Badge({ label, color, variant, size = 'md', style }: BadgeProps) {
  // Resolve which color to use — explicit color wins over variant
  const resolvedColor: BadgeColor =
    color ?? (variant ? VARIANT_TO_COLOR[variant] : 'gray')
  const palette = COLOR_MAP[resolvedColor]
  const fontSize = size === 'sm' ? 11 : 12

  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }, style]}>
      <Text style={[styles.label, { color: palette.text, fontSize }]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  label: {
    fontWeight: '600',
    lineHeight: 16,
  },
})
