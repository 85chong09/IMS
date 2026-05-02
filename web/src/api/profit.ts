import request from '@/utils/request'

export interface ProfitSummaryQuery {
  period?: 'day' | 'week' | 'month' | 'quarter' | 'year'
  date?: string
  customerId?: string
  materialId?: string
}

export interface ProfitTrendQuery {
  period?: 'day' | 'month' | 'year'
}

export interface TopCustomersQuery {
  period?: 'day' | 'week' | 'month' | 'quarter' | 'year'
  limit?: number
}

export interface TopProductsQuery {
  period?: 'day' | 'week' | 'month' | 'quarter' | 'year'
  limit?: number
}

export const profitApi = {
  getSummary: (params: ProfitSummaryQuery) => {
    return request.get('/profits/summary', { params })
  },

  getTrend: (params: ProfitTrendQuery) => {
    return request.get('/profits/trend', { params })
  },

  getTopCustomers: (params: TopCustomersQuery) => {
    return request.get('/profits/top-customers', { params })
  },

  getTopProducts: (params: TopProductsQuery) => {
    return request.get('/profits/top-products', { params })
  }
}
