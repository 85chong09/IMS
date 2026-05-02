import request from '@/utils/request'

export interface ExpenseCategoryForm {
  id?: string
  name: string
  code?: string
  parentId?: string
  description?: string
  sortOrder?: number
  status?: boolean
}

export interface ExpenseQuery {
  page?: number
  pageSize?: number
  categoryId?: string
  keyword?: string
  startDate?: string
  endDate?: string
}

export interface ExpenseStatisticsQuery {
  period?: 'month' | 'year'
  categoryId?: string
}

export interface ExpenseForm {
  id?: string
  categoryId: string
  amount: number
  expenseDate?: string
  description?: string
  payer?: string
  receiptNo?: string
  remark?: string
}

export const expenseApi = {
  getCategories: () => {
    return request.get('/expenses/categories')
  },

  createCategory: (data: ExpenseCategoryForm) => {
    return request.post('/expenses/categories', data)
  },

  updateCategory: (id: string, data: Partial<ExpenseCategoryForm>) => {
    return request.put(`/expenses/categories/${id}`, data)
  },

  deleteCategory: (id: string) => {
    return request.delete(`/expenses/categories/${id}`)
  },

  getStatistics: (params: ExpenseStatisticsQuery) => {
    return request.get('/expenses/statistics', { params })
  },

  getList: (params: ExpenseQuery) => {
    return request.get('/expenses', { params })
  },

  getById: (id: string) => {
    return request.get(`/expenses/${id}`)
  },

  create: (data: ExpenseForm) => {
    return request.post('/expenses', data)
  },

  update: (id: string, data: Partial<ExpenseForm>) => {
    return request.put(`/expenses/${id}`, data)
  },

  delete: (id: string) => {
    return request.delete(`/expenses/${id}`)
  }
}
