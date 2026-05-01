import request from '@/utils/request'

export const authApi = {
  login: (data: { username: string; password: string }) => {
    return request.post('/auth/login', data)
  },

  getCurrentUser: () => {
    return request.get('/auth/current')
  }
}
