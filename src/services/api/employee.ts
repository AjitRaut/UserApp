import { apiClient } from './client';

export interface EmployeeType {
  id: number;
  type: string;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: number;
  firstName: string;
  middleName?: string;
  lastName: string;
  email?: string;
  phone?: string;
  alternatePhone?: string;
  type?: EmployeeType;
  status?: string;
  photo?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  dob?: string;
  postalCode?: string;
  joiningDate?: string;
  salary?: number;
  documents?: any[];
  created_at?: string;
  updated_at?: string;
}

export interface EmployeeListResponse {
  results: Employee[];
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface AttendanceRecord {
  id: number;
  employeeId: number;
  date: string;
  status: string;
}

// All endpoints return { message, data: <payload> } → unwrap response.data.data
export const employeeApi = {
  filterEmployees: async (
    page: number,
    limit: number,
    search?: string,
  ): Promise<EmployeeListResponse> => {
    const response = await apiClient.post(
      `/employee/filter?page=${page}&limit=${limit}`,
      { searchFields: ['firstName', 'lastName'], searchValues: [search ?? ''] },
    );
    return response.data.data;
  },

  getEmployeeById: async (id: number): Promise<Employee> => {
    const response = await apiClient.get(`/employee/${id}`);
    return response.data.data;
  },

  getEmployeeTypes: async (): Promise<any[]> => {
    const response = await apiClient.get('/employee/types');
    return response.data.data ?? [];
  },

  getAttendanceByDate: async (date: string): Promise<AttendanceRecord[]> => {
    const response = await apiClient.get(`/employee/attendance/${date}`);
    return response.data.data ?? [];
  },

  addAttendance: async (data: any): Promise<any> => {
    const response = await apiClient.post('/employee/attendance', data);
    return response.data.data;
  },

  generateAttendanceReport: async (data: any): Promise<any> => {
    const response = await apiClient.post('/employee/attendance-report', data);
    return response.data.data;
  },

  createEmployee: async (data: any): Promise<Employee> => {
    const response = await apiClient.post('/employee', data);
    return response.data.data;
  },

  updateEmployee: async (id: number, data: any): Promise<Employee> => {
    const response = await apiClient.put(`/employee/update/${id}`, data);
    return response.data.data;
  },

  deleteEmployee: async (id: number): Promise<any> => {
    const response = await apiClient.delete(`/employee/delete/${id}`);
    return response.data;
  },
};

// Alias used by screens that import filterEmployees directly
export const filterEmployees = employeeApi.filterEmployees;
export const getAttendanceByDate = employeeApi.getAttendanceByDate;
export const addAttendance = employeeApi.addAttendance;
