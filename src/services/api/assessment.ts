import { apiClient } from './client'

export interface AssessmentType {
  id: number
  name: string
  description?: string
  maxMarks?: number
  passingMarks?: number
}

export interface AssessmentTest {
  id: number
  name: string
  assessmentTypeId: number
  batchId?: number
  date?: string
  maxMarks?: number
  passingMarks?: number
}

export interface AssessmentAttempt {
  id: number
  studentId: number
  assessmentTestId: number
  marks?: number
  grade?: string
  remarks?: string
}

// Assessment controllers return raw objects (no { message, data } wrapper) → response.data
export const assessmentApi = {
  // Assessment Type
  filterAssessmentTypes: async (
    page: number,
    limit: number,
    search?: string,
  ): Promise<any> => {
    const response = await apiClient.post(
      `/assessment-type/list/filter?page=${page}&limit=${limit}`,
      {
        searchFields: ['name'],
        searchValues: [search],
      },
    )
    return response.data  // raw { results, page, limit, total, pages }
  },

  getAssessmentTypeById: async (id: number): Promise<AssessmentType> => {
    const response = await apiClient.get(`/assessment-type/${id}`)
    return response.data
  },

  getAllAssessmentTypes: async (): Promise<AssessmentType[]> => {
    const response = await apiClient.get('/assessment-type/all')
    return response.data ?? []
  },

  createAssessmentType: async (data: any): Promise<AssessmentType> => {
    const response = await apiClient.post('/assessment-type/create', data)
    return response.data
  },

  updateAssessmentType: async (id: number, data: any): Promise<AssessmentType> => {
    const response = await apiClient.put(`/assessment-type/update/${id}`, data)
    return response.data
  },

  deleteAssessmentType: async (id: number): Promise<any> => {
    const response = await apiClient.delete(`/assessment-type/delete/${id}`)
    return response.data
  },

  // Assessment Test
  filterAssessmentTests: async (
    page: number,
    limit: number,
    search?: string,
  ): Promise<any> => {
    const response = await apiClient.post(
      `/assessment-test/list/filter?page=${page}&limit=${limit}`,
      {
        searchFields: ['name'],
        searchValues: [search],
      },
    )
    return response.data
  },

  getAssessmentTestById: async (id: number): Promise<AssessmentTest> => {
    const response = await apiClient.get(`/assessment-test/${id}`)
    return response.data
  },

  createAssessmentTest: async (data: any): Promise<AssessmentTest> => {
    const response = await apiClient.post('/assessment-test/create', data)
    return response.data
  },

  updateAssessmentTest: async (id: number, data: any): Promise<AssessmentTest> => {
    const response = await apiClient.put(`/assessment-test/update/${id}`, data)
    return response.data
  },

  deleteAssessmentTest: async (id: number): Promise<any> => {
    const response = await apiClient.delete(`/assessment-test/delete/${id}`)
    return response.data
  },

  // Assessment Attempts
  filterAssessmentAttempts: async (
    page: number,
    limit: number,
    filters?: any,
  ): Promise<any> => {
    const response = await apiClient.post(
      `/assessment/list/filter?page=${page}&limit=${limit}`,
      filters,
    )
    return response.data
  },

  createAssessmentAttempt: async (data: any): Promise<AssessmentAttempt> => {
    const response = await apiClient.post('/assessment/create', data)
    return response.data
  },
}
