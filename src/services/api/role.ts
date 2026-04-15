import { apiClient } from './client'

export interface Permission {
  key: string
  label: string
  group: string
}

export interface Role {
  id: number
  name: string
  permissions: string[]
}

export interface CreateRolePayload {
  name: string
  permissions: string[]
}

// RoleController returns raw objects (no { message, data } wrapper) → response.data
export const roleApi = {
  listRoles: async (): Promise<Role[]> => {
    const response = await apiClient.get('/role/list')
    return response.data ?? []
  },

  getRoleById: async (id: number): Promise<Role> => {
    const response = await apiClient.get(`/role/${id}`)
    return response.data
  },

  getPermissions: async (): Promise<Permission[]> => {
    const response = await apiClient.get('/role/permissions')
    return response.data ?? []
  },

  createRole: async (data: CreateRolePayload): Promise<Role> => {
    const response = await apiClient.post('/role', data)
    return response.data
  },

  updateRole: async (id: number, data: any): Promise<Role> => {
    const response = await apiClient.put(`/role/${id}`, data)
    return response.data
  },

  deleteRole: async (id: number): Promise<any> => {
    const response = await apiClient.delete(`/role/${id}`)
    return response.data
  },
}
