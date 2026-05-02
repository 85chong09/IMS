import request from '@/utils/request'

export interface UserQuery {
  page?: number
  pageSize?: number
  keyword?: string
}

export interface UserForm {
  username?: string
  password?: string
  name?: string
  email?: string
  phone?: string
  status?: boolean
  roleId?: string
  storeId?: string
}

export const userApi = {
  getList: (params: UserQuery) => {
    return request.get('/users', { params })
  },

  getById: (id: string) => {
    return request.get(`/users/${id}`)
  },

  create: (data: UserForm) => {
    return request.post('/users', data)
  },

  update: (id: string, data: UserForm) => {
    return request.put(`/users/${id}`, data)
  },

  delete: (id: string) => {
    return request.delete(`/users/${id}`)
  }
}
