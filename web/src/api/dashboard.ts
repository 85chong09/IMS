import request from '@/utils/request'

export interface InventorySummaryQuery {
  period?: 'day' | 'month' | 'year'
  date?: string
}

export interface ProductAnalysisQuery {
  period?: 'day' | 'month' | 'year'
  date?: string
  limit?: number
}

export const dashboardApi = {
  getInventorySummary: (params: InventorySummaryQuery) => {
    return request.get('/dashboard/inventory-summary', { params })
  },

  getProductAnalysis: (params: ProductAnalysisQuery) => {
    return request.get('/dashboard/product-analysis', { params })
  },

  getBusinessStatus: () => {
    return request.get('/dashboard/business-status')
  }
}
