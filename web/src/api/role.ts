import request from '@/utils/request'

export interface RoleForm {
  name?: string
  code?: string
  description?: string
  permissions?: string[]
}

export const roleApi = {
  getList: (params?: { page?: number; pageSize?: number }) => {
    return request.get('/roles', { params })
  },

  getAll: () => {
    return request.get('/roles/all')
  },

  getPermissions: () => {
    return request.get('/roles/permissions')
  },

  getById: (id: string) => {
    return request.get(`/roles/${id}`)
  },

  create: (data: RoleForm) => {
    return request.post('/roles', data)
  },

  update: (id: string, data: RoleForm) => {
    return request.put(`/roles/${id}`, data)
  },

  delete: (id: string) => {
    return request.delete(`/roles/${id}`)
  }
}
