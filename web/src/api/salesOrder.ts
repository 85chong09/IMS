import request from '@/utils/request'

export interface SalesOrderQuery {
  page?: number
  pageSize?: number
  keyword?: string
  status?: string
  customerId?: string
  startDate?: string
  endDate?: string
}

export interface SalesOrderItemForm {
  materialId: string
  quantity: number
  unitPrice: number
  remark?: string
}

export interface SalesOrderForm {
  id?: string
  customerId: string
  warehouseId?: string
  items: SalesOrderItemForm[]
  shippingDate?: string
  estimatedArrivalDate?: string
  logisticsCompany?: string
  trackingNo?: string
  address?: string
  contact?: string
  phone?: string
  remark?: string
  status?: string
}

export const salesOrderApi = {
  getList: (params: SalesOrderQuery) => {
    return request.get('/sales-orders', { params })
  },

  getById: (id: string) => {
    return request.get(`/sales-orders/${id}`)
  },

  create: (data: SalesOrderForm) => {
    return request.post('/sales-orders', data)
  },

  update: (id: string, data: Partial<SalesOrderForm>) => {
    return request.put(`/sales-orders/${id}`, data)
  },

  delete: (id: string) => {
    return request.delete(`/sales-orders/${id}`)
  },

  submit: (id: string) => {
    return request.post(`/sales-orders/${id}/submit`)
  }
}
