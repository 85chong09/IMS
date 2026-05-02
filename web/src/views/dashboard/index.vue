<template>
  <div class="dashboard-container">
    <el-row :gutter="16">
      <el-col :span="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #409eff, #66b1ff);">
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
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #67c23a, #85ce61);">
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
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #e6a23c, #ebb563);">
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
        <el-card class="stat-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #f56c6c, #f78989);">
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

    <el-row :gutter="16" class="dashboard-row">
      <el-col :span="12">
        <el-card class="section-card">
          <template #header>
            <div class="card-header">
              <span class="section-title">
                <el-icon color="#409eff"><DataLine /></el-icon>
                经营状况看板
              </span>
              <el-tag type="primary" effect="plain" size="small">今日实时</el-tag>
            </div>
          </template>
          <el-row :gutter="12">
            <el-col :span="12">
              <div class="business-item highlight-item">
                <div class="business-icon-wrap" style="background: rgba(64, 158, 255, 0.1);">
                  <el-icon color="#409eff" :size="22"><Money /></el-icon>
                </div>
                <div class="business-detail">
                  <div class="business-num">{{ formatCurrency(businessStatus.today.turnover) }}</div>
                  <div class="business-desc">今日营业额</div>
                </div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="business-item highlight-item">
                <div class="business-icon-wrap" style="background: rgba(103, 194, 58, 0.1);">
                  <el-icon color="#67c23a" :size="22"><TrendCharts /></el-icon>
                </div>
                <div class="business-detail">
                  <div class="business-num profit">{{ formatCurrency(businessStatus.today.profit) }}</div>
                  <div class="business-desc">今日利润</div>
                </div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="business-item">
                <div class="business-icon-wrap" style="background: rgba(230, 162, 60, 0.1);">
                  <el-icon color="#e6a23c" :size="20"><Wallet /></el-icon>
                </div>
                <div class="business-detail">
                  <div class="business-num small">{{ formatCurrency(businessStatus.current.cashBalance) }}</div>
                  <div class="business-desc">资金结余</div>
                </div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="business-item">
                <div class="business-icon-wrap" style="background: rgba(245, 108, 108, 0.1);">
                  <el-icon color="#f56c6c" :size="20"><Document /></el-icon>
                </div>
                <div class="business-detail">
                  <div class="business-num small">{{ businessStatus.today.orderCount }} 单</div>
                  <div class="business-desc">今日订单</div>
                </div>
              </div>
            </el-col>
          </el-row>
          <div class="business-footer">
            <div class="footer-item">
              <span class="footer-label">本月营业额</span>
              <span class="footer-value sales">{{ formatCurrency(businessStatus.month.turnover) }}</span>
            </div>
            <div class="footer-divider"></div>
            <div class="footer-item">
              <span class="footer-label">本月利润</span>
              <span class="footer-value profit">{{ formatCurrency(businessStatus.month.profit) }}</span>
            </div>
            <div class="footer-divider"></div>
            <div class="footer-item">
              <span class="footer-label">应收/应付</span>
              <span class="footer-value">
                <span class="receivable">+{{ formatCurrency(businessStatus.current.receivable) }}</span>
                <span class="payable">-{{ formatCurrency(businessStatus.current.payable) }}</span>
              </span>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card class="section-card">
          <template #header>
            <div class="card-header">
              <span class="section-title">
                <el-icon color="#67c23a"><Box /></el-icon>
                进销存汇总
              </span>
              <el-select v-model="inventoryPeriod" @change="loadInventorySummary" size="small" style="width: 90px">
                <el-option label="本月" value="month" />
                <el-option label="本年" value="year" />
              </el-select>
            </div>
          </template>
          <div class="inventory-flow">
            <div class="flow-item">
              <div class="flow-value">{{ formatNumber(inventorySummary.opening.quantity) }}</div>
              <div class="flow-label">期初库存</div>
              <div class="flow-amount">{{ formatCurrency(inventorySummary.opening.amount) }}</div>
            </div>
            <div class="flow-arrow">
              <el-icon color="#67c23a" :size="20"><Right /></el-icon>
            </div>
            <div class="flow-item in">
              <div class="flow-value">+{{ formatNumber(inventorySummary.inwards.quantity) }}</div>
              <div class="flow-label">本期入库</div>
              <div class="flow-amount">{{ formatCurrency(inventorySummary.inwards.amount) }}</div>
            </div>
            <div class="flow-arrow">
              <el-icon color="#f56c6c" :size="20"><Right /></el-icon>
            </div>
            <div class="flow-item out">
              <div class="flow-value">-{{ formatNumber(inventorySummary.outwards.quantity) }}</div>
              <div class="flow-label">本期出库</div>
              <div class="flow-amount">{{ formatCurrency(inventorySummary.outwards.amount) }}</div>
            </div>
            <div class="flow-arrow">
              <el-icon color="#409eff" :size="20"><Right /></el-icon>
            </div>
            <div class="flow-item closing">
              <div class="flow-value">{{ formatNumber(inventorySummary.closing.quantity) }}</div>
              <div class="flow-label">期末结存</div>
              <div class="flow-amount">{{ formatCurrency(inventorySummary.closing.amount) }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="dashboard-row">
      <el-col :span="16">
        <el-card class="section-card table-card">
          <template #header>
            <div class="card-header">
              <span class="section-title">
                <el-icon color="#e6a23c"><Rank /></el-icon>
                商品分析
              </span>
              <div class="header-actions">
                <el-select v-model="productPeriod" @change="loadProductAnalysis" size="small" style="width: 90px">
                  <el-option label="本月" value="month" />
                  <el-option label="本年" value="year" />
                </el-select>
              </div>
            </div>
          </template>
          <el-tabs v-model="productTab" type="border-card" class="product-tabs">
            <el-tab-pane label="畅销商品" name="bestSellers">
              <el-table :data="productAnalysis.bestSellers" v-loading="productLoading" stripe size="small" max-height="280">
                <el-table-column label="排名" width="70" align="center">
                  <template #default="{ $index }">
                    <span class="rank-badge" :class="'rank-' + ($index + 1)">
                      {{ $index + 1 }}
                    </span>
                  </template>
                </el-table-column>
                <el-table-column prop="materialName" label="商品名称" min-width="120" show-overflow-tooltip />
                <el-table-column prop="materialCode" label="编码" width="90" show-overflow-tooltip />
                <el-table-column prop="saleQuantity" label="销量" width="70" align="right">
                  <template #default="{ row }">
                    <span class="text-highlight">{{ formatNumber(row.saleQuantity) }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="saleAmount" label="销售金额" width="100" align="right">
                  <template #default="{ row }">
                    <span class="amount-sales">{{ formatCurrency(row.saleAmount) }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="grossProfit" label="毛利" width="90" align="right">
                  <template #default="{ row }">
                    <span class="amount-profit">{{ formatCurrency(row.grossProfit) }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="inventoryQty" label="库存" width="60" align="right" />
              </el-table>
            </el-tab-pane>
            <el-tab-pane label="滞销商品" name="slowSellers">
              <el-table :data="productAnalysis.slowSellers" v-loading="productLoading" stripe size="small" max-height="280">
                <el-table-column label="预警" width="60" align="center">
                  <template #default>
                    <el-tag type="warning" size="small">滞销</el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="materialName" label="商品名称" min-width="150" show-overflow-tooltip />
                <el-table-column prop="materialCode" label="编码" width="100" show-overflow-tooltip />
                <el-table-column prop="inventoryQty" label="库存数量" width="100" align="right">
                  <template #default="{ row }">
                    <span class="text-warning">{{ formatNumber(row.inventoryQty) }}</span>
                  </template>
                </el-table-column>
                <el-table-column prop="saleQuantity" label="本期销量" width="100" align="right">
                  <template #default="{ row }">
                    <span class="text-muted">{{ formatNumber(row.saleQuantity) }}</span>
                  </template>
                </el-table-column>
              </el-table>
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </el-col>

      <el-col :span="8">
        <el-card class="section-card side-card">
          <template #header>
            <span class="section-title">
              <el-icon color="#409eff"><Menu /></el-icon>
              快捷入口
            </span>
          </template>
          <div class="quick-grid">
            <router-link to="/material/list" class="quick-item">
              <div class="quick-icon" style="background: rgba(64, 158, 255, 0.1);">
                <el-icon color="#409eff" :size="24"><Goods /></el-icon>
              </div>
              <span class="quick-text">物料档案</span>
            </router-link>
            <router-link to="/sales/outbound" class="quick-item">
              <div class="quick-icon" style="background: rgba(103, 194, 58, 0.1);">
                <el-icon color="#67c23a" :size="24"><Sold /></el-icon>
              </div>
              <span class="quick-text">销售出库</span>
            </router-link>
            <router-link to="/purchase/receipt" class="quick-item">
              <div class="quick-icon" style="background: rgba(230, 162, 60, 0.1);">
                <el-icon color="#e6a23c" :size="24"><ShoppingCart /></el-icon>
              </div>
              <span class="quick-text">商品入库</span>
            </router-link>
            <router-link to="/system/user" class="quick-item">
              <div class="quick-icon" style="background: rgba(245, 108, 108, 0.1);">
                <el-icon color="#f56c6c" :size="24"><User /></el-icon>
              </div>
              <span class="quick-text">用户管理</span>
            </router-link>
          </div>
        </el-card>

        <el-card class="section-card side-card info-card">
          <template #header>
            <span class="section-title">
              <el-icon color="#909399"><InfoFilled /></el-icon>
              系统信息
            </span>
          </template>
          <div class="info-list">
            <div class="info-item">
              <span class="info-label">系统名称</span>
              <span class="info-value">进销存管理系统</span>
            </div>
            <div class="info-item">
              <span class="info-label">当前用户</span>
              <span class="info-value">{{ userInfo?.name || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">用户角色</span>
              <span class="info-value">{{ userInfo?.role?.name || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">所属门店</span>
              <span class="info-value">{{ userStore || '-' }}</span>
            </div>
          </div>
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
.dashboard-container {
  padding-bottom: 20px;
}

.dashboard-row {
  margin-top: 16px;
}

.stat-card {
  cursor: pointer;
  transition: all 0.3s;
  border: none;
  border-radius: 12px;
  overflow: hidden;
}

.stat-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.stat-content {
  display: flex;
  align-items: center;
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 26px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.stat-info {
  margin-left: 14px;
}

.stat-value {
  font-size: 26px;
  font-weight: 700;
  color: #303133;
  line-height: 1.2;
}

.stat-label {
  font-size: 13px;
  color: #909399;
  margin-top: 6px;
}

.section-card {
  border-radius: 12px;
  border: none;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
}

.section-card :deep(.el-card__header) {
  border-bottom: 1px solid #f0f2f5;
  padding: 14px 18px;
}

.section-card :deep(.el-card__body) {
  padding: 18px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.business-item {
  display: flex;
  align-items: center;
  padding: 14px 12px;
  border-radius: 10px;
  transition: all 0.3s;
}

.business-item:hover {
  background: #fafafa;
}

.business-item.highlight-item {
  background: linear-gradient(135deg, #f8fafc, #ffffff);
}

.business-icon-wrap {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.business-detail {
  margin-left: 12px;
  overflow: hidden;
}

.business-num {
  font-size: 18px;
  font-weight: 700;
  color: #303133;
  line-height: 1.2;
}

.business-num.small {
  font-size: 15px;
}

.business-num.profit {
  color: #67c23a;
}

.business-desc {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.business-footer {
  display: flex;
  align-items: center;
  justify-content: space-around;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f0f2f5;
}

.footer-item {
  text-align: center;
}

.footer-label {
  font-size: 12px;
  color: #909399;
  display: block;
}

.footer-value {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
  margin-top: 4px;
  display: block;
}

.footer-value.sales {
  color: #409eff;
}

.footer-value.profit {
  color: #67c23a;
}

.footer-value .receivable {
  color: #67c23a;
  margin-right: 4px;
}

.footer-value .payable {
  color: #f56c6c;
}

.footer-divider {
  width: 1px;
  height: 30px;
  background: #e4e7ed;
}

.inventory-flow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.flow-item {
  flex: 1;
  text-align: center;
  padding: 16px 8px;
  border-radius: 10px;
  background: #fafafa;
  transition: all 0.3s;
}

.flow-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.flow-item.in {
  background: rgba(103, 194, 58, 0.08);
  border: 1px solid rgba(103, 194, 58, 0.2);
}

.flow-item.out {
  background: rgba(245, 108, 108, 0.08);
  border: 1px solid rgba(245, 108, 108, 0.2);
}

.flow-item.closing {
  background: rgba(64, 158, 255, 0.08);
  border: 1px solid rgba(64, 158, 255, 0.2);
}

.flow-value {
  font-size: 22px;
  font-weight: 700;
  color: #303133;
}

.flow-item.in .flow-value {
  color: #67c23a;
}

.flow-item.out .flow-value {
  color: #f56c6c;
}

.flow-item.closing .flow-value {
  color: #409eff;
}

.flow-label {
  font-size: 12px;
  color: #909399;
  margin-top: 6px;
}

.flow-amount {
  font-size: 11px;
  color: #c0c4cc;
  margin-top: 3px;
}

.flow-arrow {
  flex-shrink: 0;
  padding: 0 4px;
}

.table-card :deep(.el-card__body) {
  padding: 12px;
}

.product-tabs {
  margin: -12px;
}

.product-tabs :deep(.el-tabs__header) {
  padding: 0 16px;
  margin-bottom: 0;
}

.product-tabs :deep(.el-tab-pane) {
  padding: 12px 16px;
}

.rank-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  font-size: 12px;
  font-weight: 600;
  background: #f0f2f5;
  color: #909399;
}

.rank-badge.rank-1 {
  background: linear-gradient(135deg, #ffd700, #ffed4e);
  color: #e6a23c;
}

.rank-badge.rank-2 {
  background: linear-gradient(135deg, #c0c0c0, #e8e8e8);
  color: #909399;
}

.rank-badge.rank-3 {
  background: linear-gradient(135deg, #cd7f32, #daa520);
  color: #e6a23c;
}

.text-highlight {
  color: #409eff;
  font-weight: 600;
}

.text-warning {
  color: #e6a23c;
  font-weight: 600;
}

.text-muted {
  color: #c0c4cc;
}

.amount-sales {
  color: #409eff;
  font-weight: 600;
}

.amount-profit {
  color: #67c23a;
  font-weight: 600;
}

.side-card {
  margin-bottom: 16px;
}

.side-card:last-child {
  margin-bottom: 0;
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.quick-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px 8px;
  border-radius: 10px;
  text-decoration: none;
  color: #303133;
  transition: all 0.3s;
  background: #fafafa;
}

.quick-item:hover {
  background: #f0f7ff;
  transform: translateY(-2px);
}

.quick-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.quick-text {
  margin-top: 10px;
  font-size: 13px;
  color: #606266;
}

.info-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px dashed #f0f2f5;
}

.info-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.info-label {
  font-size: 13px;
  color: #909399;
}

.info-value {
  font-size: 13px;
  color: #303133;
  font-weight: 500;
}
</style>
