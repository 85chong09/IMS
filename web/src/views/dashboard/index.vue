<template>
  <div class="dashboard-container">
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #409eff;">
              <el-icon><Goods /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.materials }}</div>
              <div class="stat-label">物料总数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #67c23a;">
              <el-icon><User /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.users }}</div>
              <div class="stat-label">员工数量</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #e6a23c;">
              <el-icon><OfficeBuilding /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.stores }}</div>
              <div class="stat-label">门店数量</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #f56c6c;">
              <el-icon><Warehouse /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.warehouses }}</div>
              <div class="stat-label">仓库数量</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="16">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>经营状况看板</span>
              <el-tag type="primary">今日实时</el-tag>
            </div>
          </template>
          <el-row :gutter="20">
            <el-col :span="6">
              <div class="business-stat">
                <div class="business-icon" style="background: rgba(64, 158, 255, 0.1);">
                  <el-icon color="#409eff" :size="24"><Money /></el-icon>
                </div>
                <div class="business-info">
                  <div class="business-value">{{ formatCurrency(businessStatus.today.turnover) }}</div>
                  <div class="business-label">今日营业额</div>
                </div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="business-stat">
                <div class="business-icon" style="background: rgba(103, 194, 58, 0.1);">
                  <el-icon color="#67c23a" :size="24"><TrendCharts /></el-icon>
                </div>
                <div class="business-info">
                  <div class="business-value profit">
                    {{ formatCurrency(businessStatus.today.profit) }}
                  </div>
                  <div class="business-label">今日利润</div>
                </div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="business-stat">
                <div class="business-icon" style="background: rgba(230, 162, 60, 0.1);">
                  <el-icon color="#e6a23c" :size="24"><Wallet /></el-icon>
                </div>
                <div class="business-info">
                  <div class="business-value">{{ formatCurrency(businessStatus.current.cashBalance) }}</div>
                  <div class="business-label">当前资金结余</div>
                </div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="business-stat">
                <div class="business-icon" style="background: rgba(245, 108, 108, 0.1);">
                  <el-icon color="#f56c6c" :size="24"><Document /></el-icon>
                </div>
                <div class="business-info">
                  <div class="business-value">{{ businessStatus.today.orderCount }}</div>
                  <div class="business-label">今日订单数</div>
                </div>
              </div>
            </el-col>
          </el-row>
          <el-row :gutter="20" style="margin-top: 20px;">
            <el-col :span="8">
              <div class="mini-stat">
                <span class="mini-label">本月营业额</span>
                <span class="mini-value sales">{{ formatCurrency(businessStatus.month.turnover) }}</span>
              </div>
            </el-col>
            <el-col :span="8">
              <div class="mini-stat">
                <span class="mini-label">本月利润</span>
                <span class="mini-value profit">{{ formatCurrency(businessStatus.month.profit) }}</span>
              </div>
            </el-col>
            <el-col :span="8">
              <div class="mini-stat">
                <span class="mini-label">应收/应付</span>
                <span class="mini-value">
                  <span style="color: #67c23a;">+{{ formatCurrency(businessStatus.current.receivable) }}</span>
                  <span style="color: #f56c6c; margin-left: 8px;">-{{ formatCurrency(businessStatus.current.payable) }}</span>
                </span>
              </div>
            </el-col>
          </el-row>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>快捷入口</span>
            </div>
          </template>
          <div class="quick-actions">
            <router-link to="/material/list" class="action-item">
              <el-icon :size="36" color="#409eff"><Goods /></el-icon>
              <span>物料档案</span>
            </router-link>
            <router-link to="/system/user" class="action-item">
              <el-icon :size="36" color="#67c23a"><User /></el-icon>
              <span>用户管理</span>
            </router-link>
            <router-link to="/store/list" class="action-item">
              <el-icon :size="36" color="#e6a23c"><OfficeBuilding /></el-icon>
              <span>门店管理</span>
            </router-link>
            <router-link to="/warehouse/list" class="action-item">
              <el-icon :size="36" color="#f56c6c"><Warehouse /></el-icon>
              <span>仓库管理</span>
            </router-link>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>进销存汇总</span>
              <el-select v-model="inventoryPeriod" @change="loadInventorySummary" style="width: 100px" size="small">
                <el-option label="本月" value="month" />
                <el-option label="本年" value="year" />
              </el-select>
            </div>
          </template>
          <el-row :gutter="20">
            <el-col :span="6">
              <div class="inventory-stat opening">
                <div class="inventory-title">期初库存</div>
                <div class="inventory-value">{{ formatNumber(inventorySummary.opening.quantity) }}</div>
                <div class="inventory-unit">数量</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="inventory-stat inwards">
                <div class="inventory-title">本期入库</div>
                <div class="inventory-value">+{{ formatNumber(inventorySummary.inwards.quantity) }}</div>
                <div class="inventory-unit">数量</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="inventory-stat outwards">
                <div class="inventory-title">本期出库</div>
                <div class="inventory-value">-{{ formatNumber(inventorySummary.outwards.quantity) }}</div>
                <div class="inventory-unit">数量</div>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="inventory-stat closing">
                <div class="inventory-title">期末结存</div>
                <div class="inventory-value">{{ formatNumber(inventorySummary.closing.quantity) }}</div>
                <div class="inventory-unit">数量</div>
              </div>
            </el-col>
          </el-row>
          <el-row :gutter="20" style="margin-top: 15px;">
            <el-col :span="6">
              <div class="inventory-amount">
                <span class="amount-label">期初金额：</span>
                <span class="amount-value">{{ formatCurrency(inventorySummary.opening.amount) }}</span>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="inventory-amount">
                <span class="amount-label">入库金额：</span>
                <span class="amount-value inwards">+{{ formatCurrency(inventorySummary.inwards.amount) }}</span>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="inventory-amount">
                <span class="amount-label">出库金额：</span>
                <span class="amount-value outwards">-{{ formatCurrency(inventorySummary.outwards.amount) }}</span>
              </div>
            </el-col>
            <el-col :span="6">
              <div class="inventory-amount">
                <span class="amount-label">结存金额：</span>
                <span class="amount-value closing">{{ formatCurrency(inventorySummary.closing.amount) }}</span>
              </div>
            </el-col>
          </el-row>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>系统信息</span>
            </div>
          </template>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="系统名称">进销存管理系统</el-descriptions-item>
            <el-descriptions-item label="当前用户">{{ userInfo?.name || '-' }}</el-descriptions-item>
            <el-descriptions-item label="用户角色">{{ userInfo?.role?.name || '-' }}</el-descriptions-item>
            <el-descriptions-item label="所属门店">{{ userStore || '-' }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>商品分析</span>
              <div class="header-actions">
                <el-select v-model="productPeriod" @change="loadProductAnalysis" style="width: 100px" size="small">
                  <el-option label="本月" value="month" />
                  <el-option label="本年" value="year" />
                </el-select>
              </div>
            </div>
          </template>
          <el-tabs v-model="productTab">
            <el-tab-pane label="畅销商品" name="bestSellers">
              <el-table :data="productAnalysis.bestSellers" v-loading="productLoading" stripe max-height="300">
                <el-table-column label="排名" width="80">
                  <template #default="{ $index }">
                    <el-tag :type="$index < 3 ? 'warning' : 'info'" size="small">
                      {{ $index + 1 }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="materialName" label="商品名称" min-width="150" />
                <el-table-column prop="materialCode" label="商品编码" width="120" />
                <el-table-column prop="saleQuantity" label="销售数量" width="100" align="right">
                  <template #default="{ row }">
                    <span class="highlight">{{ formatNumber(row.saleQuantity) }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="saleAmount" label="销售金额" width="120" align="right">
                  <template #default="{ row }">
                    <span class="amount-sales">{{ formatCurrency(row.saleAmount) }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="grossProfit" label="毛利" width="120" align="right">
                  <template #default="{ row }">
                    <span class="amount-profit">{{ formatCurrency(row.grossProfit) }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="inventoryQty" label="库存数量" width="100" align="right" />
                <el-table-column label="周转率" width="100" align="right">
                  <template #default="{ row }">
                    {{ row.turnoverRate }}%
                  </template>
                </el-table-column>
              </el-table>
            </el-tab-pane>
            <el-tab-pane label="滞销商品" name="slowSellers">
              <el-table :data="productAnalysis.slowSellers" v-loading="productLoading" stripe max-height="300">
                <el-table-column label="排名" width="80">
                  <template #default="{ $index }">
                    <el-tag type="danger" size="small">
                      {{ $index + 1 }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="materialName" label="商品名称" min-width="150" />
                <el-table-column prop="materialCode" label="商品编码" width="120" />
                <el-table-column prop="inventoryQty" label="库存数量" width="100" align="right">
                  <template #default="{ row }">
                    <span class="highlight-warning">{{ formatNumber(row.inventoryQty) }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="saleQuantity" label="本期销量" width="100" align="right">
                  <template #default="{ row }">
                    <span class="text-warning">{{ formatNumber(row.saleQuantity) }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="状态" width="100" align="center">
                  <template #default>
                    <el-tag type="warning" size="small">滞销</el-tag>
                  </template>
                </el-table-column>
              </el-table>
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useUserStore } from '@/store/user'
import { materialApi } from '@/api/material'
import { userApi } from '@/api/user'
import { storeApi } from '@/api/store'
import { warehouseApi } from '@/api/warehouse'
import { dashboardApi } from '@/api/dashboard'

const userStore = useUserStore()

const stats = ref({
  materials: 0,
  users: 0,
  stores: 0,
  warehouses: 0
})

const userInfo = computed(() => userStore.userInfo)
const userStoreName = computed(() => {
  return '-'
})

const inventoryPeriod = ref<'day' | 'month' | 'year'>('month')
const productPeriod = ref<'day' | 'month' | 'year'>('month')
const productTab = ref('bestSellers')
const productLoading = ref(false)

const inventorySummary = ref({
  opening: { quantity: 0, amount: 0 },
  inwards: { quantity: 0, amount: 0 },
  outwards: { quantity: 0, amount: 0 },
  closing: { quantity: 0, amount: 0 }
})

const businessStatus = ref({
  today: {
    turnover: 0,
    cost: 0,
    profit: 0,
    orderCount: 0
  },
  current: {
    cashBalance: 0,
    receivable: 0,
    payable: 0
  },
  month: {
    turnover: 0,
    profit: 0
  }
})

const productAnalysis = ref({
  bestSellers: [] as any[],
  slowSellers: [] as any[]
})

const formatNumber = (num: number | undefined) => {
  if (num === undefined || num === null) return '0'
  return num.toLocaleString('zh-CN')
}

const formatCurrency = (num: number | undefined) => {
  if (num === undefined || num === null) return '¥0.00'
  return '¥' + num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const loadStats = async () => {
  try {
    const [materialRes, userRes, storeRes, warehouseRes] = await Promise.all([
      materialApi.getList({ page: 1, pageSize: 1 }),
      userApi.getList({ page: 1, pageSize: 1 }),
      storeApi.getList({ page: 1, pageSize: 1 }),
      warehouseApi.getList({ page: 1, pageSize: 1 })
    ])

    stats.value.materials = materialRes.data?.total || 0
    stats.value.users = userRes.data?.total || 0
    stats.value.stores = storeRes.data?.total || 0
    stats.value.warehouses = warehouseRes.data?.total || 0
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

const loadInventorySummary = async () => {
  try {
    const res = await dashboardApi.getInventorySummary({ period: inventoryPeriod.value })
    if (res.success) {
      inventorySummary.value = res.data
    }
  } catch (error) {
    console.error('加载进销存汇总失败:', error)
  }
}

const loadBusinessStatus = async () => {
  try {
    const res = await dashboardApi.getBusinessStatus()
    if (res.success) {
      businessStatus.value = res.data
    }
  } catch (error) {
    console.error('加载经营状况失败:', error)
  }
}

const loadProductAnalysis = async () => {
  productLoading.value = true
  try {
    const res = await dashboardApi.getProductAnalysis({ 
      period: productPeriod.value,
      limit: 20
    })
    if (res.success) {
      productAnalysis.value = res.data
    }
  } catch (error) {
    console.error('加载商品分析失败:', error)
  } finally {
    productLoading.value = false
  }
}

onMounted(() => {
  loadStats()
  loadInventorySummary()
  loadBusinessStatus()
  loadProductAnalysis()
})
</script>

<style scoped>
.stat-card {
  cursor: pointer;
  transition: transform 0.3s;
}

.stat-card:hover {
  transform: translateY(-5px);
}

.stat-content {
  display: flex;
  align-items: center;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 28px;
}

.stat-info {
  margin-left: 16px;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 4px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.business-stat {
  display: flex;
  align-items: center;
  padding: 15px;
  background: #fafafa;
  border-radius: 8px;
}

.business-icon {
  width: 50px;
  height: 50px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.business-info {
  margin-left: 12px;
}

.business-value {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

.business-value.profit {
  color: #67c23a;
}

.business-label {
  font-size: 13px;
  color: #909399;
  margin-top: 4px;
}

.mini-stat {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 15px;
  background: #f5f7fa;
  border-radius: 6px;
}

.mini-label {
  font-size: 13px;
  color: #909399;
}

.mini-value {
  font-size: 14px;
  font-weight: bold;
}

.mini-value.sales {
  color: #409eff;
}

.mini-value.profit {
  color: #67c23a;
}

.inventory-stat {
  text-align: center;
  padding: 15px;
  border-radius: 8px;
}

.inventory-stat.opening {
  background: rgba(144, 147, 153, 0.1);
}

.inventory-stat.inwards {
  background: rgba(103, 194, 58, 0.1);
}

.inventory-stat.outwards {
  background: rgba(245, 108, 108, 0.1);
}

.inventory-stat.closing {
  background: rgba(64, 158, 255, 0.1);
}

.inventory-title {
  font-size: 13px;
  color: #909399;
  margin-bottom: 8px;
}

.inventory-value {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}

.inventory-stat.inwards .inventory-value {
  color: #67c23a;
}

.inventory-stat.outwards .inventory-value {
  color: #f56c6c;
}

.inventory-stat.closing .inventory-value {
  color: #409eff;
}

.inventory-unit {
  font-size: 12px;
  color: #c0c4cc;
  margin-top: 4px;
}

.inventory-amount {
  text-align: center;
  padding: 8px;
}

.amount-label {
  font-size: 12px;
  color: #909399;
}

.amount-value {
  font-size: 13px;
  font-weight: bold;
  color: #303133;
}

.amount-value.inwards {
  color: #67c23a;
}

.amount-value.outwards {
  color: #f56c6c;
}

.amount-value.closing {
  color: #409eff;
}

.quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
}

.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  text-decoration: none;
  color: #303133;
}

.action-item:hover {
  background: #f5f7fa;
}

.action-item span {
  margin-top: 8px;
  font-size: 14px;
}

.amount-sales {
  color: #409eff;
  font-weight: bold;
}

.amount-profit {
  color: #67c23a;
  font-weight: bold;
}

.highlight {
  font-weight: bold;
  color: #409eff;
}

.highlight-warning {
  font-weight: bold;
  color: #e6a23c;
}

.text-warning {
  color: #909399;
}
</style>
