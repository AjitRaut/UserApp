import React from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native'
import { colors } from '@/theme/colors'

interface BadgeProp {
  label: string
  color: string
}

interface ListCardProps {
  title: string
  subtitle?: string
  badge?: BadgeProp
  rightText?: string
  rightSubText?: string
  avatar?: string
  avatarColor?: string
  onPress?: () => void
  leftIcon?: React.ReactNode
  style?: ViewStyle
}

export function ListCard({
  title,
  subtitle,
  badge,
  rightText,
  rightSubText,
  avatar,
  avatarColor = colors.primary,
  onPress,
  leftIcon,
  style,
}: ListCardProps) {
  const Wrapper = onPress ? TouchableOpacity : View
  const wrapperProps = onPress ? { activeOpacity: 0.75, onPress } : {}

  return (
    <Wrapper style={[styles.card, style]} {...wrapperProps}>
      {/* Left: avatar or custom icon */}
      {(avatar !== undefined || leftIcon !== undefined) && (
        <View style={styles.leftSlot}>
          {leftIcon ? (
            leftIcon
          ) : (
            <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
              <Text style={styles.avatarText}>
                {avatar ? avatar.charAt(0).toUpperCase() : '?'}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Center: title + optional subtitle + optional badge */}
      <View style={styles.center}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {badge && (
          <View style={[styles.badge, { backgroundColor: badge.color + '22' }]}>
            <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
          </View>
        )}
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {/* Right: rightText + rightSubText */}
      {(rightText !== undefined || rightSubText !== undefined) && (
        <View style={styles.right}>
          {rightText ? (
            <Text style={styles.rightText} numberOfLines={1}>
              {rightText}
            </Text>
          ) : null}
          {rightSubText ? (
            <Text style={styles.rightSubText} numberOfLines={1}>
              {rightSubText}
            </Text>
          ) : null}
        </View>
      )}
    </Wrapper>
  )
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 12,
    marginBottom: 8,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  leftSlot: {
    marginRight: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 1,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 4,
    marginBottom: 2,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  right: {
    alignItems: 'flex-end',
    marginLeft: 8,
  },
  rightText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  rightSubText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
})
