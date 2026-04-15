import { useAuthStore } from '@/store';
import { LoginPayload } from '@/services/api';

export function useAuth() {
  const {
    token,
    user,
    student,
    academy,
    isAuthenticated,
    isLoading,
    login,
    logout,
    refreshUser,
  } = useAuthStore();

  const handleLogin = async (payload: LoginPayload) => {
    await login(payload);
  };

  const handleLogout = () => {
    logout();
  };

  const isStudent = user?.type === 'student';
  const isAdmin = user?.type === 'admin';
  const isStaff = user?.type === 'staff';
  const fullName = user ? `${user.firstName} ${user.lastName}` : '';

  return {
    token,
    user,
    student,
    academy,
    isAuthenticated,
    isLoading,
    isStudent,
    isAdmin,
    isStaff,
    fullName,
    login: handleLogin,
    logout: handleLogout,
    refreshUser,
  };
}
