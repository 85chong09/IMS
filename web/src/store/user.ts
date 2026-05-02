import { defineStore } from 'pinia'
import { ref } from 'vue'
import { authApi } from '@/api/auth'
import router from '@/router'
import { ROUTES } from '@/router/constants'
import { ElMessage } from 'element-plus'

export interface UserInfo {
  id: string
  username: string
  name: string
  email?: string
  phone?: string
  avatar?: string
  roleId?: string
  storeId?: string
  role?: {
    id: string
    name: string
    code: string
    permissions: string[]
  }
}

export const useUserStore = defineStore('user', () => {
  const token = ref<string>(localStorage.getItem('token') || '')
  const userInfo = ref<UserInfo | null>(null)
  const permissions = ref<string[]>([])

  const setToken = (newToken: string) => {
    token.value = newToken
    localStorage.setItem('token', newToken)
  }

  const login = async (username: string, password: string) => {
    const res = await authApi.login({ username, password })
    if (res.success) {
      setToken(res.data.token)
      userInfo.value = res.data.user
      permissions.value = res.data.user.role?.permissions || []
      ElMessage.success('登录成功')
      return true
    } else {
      ElMessage.error(res.message || '登录失败')
      return false
    }
  }

  const logout = () => {
    token.value = ''
    userInfo.value = null
    permissions.value = []
    localStorage.removeItem('token')
    router.push(ROUTES.LOGIN)
    ElMessage.success('已退出登录')
  }

  const getCurrentUser = async () => {
    try {
      const res = await authApi.getCurrentUser()
      if (res.success) {
        userInfo.value = res.data
        permissions.value = res.data.role?.permissions || []
      } else {
        throw new Error(res.message)
      }
    } catch (error) {
      throw error
    }
  }

  const hasPermission = (permission: string): boolean => {
    if (permissions.value.includes('*')) return true
    return permissions.value.includes(permission)
  }

  return {
    token,
    userInfo,
    permissions,
    setToken,
    login,
    logout,
    getCurrentUser,
    hasPermission
  }
})
