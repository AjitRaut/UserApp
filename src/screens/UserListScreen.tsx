import React, { useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@react-native-vector-icons/ionicons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { saveUsers, loadUsers } from '../utils/storage';
import { User } from '../types';
import { useAppDispatch, useAppSelector } from '@/app/redux/hooks';
import { RootStackParamList } from '@/app/navigation/AppNavigator';
import { setError, setLoading } from '@/app/redux/slices/uiSlice';
import { deleteUser, setUsers } from '@/app/redux/slices/usersSlice';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'UserList'>;
};

export default function UserListScreen({ navigation }: Props) {
  const dispatch = useAppDispatch();
  const users = useAppSelector(state => state.users.list);
  const loading = useAppSelector(state => state.ui.loading);
  const error = useAppSelector(state => state.ui.error);

  useEffect(() => {
    const initUsers = async () => {
      dispatch(setLoading(true));
      dispatch(setError(null));
      try {
        const local = await loadUsers();
        if (local && local.length > 0) {
          dispatch(setUsers(local));
        } else {
          const res = await fetch('https://jsonplaceholder.typicode.com/users');
          if (!res.ok) throw new Error('Network error');
          const data: User[] = await res.json();
          dispatch(setUsers(data));
          await saveUsers(data);
        }
      } catch (e: any) {
        dispatch(setError(e.message ?? 'Something went wrong'));
      } finally {
        dispatch(setLoading(false));
      }
    };
    initUsers();
  }, []);

  useEffect(() => {
    if (users.length > 0) saveUsers(users);
  }, [users]);

  const handleDelete = useCallback((id: number, name: string) => {
    Alert.alert('Delete User', `Remove ${name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => dispatch(deleteUser(id)) },
    ]);
  }, [dispatch]);

  const renderItem = useCallback(({ item }: { item: User }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('UserDetail', { userId: item.id })}
      activeOpacity={0.75}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        <View style={styles.emailRow}>
          <Ionicons name="mail-outline" size={13} color="#6B7280" />
          <Text style={styles.email}>{item.email}</Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.deleteBtn}
        onPress={() => handleDelete(item.id, item.name)}
      >
        <Ionicons name="close-circle" size={22} color="#DC2626" />
      </TouchableOpacity>
    </TouchableOpacity>
  ), [navigation, handleDelete]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>Loading users...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Ionicons name="warning-outline" size={32} color="#DC2626" />
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <FlatList
        data={users}
        keyExtractor={item => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.center}>
            <Ionicons name="people-outline" size={48} color="#9CA3AF" />
            <Text style={styles.empty}>No users found.</Text>
          </View>
        }
      />
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddUser')}
      >
        <Ionicons name="add" size={32} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  list: { padding: 12, paddingBottom: 90 },
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 12, padding: 14, marginBottom: 10,
    shadowColor: '#000', shadowOpacity: 0.06, shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6, elevation: 2,
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#4F46E5',
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  avatarText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  info: { flex: 1 },
  name: { fontSize: 16, fontWeight: '600', color: '#111827' },
  emailRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  email: { fontSize: 13, color: '#6B7280' },
  deleteBtn: { padding: 6 },
  fab: {
    position: 'absolute', bottom: 24, right: 24, width: 58, height: 58,
    borderRadius: 29, backgroundColor: '#4F46E5', alignItems: 'center',
    justifyContent: 'center', shadowColor: '#4F46E5', shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 4 }, shadowRadius: 8, elevation: 6,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  loadingText: { marginTop: 10, color: '#6B7280' },
  errorText: { color: '#DC2626', fontSize: 16, marginTop: 8 },
  empty: { textAlign: 'center', color: '#9CA3AF', marginTop: 12, fontSize: 15 },
});