import request from '@/utils/request'

export interface MaterialCategoryForm {
  name?: string
  code?: string
  parentId?: string | null
  sortOrder?: number
  status?: boolean
}

export const materialCategoryApi = {
  getTree: () => {
    return request.get('/material-categories/tree')
  },

  getAll: () => {
    return request.get('/material-categories/all')
  },

  getById: (id: string) => {
    return request.get(`/material-categories/${id}`)
  },

  create: (data: MaterialCategoryForm) => {
    return request.post('/material-categories', data)
  },

  update: (id: string, data: MaterialCategoryForm) => {
    return request.put(`/material-categories/${id}`, data)
  },

  delete: (id: string) => {
    return request.delete(`/material-categories/${id}`)
  }
}
