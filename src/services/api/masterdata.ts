import { apiClient } from './client';

export interface Course {
  id: number;
  name: string;
  title: string;
  duration?: string;
  description?: string;
  isActive?: boolean;
}
export interface Batch {
  id: number;
  name: string;
  courseId?: number;
  startDate?: string;
  endDate?: string;
  isActive?: boolean;
}
export interface Fee {
  id: number;
  title: string;
  amount: number;
  frequency?: string;
  isRecurring?: boolean;
  taxIds?: number[];
  noOfDays?: number;
}
export interface Tax {
  id: number;
  name: string;
  rate: number;
  type: string;
}
export interface PaymentMethod {
  id: number;
  name: string;
  isActive?: boolean;
}
export interface Account {
  id: number;
  name: string;
  type?: string;
  balance?: number;
}
export interface Lecture {
  id: number;
  title: string;
  subject?: string;
  duration?: number;
  batchId?: number;
  date?: string;
}
export interface Document {
  id: number;
  name: string;
  required: boolean;
}
export interface TransactionType {
  name: string;
  id: number;
  type: string;
  description?: string;
}
export interface DashboardData {
  totalStudents?: number;
  activeStudents?: number;
  totalRevenue?: number;
  pendingFees?: number;
  totalStaff?: number;
  totalEmployees?: number;
  todayAttendance?: number;
  [key: string]: any;
}

// genericList endpoints return { message, data: { results, page, limit, total, pages } }
// single-item endpoints return { message, data: <object> }
// We unwrap response.data.data throughout
const d = <T>(res: any): T => res.data.data;
const list = <T>(res: any): T[] =>
  res.data.data?.results ?? res.data.data ?? [];

