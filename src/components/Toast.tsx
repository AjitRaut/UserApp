import React, { useRef, useState, useImperativeHandle, forwardRef } from 'react'
import { Animated, Text, StyleSheet } from 'react-native'
import { colors } from '@/theme/colors'

type ToastType = 'success' | 'error' | 'info'

interface ToastRef {
  show: (message: string, type?: ToastType, duration?: number) => void
}

const ToastComponent = forwardRef<ToastRef>((_, ref) => {
  const opacity = useRef(new Animated.Value(0)).current
  const [message, setMessage] = useState('')
  const [type, setType] = useState<ToastType>('info')

  useImperativeHandle(ref, () => ({
    show: (msg: string, toastType: ToastType = 'info', duration = 3000) => {
      setMessage(msg)
      setType(toastType)
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.delay(duration),
        Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start()
    },
  }))

  return (
    <Animated.View
      style={[styles.container, styles[type], { opacity }]}
      pointerEvents="none"
    >
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  )
})

ToastComponent.displayName = 'Toast'

// Singleton ref
export const toastRef = React.createRef<ToastRef>()

export function Toast() {
  return <ToastComponent ref={toastRef} />
}

export const toast = {
  show: (message: string, type?: ToastType, duration?: number) =>
    toastRef.current?.show(message, type, duration),
  success: (message: string) => toastRef.current?.show(message, 'success'),
  error: (message: string) => toastRef.current?.show(message, 'error'),
  info: (message: string) => toastRef.current?.show(message, 'info'),
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 80,
    left: 24,
    right: 24,
    borderRadius: 12,
    padding: 14,
    zIndex: 9999,
  },
  success: { backgroundColor: colors.success },
  error: { backgroundColor: colors.error },
  info: { backgroundColor: colors.primary },
  text: { color: colors.white, fontSize: 14, fontWeight: '500', textAlign: 'center' },
})
