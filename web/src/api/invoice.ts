import request from '@/utils/request'

export interface InvoiceQuery {
  page?: number
  pageSize?: number
  type?: 'RECEIVABLE' | 'PAYABLE'
  status?: string
  keyword?: string
  startDate?: string
  endDate?: string
}

export interface InvoiceStatisticsQuery {
  period?: 'day' | 'week' | 'month' | 'quarter' | 'year'
  date?: string
  type?: 'RECEIVABLE' | 'PAYABLE'
}

export interface InvoiceItemForm {
  materialId: string
  quantity: number
  unitPrice: number
  amount: number
  remark?: string
}

export interface InvoiceForm {
  id?: string
  type: 'RECEIVABLE' | 'PAYABLE'
  orderId?: string
  orderType?: string
  customerId?: string
  supplierId?: string
  totalAmount: number
  invoiceDate?: string
  dueDate?: string
  remark?: string
  items?: InvoiceItemForm[]
}

export const invoiceApi = {
  getStatistics: (params: InvoiceStatisticsQuery) => {
    return request.get('/invoices/statistics', { params })
  },

  getList: (params: InvoiceQuery) => {
    return request.get('/invoices', { params })
  },

  getById: (id: string) => {
    return request.get(`/invoices/${id}`)
  },

  create: (data: InvoiceForm) => {
    return request.post('/invoices', data)
  },

  update: (id: string, data: Partial<InvoiceForm>) => {
    return request.put(`/invoices/${id}`, data)
  },

  cancel: (id: string) => {
    return request.post(`/invoices/${id}/cancel`)
  },

  generateFromSalesOrder: (orderId: string) => {
    return request.post(`/invoices/generate-from-sales-order/${orderId}`)
  },

  generateFromPurchaseOrder: (orderId: string) => {
    return request.post(`/invoices/generate-from-purchase-order/${orderId}`)
  }
}
