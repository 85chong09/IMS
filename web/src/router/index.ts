import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/store/user'
import { ROUTES } from '@/router/constants'

const routes: RouteRecordRaw[] = [
  {
    path: ROUTES.LOGIN,
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { title: '登录' }
  },
  {
    path: ROUTES.HOME,
    component: () => import('@/layout/index.vue'),
    redirect: ROUTES.DASHBOARD,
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
        redirect: ROUTES.MATERIAL_LIST,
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
        redirect: ROUTES.SYSTEM_USER,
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
        redirect: ROUTES.STORE_LIST,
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
        redirect: ROUTES.WAREHOUSE_LIST,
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
        redirect: ROUTES.PRINT_TEMPLATE_LIST,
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
        redirect: ROUTES.SUPPLIER_LIST,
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
        redirect: ROUTES.PURCHASE_ORDER,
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
        redirect: ROUTES.CUSTOMER_LIST,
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
        redirect: ROUTES.SALES_ORDER,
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
        redirect: ROUTES.PROMOTION_PRICE_LEVEL,
        meta: { title: '促销活动', icon: 'Discount' },
        children: [
          {
            path: 'price-level',
            name: 'PriceLevel',
            component: () => import('@/views/promotion/price-level.vue'),
            meta: { title: '价格等级' }
          }
        ]
      },
      {
        path: 'finance',
        name: 'Finance',
        redirect: ROUTES.FINANCE_INVOICE,
        meta: { title: '财务管理', icon: 'Money' },
        children: [
          {
            path: 'invoice',
            name: 'FinanceInvoice',
            component: () => import('@/views/finance/invoice.vue'),
            meta: { title: '应收应付' }
          },
          {
            path: 'payment',
            name: 'FinancePayment',
            component: () => import('@/views/finance/payment.vue'),
            meta: { title: '收付款管理' }
          },
          {
            path: 'expense',
            name: 'FinanceExpense',
            component: () => import('@/views/finance/expense.vue'),
            meta: { title: '日常开销' }
          },
          {
            path: 'profit',
            name: 'FinanceProfit',
            component: () => import('@/views/finance/profit.vue'),
            meta: { title: '利润分析' }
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
  
  if (to.path === ROUTES.LOGIN) {
    if (token) {
      next({ path: ROUTES.HOME })
    } else {
      next()
    }
  } else {
    if (!token) {
      next({ path: ROUTES.LOGIN, query: { redirect: to.fullPath } })
    } else {
      if (!userStore.userInfo) {
        try {
          await userStore.getCurrentUser()
        } catch {
          localStorage.removeItem('token')
          next({ path: ROUTES.LOGIN, query: { redirect: to.fullPath } })
          return
        }
      }
      next()
    }
  }
})

export default router
