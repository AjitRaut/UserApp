import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@react-native-vector-icons/ionicons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppSelector } from '@/app/redux/hooks';
import { RootStackParamList } from '@/app/navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'UserDetail'>;

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

export default function UserDetailScreen({ route }: Props) {
  const { userId } = route.params;
  const user = useAppSelector(state =>
    state.users.list.find(u => u.id === userId)
  );

  if (!user) {
    return (
      <View style={styles.center}>
        <Ionicons name="person-outline" size={48} color="#9CA3AF" />
        <Text style={styles.notFound}>User not found.</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.avatarWrap}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.username}>{user.name}</Text>
        </View>
        <View style={styles.card}>
          <DetailRow icon="mail-outline" label="Email" value={user.email} />
          <View style={styles.divider} />
          <DetailRow icon="call-outline" label="Phone" value={user.phone} />
          <View style={styles.divider} />
          <DetailRow icon="globe-outline" label="Website" value={user.website} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailRow({ icon, label, value }: { icon: IoniconsName; label: string; value: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={20} color="#4F46E5" />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  content: { padding: 20, alignItems: 'center' },
  avatarWrap: { alignItems: 'center', marginBottom: 24, marginTop: 10 },
  avatar: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: '#4F46E5',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  avatarText: { color: '#fff', fontSize: 36, fontWeight: 'bold' },
  username: { fontSize: 22, fontWeight: '700', color: '#111827' },
  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 6, width: '100%',
    shadowColor: '#000', shadowOpacity: 0.06, shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6, elevation: 2,
  },
  row: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 14 },
  iconWrap: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: '#EEF2FF',
    alignItems: 'center', justifyContent: 'center',
  },
  rowText: { flex: 1 },
  label: { fontSize: 12, color: '#9CA3AF', marginBottom: 2 },
  value: { fontSize: 15, color: '#111827', fontWeight: '500' },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginHorizontal: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  notFound: { color: '#6B7280', fontSize: 16 },
});