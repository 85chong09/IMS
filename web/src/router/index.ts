import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/store/user'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/',
    component: () => import('@/layout/index.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '仪表盘', icon: 'Odometer' }
      },
      {
        path: 'material',
        name: 'Material',
        redirect: '/material/list',
        meta: { title: '物料管理', icon: 'Goods' },
        children: [
          {
            path: 'category',
            name: 'MaterialCategory',
            component: () => import('@/views/material/category.vue'),
            meta: { title: '物料分类' }
          },
          {
            path: 'list',
            name: 'MaterialList',
            component: () => import('@/views/material/list.vue'),
            meta: { title: '物料档案' }
          }
        ]
      },
      {
        path: 'system',
        name: 'System',
        redirect: '/system/user',
        meta: { title: '系统管理', icon: 'Setting' },
        children: [
          {
            path: 'user',
            name: 'SystemUser',
            component: () => import('@/views/system/user.vue'),
            meta: { title: '用户管理' }
          },
          {
            path: 'role',
            name: 'SystemRole',
            component: () => import('@/views/system/role.vue'),
            meta: { title: '角色管理' }
          }
        ]
      },
      {
        path: 'store',
        name: 'Store',
        redirect: '/store/list',
        meta: { title: '门店管理', icon: 'OfficeBuilding' },
        children: [
          {
            path: 'list',
            name: 'StoreList',
            component: () => import('@/views/store/list.vue'),
            meta: { title: '门店列表' }
          }
        ]
      },
      {
        path: 'warehouse',
        name: 'Warehouse',
        redirect: '/warehouse/list',
        meta: { title: '仓库管理', icon: 'Warehouse' },
        children: [
          {
            path: 'list',
            name: 'WarehouseList',
            component: () => import('@/views/warehouse/list.vue'),
            meta: { title: '仓库列表' }
          }
        ]
      },
      {
        path: 'print-template',
        name: 'PrintTemplate',
        redirect: '/print-template/list',
        meta: { title: '打印模板', icon: 'Printer' },
        children: [
          {
            path: 'list',
            name: 'PrintTemplateList',
            component: () => import('@/views/print-template/list.vue'),
            meta: { title: '模板列表' }
          }
        ]
      },
      {
        path: 'supplier',
        name: 'Supplier',
        redirect: '/supplier/list',
        meta: { title: '供应商管理', icon: 'OfficeBuilding' },
        children: [
          {
            path: 'list',
            name: 'SupplierList',
            component: () => import('@/views/supplier/list.vue'),
            meta: { title: '供应商列表' }
          }
        ]
      },
      {
        path: 'purchase',
        name: 'Purchase',
        redirect: '/purchase/order',
        meta: { title: '采购管理', icon: 'ShoppingCart' },
        children: [
          {
            path: 'order',
            name: 'PurchaseOrder',
            component: () => import('@/views/purchase/order.vue'),
            meta: { title: '采购订单' }
          },
          {
            path: 'receipt',
            name: 'PurchaseReceipt',
            component: () => import('@/views/purchase/receipt.vue'),
            meta: { title: '商品入库' }
          },
          {
            path: 'return',
            name: 'PurchaseReturn',
            component: () => import('@/views/purchase/return.vue'),
            meta: { title: '采购退货' }
          },
          {
            path: 'alert',
            name: 'InventoryAlert',
            component: () => import('@/views/purchase/alert.vue'),
            meta: { title: '库存提醒' }
          }
        ]
      },
      {
        path: 'customer',
        name: 'Customer',
        redirect: '/customer/list',
        meta: { title: '客户管理', icon: 'User' },
        children: [
          {
            path: 'list',
            name: 'CustomerList',
            component: () => import('@/views/customer/list.vue'),
            meta: { title: '客户列表' }
          }
        ]
      },
      {
        path: 'sales',
        name: 'Sales',
        redirect: '/sales/order',
        meta: { title: '销售管理', icon: 'Goods' },
        children: [
          {
            path: 'order',
            name: 'SalesOrder',
            component: () => import('@/views/sales/order.vue'),
            meta: { title: '销售订单' }
          },
          {
            path: 'outbound',
            name: 'SalesOutbound',
            component: () => import('@/views/sales/outbound.vue'),
            meta: { title: '销售出库' }
          },
          {
            path: 'return',
            name: 'SalesReturn',
            component: () => import('@/views/sales/return.vue'),
            meta: { title: '销售售后' }
          }
        ]
      },
      {
        path: 'promotion',
        name: 'Promotion',
        redirect: '/promotion/price-level',
        meta: { title: '促销活动', icon: 'Discount' },
        children: [
          {
            path: 'price-level',
            name: 'PriceLevel',
            component: () => import('@/views/promotion/price-level.vue'),
            meta: { title: '价格等级' }
          }
        ]
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(async (to, _from, next) => {
  document.title = (to.meta.title as string) || '进销存管理系统'
  
  const userStore = useUserStore()
  const token = localStorage.getItem('token')
  
  if (to.path === '/login') {
    if (token) {
      next({ path: '/' })
    } else {
      next()
    }
  } else {
    if (!token) {
      next({ path: '/login', query: { redirect: to.fullPath } })
    } else {
      if (!userStore.userInfo) {
        try {
          await userStore.getCurrentUser()
        } catch {
          localStorage.removeItem('token')
          next({ path: '/login', query: { redirect: to.fullPath } })
          return
        }
      }
      next()
    }
  }
})

export default router
