import { create } from 'zustand';
import {
  authApi,
  LoginPayload,
  UserData,
  StudentData,
  AcademyData,
} from '@/services/api';
import { Storage } from '@/utils/storage';
import { logger } from '@/utils/logger';

interface AuthState {
  token: string | null;
  user: UserData | null;
  student: StudentData | null;
  academy: AcademyData | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;

  // Actions
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => void;
  initializeAuth: () => void;
  setLoading: (loading: boolean) => void;
  refreshUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>(set => ({
  token: null,
  user: null,
  student: null,
  academy: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,

  setLoading: loading => set({ isLoading: loading }),

  initializeAuth: () => {
    try {
      const token = Storage.get('auth_token');
      const userRaw = Storage.get('auth_user');
      const studentRaw = Storage.get('auth_student');
      const academyRaw = Storage.get('auth_academy');

      if (token && userRaw) {
        const user: UserData = JSON.parse(userRaw);
        const student: StudentData | null = studentRaw
          ? JSON.parse(studentRaw)
          : null;
        const academy: AcademyData | null = academyRaw
          ? JSON.parse(academyRaw)
          : null;
        set({
          token,
          user,
          student,
          academy,
          isAuthenticated: true,
          isInitialized: true,
        });
        logger.log('Auth initialized from storage, user type:', user.type);
      } else {
        set({ isInitialized: true });
      }
    } catch (error) {
      logger.error('Failed to initialize auth:', error);
      set({ isInitialized: true });
    }
  },

  login: async (payload: LoginPayload) => {
    set({ isLoading: true });
    try {
      const response = await authApi.login(payload);
      const { token, user, student, academy } = response.data;

      // Persist to MMKV
      Storage.set('auth_token', token);
      Storage.set('auth_user', JSON.stringify(user));
      if (student) Storage.set('auth_student', JSON.stringify(student));
      if (academy) Storage.set('auth_academy', JSON.stringify(academy));

      set({
        token,
        user,
        student: student ?? null,
        academy: academy ?? null,
        isAuthenticated: true,
        isLoading: false,
      });
      logger.log('Login successful, user type:', user.type);
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: () => {
    Storage.delete('auth_token');
    Storage.delete('auth_user');
    Storage.delete('auth_student');
    Storage.delete('auth_academy');
    set({
      token: null,
      user: null,
      student: null,
      academy: null,
      isAuthenticated: false,
    });
    logger.log('User logged out');
  },
  refreshUser: async () => {
    try {
      const response = await authApi.getProfile();
      const user: UserData = response.data;
      Storage.set('auth_user', JSON.stringify(user));
      set({ user });
    } catch (error) {
      logger.error('Failed to refresh user:', error);
    }
  },
}));
