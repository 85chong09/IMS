import request from '@/utils/request'

export interface SalesReturnQuery {
  page?: number
  pageSize?: number
  keyword?: string
  status?: string
  orderId?: string
  warehouseId?: string
}

export interface SalesReturnItemForm {
  orderItemId: string
  quantity: number
  reason?: string
  remark?: string
}

export interface SalesReturnForm {
  id?: string
  orderId: string
  warehouseId: string
  items: SalesReturnItemForm[]
  returnDate?: string
  reason?: string
  remark?: string
}

export const salesReturnApi = {
  getList: (params: SalesReturnQuery) => {
    return request.get('/sales-returns', { params })
  },

  getById: (id: string) => {
    return request.get(`/sales-returns/${id}`)
  },

  create: (data: SalesReturnForm) => {
    return request.post('/sales-returns', data)
  },

  confirm: (id: string) => {
    return request.post(`/sales-returns/${id}/confirm`)
  },

  delete: (id: string) => {
    return request.delete(`/sales-returns/${id}`)
  }
}
