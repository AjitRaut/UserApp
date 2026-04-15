import { apiClient } from './client';

export type FilterOptions = Record<string, any>;

export interface Student {
  id: number;
  rollNo: number;
  firstName: string;
  middleName?: string;
  lastName: string;
  email?: string;
  phone?: string;
  dob?: string;
  photo?: string;
  gender?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  guardianName?: string;
  guardianRelation?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  courseId?: number[];
  batchId?: number[];
  roomId?: number;
  enrollmentDate?: string;
  status: string;
  documents?: any[];
  userId?: number;
}

export interface Invoice {
  id: number;
  invoiceNumber: string;
  studentId: number;
  date: string;
  dueDate?: string;
  grandTotal: number;
  taxTotal?: number;
  paid: number;
  status: string;
  note?: string;
  items: any[];
  createdBy?: number;
}

export interface StudentListResponse {
  results: Student[];
  page: number;
  limit: number;
  total: number;
  pages: number;
}

// All these endpoints return { message, data: <payload> }
// so we unwrap response.data.data
export const studentApi = {
  filterStudents: async (
    page: number,
    limit: number,
    search?: string,
    filterOptions?: FilterOptions,
  ): Promise<StudentListResponse> => {
    console.log('Filtering students with', {
      page,
      limit,
      search,
      filterOptions,
    });
    const response = await apiClient.post(
      `/student/filter?page=${page}&limit=${limit}`,
      { search, filterOptions },
    );
    return response.data.data;
  },

  createStudent: async (data: any): Promise<Student> => {
    const response = await apiClient.post('/student', data);
    return response.data.data;
  },

  inactivateStudent: async (id: number): Promise<any> => {
    const response = await apiClient.put(`/student/${id}/inactive`, {});
    return response.data;
  },

  deleteStudent: async (id: number): Promise<any> => {
    const response = await apiClient.delete(`/student/${id}`);
    return response.data;
  },

  updateStudent: async (id: number, data: any): Promise<any> => {
    const response = await apiClient.put(`/student/update/${id}`, data);
    return response.data.data;
  },

  assignRoom: async (studentId: number, roomId: number): Promise<any> => {
    const response = await apiClient.post('/student/assign-room', {
      studentId,
      roomId,
    });
    return response.data;
  },

  // Returns { student, feePayments, invoices, updateRequests, roomAllotments }
  getStudentById: async (id: number): Promise<any> => {
    const response = await apiClient.get(`/student/${id}`);
    return response.data.data;
  },

  getNextRollNo: async (): Promise<number> => {
    const response = await apiClient.get('/student/next-roll-no');
    return response.data.data?.nextRollNo ?? 1;
  },

  // Returns the Invoice object directly
  getInvoiceById: async (invoiceId: number): Promise<Invoice> => {
    const response = await apiClient.get(`/student/invoice/${invoiceId}`);
    return response.data.data;
  },

  getFeePayments: async (body: any): Promise<any> => {
    const response = await apiClient.post('/student/fee-payment', body);
    return response.data.data;
  },

  generateInvoices: async (studentId: number): Promise<any> => {
    const response = await apiClient.post(
      `/student/generate-invoices/${studentId}`,
    );
    return response.data;
  },

  getAllNotifications: async (): Promise<any[]> => {
    const response = await apiClient.get('/student/get-all-notifications');
    return response.data.data ?? [];
  },

  getFeesReminder: async (studentId: number): Promise<any[]> => {
    const response = await apiClient.get(`/student/reminder/${studentId}`);
    return response.data.data ?? [];
  },

  getAllFeesReminder: async (): Promise<any[]> => {
    const response = await apiClient.get('/student/reminder');
    return response.data.data ?? [];
  },
};
