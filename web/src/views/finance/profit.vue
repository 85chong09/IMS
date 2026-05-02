<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>利润分析</span>
          <div class="header-actions">
            <el-select v-model="queryForm.period" @change="loadData" style="width: 120px">
              <el-option label="今日" value="day" />
              <el-option label="本周" value="week" />
              <el-option label="本月" value="month" />
              <el-option label="本季度" value="quarter" />
              <el-option label="本年" value="year" />
            </el-select>
            <el-select
              v-model="queryForm.customerId"
              placeholder="全部客户"
              clearable
              filterable
              @change="loadData"
              style="width: 150px"
            >
              <el-option
                v-for="customer in customerList"
                :key="customer.id"
                :label="customer.name"
                :value="customer.id"
              />
            </el-select>
          </div>
        </div>
      </template>

      <el-row :gutter="20" class="summary-row">
        <el-col :span="4">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-title">销售总额</div>
            <div class="stat-value sales">
              ¥{{ formatNumber(summary.totalSales) }}
            </div>
          </el-card>
        </el-col>
        <el-col :span="4">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-title">销售成本</div>
            <div class="stat-value cost">
              ¥{{ formatNumber(summary.totalCost) }}
            </div>
          </el-card>
        </el-col>
        <el-col :span="4">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-title">毛利润</div>
            <div class="stat-value gross-profit">
              ¥{{ formatNumber(summary.grossProfit) }}
            </div>
            <div class="stat-subtitle">
              毛利率: {{ summary.grossProfitMargin }}%
            </div>
          </el-card>
        </el-col>
        <el-col :span="4">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-title">运营开销</div>
            <div class="stat-value expense">
              ¥{{ formatNumber(summary.totalExpenses) }}
            </div>
          </el-card>
        </el-col>
        <el-col :span="4">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-title">净利润</div>
            <div class="stat-value net-profit">
              ¥{{ formatNumber(summary.netProfit) }}
            </div>
            <div class="stat-subtitle">
              净利率: {{ summary.netProfitMargin }}%
            </div>
          </el-card>
        </el-col>
        <el-col :span="4">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-title">销售订单数</div>
            <div class="stat-value count">
              {{ summary.salesCount }} 单
            </div>
          </el-card>
        </el-col>
      </el-row>

      <el-tabs v-model="activeTab">
        <el-tab-pane label="按商品分析" name="material">
          <el-table :data="byMaterial" v-loading="loading" stripe>
            <el-table-column prop="materialName" label="商品名称" min-width="150" />
            <el-table-column prop="materialCode" label="商品编码" width="120" />
            <el-table-column prop="quantity" label="销售数量" width="100" />
            <el-table-column prop="salesAmount" label="销售金额" width="120">
              <template #default="{ row }">
                <span class="amount-sales">¥{{ formatNumber(row.salesAmount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="costAmount" label="成本金额" width="120">
              <template #default="{ row }">
                <span class="amount-cost">¥{{ formatNumber(row.costAmount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="grossProfit" label="毛利" width="120">
              <template #default="{ row }">
                <span class="amount-profit">¥{{ formatNumber(row.grossProfit) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="毛利率" width="100">
              <template #default="{ row }">
                <span v-if="row.salesAmount > 0">
                  {{ ((row.grossProfit / row.salesAmount) * 100).toFixed(2) }}%
                </span>
                <span v-else>-</span>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="按客户分析" name="customer">
          <el-table :data="byCustomer" v-loading="loading" stripe>
            <el-table-column prop="customerName" label="客户名称" min-width="150" />
            <el-table-column prop="orderCount" label="订单数" width="100" />
            <el-table-column prop="salesAmount" label="销售金额" width="120">
              <template #default="{ row }">
                <span class="amount-sales">¥{{ formatNumber(row.salesAmount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="costAmount" label="成本金额" width="120">
              <template #default="{ row }">
                <span class="amount-cost">¥{{ formatNumber(row.costAmount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="grossProfit" label="毛利" width="120">
              <template #default="{ row }">
                <span class="amount-profit">¥{{ formatNumber(row.grossProfit) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="毛利率" width="100">
              <template #default="{ row }">
                <span v-if="row.salesAmount > 0">
                  {{ ((row.grossProfit / row.salesAmount) * 100).toFixed(2) }}%
                </span>
                <span v-else>-</span>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="利润趋势" name="trend">
          <el-form :inline="true" class="trend-filter">
            <el-form-item label="时间周期">
              <el-select v-model="trendPeriod" @change="loadTrend" style="width: 120px">
                <el-option label="近7天" value="day" />
                <el-option label="近6个月" value="month" />
                <el-option label="近3年" value="year" />
              </el-select>
            </el-form-item>
          </el-form>
          <el-table :data="trendData" v-loading="trendLoading" stripe>
            <el-table-column prop="label" label="时间" width="120" />
            <el-table-column prop="totalSales" label="销售金额" width="120">
              <template #default="{ row }">
                <span class="amount-sales">¥{{ formatNumber(row.totalSales) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="totalCost" label="成本金额" width="120">
              <template #default="{ row }">
                <span class="amount-cost">¥{{ formatNumber(row.totalCost) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="grossProfit" label="毛利" width="120">
              <template #default="{ row }">
                <span class="amount-profit">¥{{ formatNumber(row.grossProfit) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="totalExpenses" label="运营开销" width="120">
              <template #default="{ row }">
                <span class="amount-expense">¥{{ formatNumber(row.totalExpenses) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="netProfit" label="净利润" width="120">
              <template #default="{ row }">
                <span :class="row.netProfit >= 0 ? 'amount-profit' : 'amount-loss'">
                  ¥{{ formatNumber(row.netProfit) }}
                </span>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="畅销商品排行" name="top-products">
          <el-form :inline="true" class="top-filter">
            <el-form-item label="显示数量">
              <el-select v-model="topLimit" @change="loadTopProducts" style="width: 100px">
                <el-option label="Top 10" :value="10" />
                <el-option label="Top 20" :value="20" />
                <el-option label="Top 50" :value="50" />
              </el-select>
            </el-form-item>
          </el-form>
          <el-table :data="topProducts" v-loading="topProductsLoading" stripe>
            <el-table-column label="排名" width="80">
              <template #default="{ $index }">
                <el-tag :type="$index < 3 ? 'warning' : 'info'">
                  {{ $index + 1 }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="materialName" label="商品名称" min-width="150" />
            <el-table-column prop="materialCode" label="商品编码" width="120" />
            <el-table-column prop="quantity" label="销售数量" width="100">
              <template #default="{ row }">
                <span class="highlight">{{ row.quantity }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="salesAmount" label="销售金额" width="120">
              <template #default="{ row }">
                <span class="amount-sales">¥{{ formatNumber(row.salesAmount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="grossProfit" label="毛利" width="120">
              <template #default="{ row }">
                <span class="amount-profit">¥{{ formatNumber(row.grossProfit) }}</span>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="优质客户排行" name="top-customers">
          <el-form :inline="true" class="top-filter">
            <el-form-item label="显示数量">
              <el-select v-model="topLimit" @change="loadTopCustomers" style="width: 100px">
                <el-option label="Top 10" :value="10" />
                <el-option label="Top 20" :value="20" />
                <el-option label="Top 50" :value="50" />
              </el-select>
            </el-form-item>
          </el-form>
          <el-table :data="topCustomers" v-loading="topCustomersLoading" stripe>
            <el-table-column label="排名" width="80">
              <template #default="{ $index }">
                <el-tag :type="$index < 3 ? 'warning' : 'info'">
                  {{ $index + 1 }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="customerName" label="客户名称" min-width="180" />
            <el-table-column prop="orderCount" label="订单数" width="100" />
            <el-table-column prop="salesAmount" label="销售金额" width="120">
              <template #default="{ row }">
                <span class="amount-sales">¥{{ formatNumber(row.salesAmount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="grossProfit" label="毛利" width="120">
              <template #default="{ row }">
                <span class="amount-profit">¥{{ formatNumber(row.grossProfit) }}</span>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { profitApi } from '@/api/profit'
import { customerApi } from '@/api/customer'

const loading = ref(false)
const trendLoading = ref(false)
const topProductsLoading = ref(false)
const topCustomersLoading = ref(false)

const activeTab = ref('material')
const trendPeriod = ref<'day' | 'month' | 'year'>('month')
const topLimit = ref(10)

const customerList = ref<any[]>([])

const queryForm = reactive({
  period: 'month' as 'day' | 'week' | 'month' | 'quarter' | 'year',
  customerId: undefined as string | undefined
})

const summary = reactive({
  totalSales: 0,
  totalCost: 0,
  grossProfit: 0,
  grossProfitMargin: '0',
  totalExpenses: 0,
  netProfit: 0,
  netProfitMargin: '0',
  salesCount: 0
})

const byMaterial = ref<any[]>([])
const byCustomer = ref<any[]>([])
const trendData = ref<any[]>([])
const topProducts = ref<any[]>([])
const topCustomers = ref<any[]>([])

const formatNumber = (num: number | undefined) => {
  if (num === undefined || num === null) return '0.00'
  return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const loadData = async () => {
  loading.value = true
  try {
    const params: any = {
      period: queryForm.period
    }
    
    if (queryForm.customerId) {
      params.customerId = queryForm.customerId
    }

    const res = await profitApi.getSummary(params)
    if (res.success) {
      Object.assign(summary, res.data.summary)
      byMaterial.value = res.data.byMaterial || []
      byCustomer.value = res.data.byCustomer || []
    }
  } finally {
    loading.value = false
  }
}

const loadTrend = async () => {
  trendLoading.value = true
  try {
    const res = await profitApi.getTrend({ period: trendPeriod.value })
    if (res.success) {
      trendData.value = res.data.trendData || []
    }
  } finally {
    trendLoading.value = false
  }
}

const loadTopProducts = async () => {
  topProductsLoading.value = true
  try {
    const res = await profitApi.getTopProducts({
      period: queryForm.period,
      limit: topLimit.value
    })
    if (res.success) {
      topProducts.value = res.data.topProducts || []
    }
  } finally {
    topProductsLoading.value = false
  }
}

const loadTopCustomers = async () => {
  topCustomersLoading.value = true
  try {
    const res = await profitApi.getTopCustomers({
      period: queryForm.period,
      limit: topLimit.value
    })
    if (res.success) {
      topCustomers.value = res.data.topCustomers || []
    }
  } finally {
    topCustomersLoading.value = false
  }
}

const loadCustomers = async () => {
  try {
    const res = await customerApi.getAll()
    if (res.success) {
      customerList.value = res.data
    }
  } catch (error) {
    console.error('加载客户列表失败:', error)
  }
}

onMounted(() => {
  loadData()
  loadTrend()
  loadTopProducts()
  loadTopCustomers()
  loadCustomers()
})
</script>

<style scoped>
.page-container {
  height: 100%;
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

.summary-row {
  margin-bottom: 20px;
}

.stat-card {
  text-align: center;
}

.stat-title {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 22px;
  font-weight: bold;
}

.stat-value.sales {
  color: #409EFF;
}

.stat-value.cost {
  color: #909399;
}

.stat-value.gross-profit {
  color: #67C23A;
}

.stat-value.expense {
  color: #E6A23C;
}

.stat-value.net-profit {
  color: #F56C6C;
}

.stat-value.count {
  color: #409EFF;
}

.stat-subtitle {
  font-size: 12px;
  color: #909399;
  margin-top: 5px;
}

.amount-sales {
  color: #409EFF;
  font-weight: bold;
}

.amount-cost {
  color: #909399;
}

.amount-profit {
  color: #67C23A;
  font-weight: bold;
}

.amount-expense {
  color: #E6A23C;
}

.amount-loss {
  color: #F56C6C;
  font-weight: bold;
}

.trend-filter,
.top-filter {
  margin-bottom: 15px;
}

.highlight {
  font-weight: bold;
  color: #409EFF;
}
</style>
