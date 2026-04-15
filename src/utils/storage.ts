import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '../types';

const USERS_KEY = '@users_list';

export const saveUsers = async (users: User[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch (e) {
    console.error('Failed to save users:', e);
  }
};

export const loadUsers = async (): Promise<User[] | null> => {
  try {
    const data = await AsyncStorage.getItem(USERS_KEY);
    return data ? (JSON.parse(data) as User[]) : null;
  } catch (e) {
    console.error('Failed to load users:', e);
    return null;
  }
};