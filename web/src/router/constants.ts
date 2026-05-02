export const ROUTES = {
  LOGIN: '/login',
  HOME: '/',
  DASHBOARD: '/dashboard',

  MATERIAL: '/material',
  MATERIAL_CATEGORY: '/material/category',
  MATERIAL_LIST: '/material/list',

  SYSTEM: '/system',
  SYSTEM_USER: '/system/user',
  SYSTEM_ROLE: '/system/role',

  STORE: '/store',
  STORE_LIST: '/store/list',

  WAREHOUSE: '/warehouse',
  WAREHOUSE_LIST: '/warehouse/list',

  PRINT_TEMPLATE: '/print-template',
  PRINT_TEMPLATE_LIST: '/print-template/list',

  SUPPLIER: '/supplier',
  SUPPLIER_LIST: '/supplier/list',

  PURCHASE: '/purchase',
  PURCHASE_ORDER: '/purchase/order',
  PURCHASE_RECEIPT: '/purchase/receipt',
  PURCHASE_RETURN: '/purchase/return',
  PURCHASE_ALERT: '/purchase/alert',

  CUSTOMER: '/customer',
  CUSTOMER_LIST: '/customer/list',

  SALES: '/sales',
  SALES_ORDER: '/sales/order',
  SALES_OUTBOUND: '/sales/outbound',
  SALES_RETURN: '/sales/return',

  PROMOTION: '/promotion',
  PROMOTION_PRICE_LEVEL: '/promotion/price-level',

  FINANCE: '/finance',
  FINANCE_INVOICE: '/finance/invoice',
  FINANCE_PAYMENT: '/finance/payment',
  FINANCE_EXPENSE: '/finance/expense',
  FINANCE_PROFIT: '/finance/profit'
} as const

export type RouteKey = keyof typeof ROUTES