export const masterdataApi = {
  // ── Course ──────────────────────────────────────────────
  getAllCourses: async (): Promise<Course[]> => {
    const r = await apiClient.get('/masterdata/course/list');
    return list<Course>(r);
  },
  getCourseById: async (id: number): Promise<Course> =>
    d<Course>(await apiClient.get(`/masterdata/course/${id}`)),
  createCourse: async (data: any): Promise<Course> =>
    d<Course>(await apiClient.post('/masterdata/course', data)),
  updateCourse: async (id: number, data: any): Promise<Course> =>
    d<Course>(await apiClient.put(`/masterdata/course/${id}`, data)),
  deleteCourse: async (id: number): Promise<any> =>
    (await apiClient.delete(`/masterdata/course/${id}`)).data,
  filterCourses: async (
    page: number,
    limit: number,
    search?: string,
  ): Promise<any> => {
    const r = await apiClient.post(
      `/masterdata/course/filter?page=${page}&limit=${limit}`,
      { search },
    );
    return d(r);
  },

  // ── Batch ──────────────────────────────────────────────
  getAllBatches: async (): Promise<Batch[]> => {
    const r = await apiClient.get('/masterdata/batch/list');
    return list<Batch>(r);
  },
  getBatchById: async (id: number): Promise<Batch> =>
    d<Batch>(await apiClient.get(`/masterdata/batch/${id}`)),
  createBatch: async (data: any): Promise<Batch> =>
    d<Batch>(await apiClient.post('/masterdata/batch', data)),
  updateBatch: async (id: number, data: any): Promise<Batch> =>
    d<Batch>(await apiClient.put(`/masterdata/batch/${id}`, data)),
  deleteBatch: async (id: number): Promise<any> =>
    (await apiClient.delete(`/masterdata/batch/${id}`)).data,

  // ── Fee ──────────────────────────────────────────────
  getAllFees: async (): Promise<Fee[]> => {
    const r = await apiClient.get('/masterdata/fee/list');
    return list<Fee>(r);
  },
  getFeeById: async (id: number): Promise<Fee> =>
    d<Fee>(await apiClient.get(`/masterdata/fee/${id}`)),
  createFee: async (data: any): Promise<Fee> =>
    d<Fee>(await apiClient.post('/masterdata/fee', data)),
  updateFee: async (id: number, data: any): Promise<Fee> =>
    d<Fee>(await apiClient.put(`/masterdata/fee/${id}`, data)),
  deleteFee: async (id: number): Promise<any> =>
    (await apiClient.delete(`/masterdata/fee/${id}`)).data,

  // ── Tax ──────────────────────────────────────────────
  getAllTaxes: async (): Promise<Tax[]> => {
    const r = await apiClient.get('/masterdata/tax');
    return list<Tax>(r);
  },
  getTaxById: async (id: number): Promise<Tax> =>
    d<Tax>(await apiClient.get(`/masterdata/tax/${id}`)),
  createTax: async (data: any): Promise<Tax> =>
    d<Tax>(await apiClient.post('/masterdata/tax', data)),
  updateTax: async (id: number, data: any): Promise<Tax> =>
    d<Tax>(await apiClient.put(`/masterdata/tax/${id}`, data)),
  deleteTax: async (id: number): Promise<any> =>
    (await apiClient.delete(`/masterdata/tax/${id}`)).data,

  // ── Payment Method ──────────────────────────────────────────────
  getAllPaymentMethods: async (): Promise<PaymentMethod[]> => {
    const r = await apiClient.get('/masterdata/payment-method/list');
    return list<PaymentMethod>(r);
  },
  createPaymentMethod: async (data: any): Promise<PaymentMethod> =>
    d<PaymentMethod>(await apiClient.post('/masterdata/payment-method', data)),
  updatePaymentMethod: async (id: number, data: any): Promise<PaymentMethod> =>
    d<PaymentMethod>(
      await apiClient.put(`/masterdata/payment-method/${id}`, data),
    ),
  deletePaymentMethod: async (id: number): Promise<any> =>
    (await apiClient.delete(`/masterdata/payment-method/${id}`)).data,

  // ── Account ──────────────────────────────────────────────
  getAllAccounts: async (): Promise<Account[]> => {
    const r = await apiClient.get('/masterdata/account/list');
    return list<Account>(r);
  },
  createAccount: async (data: any): Promise<Account> =>
    d<Account>(await apiClient.post('/masterdata/account', data)),
  updateAccount: async (id: number, data: any): Promise<Account> =>
    d<Account>(await apiClient.put(`/masterdata/account/${id}`, data)),
  deleteAccount: async (id: number): Promise<any> =>
    (await apiClient.delete(`/masterdata/account/${id}`)).data,

  // ── Lecture ──────────────────────────────────────────────
  filterLectures: async (
    page: number,
    limit: number,
    search?: string,
  ): Promise<any> => {
    const r = await apiClient.post(
      `/masterdata/lecture/filter?page=${page}&limit=${limit}`,
      { searchFields: ['title', 'subject'], searchValues: [search ?? ''] },
    );
    return d(r); // { results, pages, total }
  },
  listLectures: async (): Promise<Lecture[]> => {
    const r = await apiClient.get('/masterdata/lecture/list');
    return list<Lecture>(r);
  },
  createLecture: async (data: any): Promise<Lecture> =>
    d<Lecture>(await apiClient.post('/masterdata/lecture', data)),
  updateLecture: async (id: number, data: any): Promise<Lecture> =>
    d<Lecture>(await apiClient.put(`/masterdata/lecture/${id}`, data)),
  deleteLecture: async (id: number): Promise<any> =>
    (await apiClient.delete(`/masterdata/lecture/${id}`)).data,

  // ── Document ──────────────────────────────────────────────
  getAllDocuments: async (): Promise<Document[]> => {
    const r = await apiClient.get('/masterdata/document/list');
    return list<Document>(r);
  },
  createDocument: async (data: any): Promise<Document> =>
    d<Document>(await apiClient.post('/masterdata/document', data)),
  updateDocument: async (id: number, data: any): Promise<Document> =>
    d<Document>(await apiClient.put(`/masterdata/document/${id}`, data)),
  deleteDocument: async (id: number): Promise<any> =>
    (await apiClient.delete(`/masterdata/document/${id}`)).data,

  // ── Transaction Type ──────────────────────────────────────────────
  getAllTransactionTypes: async (): Promise<TransactionType[]> => {
    const r = await apiClient.get('/masterdata/transaction-type/list');
    return list<TransactionType>(r);
  },
  createTransactionType: async (data: any): Promise<TransactionType> =>
    d<TransactionType>(
      await apiClient.post('/masterdata/transaction-type', data),
    ),
  updateTransactionType: async (
    id: number,
    data: any,
  ): Promise<TransactionType> =>
    d<TransactionType>(
      await apiClient.put(`/masterdata/transaction-type/${id}`, data),
    ),
  deleteTransactionType: async (id: number): Promise<any> =>
    (await apiClient.delete(`/masterdata/transaction-type/${id}`)).data,

  // ── Dashboard ──────────────────────────────────────────────
  getDashboard: async (): Promise<DashboardData> => {
    const r = await apiClient.get('/masterdata/panel');
    return d<DashboardData>(r);
  },
  // ── Tutorial ──────────────────────────────────────────────
  filterTutorials: async (
    page: number,
    limit: number,
    search?: string,
  ): Promise<any> => {
    const r = await apiClient.post(
      `/masterdata/tutorial/filter?page=${page}&limit=${limit}`,
      { searchFields: ['title'], searchValues: [search ?? ''] },
    );
    return d(r); // { results, pages, total }
  },
  createTutorial: async (data: any): Promise<any> =>
    d(await apiClient.post('/masterdata/tutorial', data)),
  updateTutorial: async (id: number, data: any): Promise<any> =>
    d(await apiClient.put(`/masterdata/tutorial/${id}`, data)),
  deleteTutorial: async (id: number): Promise<any> =>
    (await apiClient.delete(`/masterdata/tutorial/${id}`)).data,
  getTutorialById: async (id: number): Promise<any> =>
    d(await apiClient.get(`/masterdata/tutorial/${id}`)),
  getPresignedDownloadUrl: async (key: string): Promise<string> => {
    const res = await apiClient.post('/presigned-download', {
      key,
    });
    return res.data?.data?.url;
  },
};
