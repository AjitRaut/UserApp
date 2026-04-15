import React, { useState, useEffect, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native'
import { useNavigation, useFocusEffect } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator'
import { roleApi, type Role } from '../../../services/api'
import { Loader } from '../../../components/Loader'
import { EmptyState } from '../../../components/EmptyState'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type Nav = NativeStackNavigationProp<StaffStackParamList>

export function RolesListScreen() {
  const navigation = useNavigation<Nav>()

  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Set header right "+" button
  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => (navigation as any).navigate('RoleDetail', {})}
          style={styles.addBtn}
        >
          <Text style={styles.addBtnText}>＋</Text>
        </TouchableOpacity>
      ),
    })
  }, [navigation])

  // Reload whenever screen gains focus (e.g., coming back from RoleDetail after save)
  useFocusEffect(
    useCallback(() => {
      loadRoles()
    }, []),
  )

  const loadRoles = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await roleApi.listRoles()
      setRoles(Array.isArray(data) ? data : [])
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load roles')
    } finally {
      setLoading(false)
    }
  }

  const renderItem = ({ item }: { item: Role }) => {
    const permCount = Array.isArray(item.permissions) ? item.permissions.length : 0
    return (
      <TouchableOpacity
        style={styles.roleCard}
        onPress={() => (navigation as any).navigate('RoleDetail', { roleId: item.id })}
        activeOpacity={0.75}
      >
        <View style={styles.roleCardLeft}>
          <View style={styles.roleIcon}>
            <Text style={styles.roleIconText}>🛡</Text>
          </View>
          <View style={styles.roleInfo}>
            <Text style={styles.roleName}>{item.name}</Text>
            <Text style={styles.rolePerms}>
              {permCount} {permCount === 1 ? 'permission' : 'permissions'}
            </Text>
          </View>
        </View>
        <Text style={styles.chevron}>›</Text>
      </TouchableOpacity>
    )
  }

  if (loading) {
    return <Loader visible text="Loading roles..." />
  }

  return (
    <SafeAreaView style={styles.safe}>
      {error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={loadRoles}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={roles}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState
              icon="🛡"
              title="No roles yet"
              subtitle={'Tap + to create a new role'}
            />
          }
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  addBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  addBtnText: {
    fontSize: 22,
    color: colors.primary,
    fontWeight: '600',
    lineHeight: 28,
  },
  list: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  roleCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  roleCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  roleIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  roleIconText: {
    fontSize: 18,
  },
  roleInfo: {
    flex: 1,
  },
  roleName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  rolePerms: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  chevron: {
    fontSize: 22,
    color: colors.textSecondary,
    fontWeight: '300',
    marginLeft: spacing.sm,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  errorText: {
    fontSize: 14,
    color: colors.error,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  retryText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
})
