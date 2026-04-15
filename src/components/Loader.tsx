import React from 'react'
import { View, ActivityIndicator, StyleSheet, Text, Modal } from 'react-native'
import { colors } from '@/theme/colors'

interface LoaderProps {
  visible: boolean
  text?: string
  overlay?: boolean
}

export function Loader({ visible, text, overlay = false }: LoaderProps) {
  if (!visible) return null

  if (overlay) {
    return (
      <Modal transparent animationType="fade" visible={visible}>
        <View style={styles.overlay}>
          <View style={styles.card}>
            <ActivityIndicator size="large" color={colors.primary} />
            {text ? <Text style={styles.text}>{text}</Text> : null}
          </View>
        </View>
      </Modal>
    )
  }

  return (
    <View style={styles.inline}>
      <ActivityIndicator size="large" color={colors.primary} />
      {text ? <Text style={styles.text}>{text}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    gap: 12,
  },
  inline: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  text: { fontSize: 14, color: colors.textSecondary, marginTop: 8 },
})
