import request from '@/utils/request'

export interface SalesOutboundQuery {
  page?: number
  pageSize?: number
  keyword?: string
  status?: string
  orderId?: string
  warehouseId?: string
}

export interface SalesOutboundItemForm {
  orderItemId: string
  quantity: number
  remark?: string
}

export interface SalesOutboundForm {
  id?: string
  orderId: string
  warehouseId: string
  items: SalesOutboundItemForm[]
  outboundDate?: string
  contact?: string
  phone?: string
  address?: string
  logisticsCompany?: string
  trackingNo?: string
  remark?: string
}

export const salesOutboundApi = {
  getList: (params: SalesOutboundQuery) => {
    return request.get('/sales-outbounds', { params })
  },

  getById: (id: string) => {
    return request.get(`/sales-outbounds/${id}`)
  },

  create: (data: SalesOutboundForm) => {
    return request.post('/sales-outbounds', data)
  },

  confirm: (id: string) => {
    return request.post(`/sales-outbounds/${id}/confirm`)
  },

  delete: (id: string) => {
    return request.delete(`/sales-outbounds/${id}`)
  }
}
