import React from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator'
import { APP_ICONS } from '@/constants/icons'
import Ionicons from '@react-native-vector-icons/ionicons'

type NavProp = NativeStackNavigationProp<StaffStackParamList>

const COLORS = {
  primary: '#6366F1',
  primaryLight: '#EEF2FF',
  text: '#1F2937',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  background: '#F9FAFB',
  card: '#FFFFFF',
}

const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
}

type SettingsCategory = {
  id: string
  label: string
  icon: keyof typeof APP_ICONS
  screen: keyof StaffStackParamList
  color: string
  iconColor: string
}

const CATEGORIES: SettingsCategory[] = [
  { id: 'courses',     label: 'Courses',           icon: 'library',       screen: 'CourseSettings',           color: '#EEF2FF', iconColor: '#6366F1' },
  { id: 'batches',     label: 'Batches',            icon: 'calendar',      screen: 'BatchSettings',            color: '#FFF7ED', iconColor: '#F59E0B' },
  { id: 'fees',        label: 'Fees',               icon: 'cash',          screen: 'FeeSettings',              color: '#F0FDF4', iconColor: '#10B981' },
  { id: 'taxes',       label: 'Taxes',              icon: 'calculator',    screen: 'TaxSettings',              color: '#FDF4FF', iconColor: '#A855F7' },
  { id: 'payments',    label: 'Payment Methods',    icon: 'card',          screen: 'PaymentMethodSettings',    color: '#FFF1F2', iconColor: '#EF4444' },
  { id: 'accounts',    label: 'Accounts',           icon: 'business',      screen: 'AccountSettings',          color: '#F0F9FF', iconColor: '#3B82F6' },
  { id: 'lectures',    label: 'Lectures',           icon: 'albums',        screen: 'LectureSettings',          color: '#FFFBEB', iconColor: '#D97706' },
  { id: 'documents',   label: 'Documents',          icon: 'documentText',  screen: 'DocumentSettings',         color: '#F8FAFC', iconColor: '#6B7280' },
  { id: 'txnTypes',    label: 'Transaction Types',  icon: 'swapHorizontal',screen: 'TransactionTypeSettings',  color: '#FDF2F8', iconColor: '#EC4899' },
  { id: 'tutorials',   label: 'Tutorials',          icon: 'play',          screen: 'TutorialSettings',         color: '#ECFDF5', iconColor: '#059669' },
]
export function CoreSettingsScreen() {
  const navigation = useNavigation<NavProp>()

const renderItem = ({ item }: { item: SettingsCategory }) => (
  <TouchableOpacity
    style={[styles.card, { backgroundColor: item.color }]}
    activeOpacity={0.75}
    onPress={() => navigation.navigate(item.screen as any)}
  >
    <Ionicons name={APP_ICONS[item.icon] as any} size={28} color={item.iconColor} style={{ marginBottom: SPACING.sm }} />
    <Text style={styles.cardLabel}>{item.label}</Text>
  </TouchableOpacity>
)

  return (
    <SafeAreaView style={styles.root}>
      <FlatList
        data={CATEGORIES}
        keyExtractor={(item) => item.id}
        numColumns={3}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.row}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <Text style={styles.subtitle}>Manage your academy configuration</Text>
        }
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: 40,
  },
  row: {
    justifyContent: 'flex-start',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  card: {
    width: '31%',
    borderRadius: 12,
    padding: SPACING.lg,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardIcon: {
    fontSize: 28,
    marginBottom: SPACING.sm,
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
  },
})
