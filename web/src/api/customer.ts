import request from '@/utils/request'

export interface CustomerQuery {
  page?: number
  pageSize?: number
  keyword?: string
  status?: boolean
}

export interface CustomerForm {
  id?: string
  name?: string
  code?: string
  contact?: string
  phone?: string
  email?: string
  address?: string
  bankName?: string
  bankAccount?: string
  taxNumber?: string
  creditLimit?: number
  purchasePreference?: string
  status?: boolean
  description?: string
}

export const customerApi = {
  getList: (params: CustomerQuery) => {
    return request.get('/customers', { params })
  },

  getAll: () => {
    return request.get('/customers/all')
  },

  getById: (id: string) => {
    return request.get(`/customers/${id}`)
  },

  create: (data: CustomerForm) => {
    return request.post('/customers', data)
  },

  update: (id: string, data: CustomerForm) => {
    return request.put(`/customers/${id}`, data)
  },

  delete: (id: string) => {
    return request.delete(`/customers/${id}`)
  }
}
