import { apiClient } from './client';

export interface Transaction {
  id: number
  source?: string
  amount: string
  account?: { id: number; name: string; type: string; balance: string }
  payment_method?: { name: string } | null
  transactionType?: string
  transactionId?: string
  transactionDate: string
  note?: string | null
  studentId?: number | null
  balanceAfter?: string | null
  typeDetail?: { id: number; name: string; type: string } | null
}
export interface TransactionListResponse {
  results: Transaction[];
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export const transactionApi = {
  listTransactions: async (
    page: number,
    limit: number,
    filters?: any,
  ): Promise<TransactionListResponse> => {
    const response = await apiClient.post(
      `/transaction/list?page=${page}&limit=${limit}`,
      filters,
    );
    return response.data.data;
  },

  makePayment: async (data: any): Promise<any> => {
    const response = await apiClient.post('/transaction/payment', data);
    return response.data.data;
  },

  createExpense: async (data: any): Promise<any> => {
    const response = await apiClient.post('/transaction/expense', data);
    return response.data.data;
  },

  createIncome: async (data: any): Promise<any> => {
    const response = await apiClient.post('/transaction/income', data);
    return response.data.data;
  },

  createTransfer: async (data: any): Promise<any> => {
    const response = await apiClient.post('/transaction/transfer', data);
    return response.data.data;
  },
};
