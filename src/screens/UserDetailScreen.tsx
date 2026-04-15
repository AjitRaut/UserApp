import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppSelector } from '@/app/redux/hooks';
import { RootStackParamList } from '@/app/navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'UserDetail'>;

export default function UserDetailScreen({ route }: Props) {
  const { userId } = route.params;
  const user = useAppSelector(state =>
    state.users.list.find(u => u.id === userId)
  );

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>User not found.</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.avatarWrap}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.username}>{user.name}</Text>
        </View>
        <View style={styles.card}>
          <DetailRow icon="✉" label="Email" value={user.email} />
          <View style={styles.divider} />
          <DetailRow icon="📞" label="Phone" value={user.phone} />
          <View style={styles.divider} />
          <DetailRow icon="🌐" label="Website" value={user.website} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.icon}>{icon}</Text>
      <View>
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
  icon: { fontSize: 20, width: 28, textAlign: 'center' },
  label: { fontSize: 12, color: '#9CA3AF', marginBottom: 2 },
  value: { fontSize: 15, color: '#111827', fontWeight: '500' },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginHorizontal: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFound: { color: '#6B7280', fontSize: 16 },
});