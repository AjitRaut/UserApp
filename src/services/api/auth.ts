import { apiClient } from './client';

export type LoginType = 'student' | 'staff';

export interface LoginPayload {
  email: string;
  password: string;
  loginType: LoginType;
}

export interface UserData {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  type: 'student' | 'admin' | 'staff';
  status: string;
  roles?: Array<{ id: number; name: string; permissions: string[] }>;
}

export interface StudentData {
  id: number;
  firstName: string;
  lastName: string;
  rollNo: string;
  courseId: number[];
  batchId: number[];
  status: string;
  [key: string]: unknown;
}

export interface AcademyData {
  id: number;
  name: string;
  [key: string]: unknown;
}

export interface LoginResponse {
  message: string;
  data: {
    token: string;
    user: UserData;
    student?: StudentData;
    academy?: AcademyData;
  };
}

export interface ForgotPasswordPayload {
  email: string;
}

export const authApi = {
  login: async (payload: LoginPayload): Promise<LoginResponse> => {
    const response = await apiClient.post<LoginResponse>(
      '/auth/login',
      payload,
    );
    return response.data;
  },

  forgotPassword: async (payload: ForgotPasswordPayload) => {
    const response = await apiClient.post('/auth/forgot-password', payload);
    return response.data;
  },

  getProfile: async () => {
    const response = await apiClient.get('/profile');
    return response.data;
  },
  updateProfile: async (payload: {
    firstName?: string;
    middleName?: string;
    lastName?: string;
    phone?: string;
    profilePicture?: string;
  }) => {
    const response = await apiClient.post('/profile/update', payload);
    return response.data;
  },
};
