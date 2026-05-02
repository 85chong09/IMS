import request from '@/utils/request'

export interface PaymentQuery {
  page?: number
  pageSize?: number
  type?: 'RECEIPT' | 'PAYMENT'
  keyword?: string
  startDate?: string
  endDate?: string
}

export interface WriteOffItem {
  invoiceId: string
  amount: number
  remark?: string
}

export interface PaymentForm {
  id?: string
  type: 'RECEIPT' | 'PAYMENT'
  method?: 'CASH' | 'BANK_TRANSFER' | 'WECHAT' | 'ALIPAY' | 'CREDIT_CARD' | 'OTHER'
  invoiceId?: string
  customerId?: string
  supplierId?: string
  amount: number
  paymentDate?: string
  receiptNo?: string
  payer?: string
  payee?: string
  remark?: string
  writeOffs?: WriteOffItem[]
}

export const paymentApi = {
  getList: (params: PaymentQuery) => {
    return request.get('/payments', { params })
  },

  getById: (id: string) => {
    return request.get(`/payments/${id}`)
  },

  create: (data: PaymentForm) => {
    return request.post('/payments', data)
  },

  writeOff: (paymentId: string, writeOffs: WriteOffItem[]) => {
    return request.post(`/payments/write-off/${paymentId}`, { writeOffs })
  },

  getPendingInvoices: (type: 'RECEIVABLE' | 'PAYABLE') => {
    return request.get(`/payments/pending-invoices/${type}`)
  }
}
