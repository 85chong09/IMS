<template>
  <div class="page-container">
    <el-row :gutter="20" style="margin-bottom: 20px">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card" @click="handleFilterByType('')">
          <div class="stat-content">
            <div class="stat-icon warning">
              <el-icon><Bell /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ summary.unresolvedCount }}</div>
              <div class="stat-label">待处理提醒</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card" @click="handleFilterByType('low_stock')">
          <div class="stat-content">
            <div class="stat-icon danger">
              <el-icon><Warning /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ summary.lowStockCount }}</div>
              <div class="stat-label">库存不足</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card" @click="handleFilterByType('over_stock')">
          <div class="stat-content">
            <div class="stat-icon info">
              <el-icon><InfoFilled /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ summary.overStockCount }}</div>
              <div class="stat-label">库存过剩</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card" style="cursor: default">
          <div class="stat-content">
            <div class="stat-icon success">
              <el-icon><TrendCharts /></el-icon>
            </div>
            <div class="stat-info">
              <el-button type="primary" link @click="handleCheckStock">检查库存</el-button>
              <div class="stat-label" style="margin-top: 5px">刷新提醒</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card>
      <template #header>
        <div class="card-header">
          <span>库存提醒列表</span>
          <div>
            <el-button type="success" @click="handleBatchResolve" v-if="selectedIds.length > 0">
              批量处理 ({{ selectedIds.length }})
            </el-button>
            <el-button type="primary" @click="loadUsageAnalysis" style="margin-left: 10px">
              <el-icon><DataAnalysis /></el-icon>
              使用分析
            </el-button>
          </div>
        </div>
      </template>

      <el-form :inline="true" :model="queryForm" class="search-form">
        <el-form-item label="处理状态">
          <el-select v-model="queryForm.isResolved" placeholder="全部" clearable style="width: 120px">
            <el-option label="待处理" :value="false" />
            <el-option label="已处理" :value="true" />
          </el-select>
        </el-form-item>
        <el-form-item label="提醒类型">
          <el-select v-model="queryForm.type" placeholder="全部类型" clearable style="width: 120px">
            <el-option label="库存不足" value="low_stock" />
            <el-option label="库存过剩" value="over_stock" />
          </el-select>
        </el-form-item>
        <el-form-item label="仓库">
          <el-select v-model="queryForm.warehouseId" placeholder="全部仓库" clearable filterable style="width: 150px">
            <el-option
              v-for="warehouse in warehouseList"
              :key="warehouse.id"
              :label="warehouse.name"
              :value="warehouse.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table
        :data="tableData"
        v-loading="loading"
        stripe
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="50" />
        <el-table-column prop="type" label="类型" width="120">
          <template #default="{ row }">
            <el-tag :type="row.type === 'low_stock' ? 'danger' : 'info'">
              {{ row.type === 'low_stock' ? '库存不足' : '库存过剩' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="material.code" label="物料编码" width="120">
          <template #default="{ row }">
            {{ row.material?.code || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="material.name" label="物料名称" width="180">
          <template #default="{ row }">
            {{ row.material?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="material.spec" label="规格型号" width="120">
          <template #default="{ row }">
            {{ row.material?.spec || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="material.category.name" label="分类" width="120">
          <template #default="{ row }">
            {{ row.material?.category?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="warehouse.name" label="仓库" width="120">
          <template #default="{ row }">
            {{ row.warehouse?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="currentQty" label="当前库存" width="100" />
        <el-table-column prop="threshold" label="阈值" width="100">
          <template #default="{ row }">
            {{ row.threshold }}
            <span v-if="row.type === 'low_stock'"> (最低)</span>
            <span v-else> (最高)</span>
          </template>
        </el-table-column>
        <el-table-column prop="isResolved" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.isResolved ? 'success' : 'warning'">
              {{ row.isResolved ? '已处理' : '待处理' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="150">
          <template #default="{ row }">
            <el-button v-if="!row.isResolved" type="primary" link size="small" @click="handleResolve(row)">
              处理
            </el-button>
            <el-button type="info" link size="small" @click="handleViewTransactions(row)">
              库存记录
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="loadData"
        @current-change="loadData"
        style="margin-top: 20px; justify-content: flex-end"
      />
    </el-card>

    <el-dialog v-model="resolveDialogVisible" title="处理提醒" width="500px">
      <el-form :model="resolveForm" label-width="100px">
        <el-form-item label="处理备注">
          <el-input
            v-model="resolveForm.remark"
            type="textarea"
            placeholder="请输入处理备注"
            :rows="4"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="resolveDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="resolveLoading" @click="handleConfirmResolve">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="transactionsDialogVisible" title="库存事务记录" width="900px">
      <el-table :data="transactionsList" v-loading="transactionsLoading" stripe>
        <el-table-column prop="type" label="类型" width="120">
          <template #default="{ row }">
            <el-tag :type="getTransactionType(row.type)">
              {{ getTransactionText(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="beforeQty" label="变动前数量" width="120" />
        <el-table-column prop="quantity" label="变动数量" width="100">
          <template #default="{ row }">
            <span :style="{ color: row.afterQty > row.beforeQty ? '#67C23A' : '#F56C6C' }">
              {{ row.afterQty > row.beforeQty ? '+' : '' }}{{ Math.abs(row.afterQty - row.beforeQty) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="afterQty" label="变动后数量" width="120" />
        <el-table-column prop="refType" label="关联类型" width="100">
          <template #default="{ row }">
            {{ getRefTypeText(row.refType) }}
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="时间" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        v-model:current-page="transactionsPagination.page"
        v-model:page-size="transactionsPagination.pageSize"
        :page-sizes="[10, 20, 50]"
        :total="transactionsPagination.total"
        layout="total, sizes, prev, pager, next"
        @size-change="loadTransactions"
        @current-change="loadTransactions"
        style="margin-top: 20px; justify-content: flex-end"
      />
    </el-dialog>

    <el-dialog v-model="analysisDialogVisible" title="库存使用分析" width="1000px">
      <el-form :inline="true" :model="analysisQueryForm" class="search-form">
        <el-form-item label="分析天数">
          <el-select v-model="analysisQueryForm.days" style="width: 120px">
            <el-option label="近7天" :value="7" />
            <el-option label="近30天" :value="30" />
            <el-option label="近90天" :value="90" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadUsageAnalysis">查询</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="analysisData" v-loading="analysisLoading" stripe>
        <el-table-column prop="materialCode" label="物料编码" width="120">
          <template #default="{ row }">
            {{ row.materialCode || row.material?.code || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="materialName" label="物料名称" width="180">
          <template #default="{ row }">
            {{ row.materialName || row.material?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="warehouseName" label="仓库" width="120">
          <template #default="{ row }">
            {{ row.warehouseName || row.warehouse?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="inQty" label="入库数量" width="100" />
        <el-table-column prop="outQty" label="出库数量" width="100" />
        <el-table-column prop="netQty" label="净变动" width="100">
          <template #default="{ row }">
            <span :style="{ color: (row.netQty || 0) > 0 ? '#67C23A' : (row.netQty || 0) < 0 ? '#F56C6C' : '#303133' }">
              {{ (row.netQty || 0) > 0 ? '+' : '' }}{{ row.netQty || 0 }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="avgDailyUsage" label="日均用量" width="120">
          <template #default="{ row }">
            {{ (row.avgDailyUsage || 0).toFixed(4) }}
          </template>
        </el-table-column>
        <el-table-column prop="transactionCount" label="交易次数" width="100" />
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { inventoryAlertApi } from '@/api/inventoryAlert'
import { inventoryApi } from '@/api/inventory'
import { warehouseApi } from '@/api/warehouse'

const loading = ref(false)
const resolveLoading = ref(false)
const transactionsLoading = ref(false)
const analysisLoading = ref(false)
const resolveDialogVisible = ref(false)
const transactionsDialogVisible = ref(false)
const analysisDialogVisible = ref(false)

const tableData = ref<any[]>([])
const warehouseList = ref<any[]>([])
const transactionsList = ref<any[]>([])
const analysisData = ref<any[]>([])
const selectedIds = ref<string[]>([])
const currentResolveId = ref<string>('')
const currentMaterialId = ref<string>('')
const currentWarehouseId = ref<string>('')

const summary = reactive({
  unresolvedCount: 0,
  lowStockCount: 0,
  overStockCount: 0
})

const queryForm = reactive({
  isResolved: undefined as boolean | undefined,
  type: '',
  warehouseId: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const transactionsPagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const resolveForm = reactive({
  remark: ''
})

const analysisQueryForm = reactive({
  days: 30
})

const formatDateTime = (date: string | Date) => {
  if (!date) return '-'
  const d = new Date(date)
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

const getTransactionType = (type: string) => {
  const types: Record<string, string> = {
    purchase_in: 'success',
    purchase_return: 'warning',
    sale_out: 'danger',
    sale_return: 'success',
    inventory_check: 'info',
    adjustment: 'info'
  }
  return types[type] || 'info'
}

const getTransactionText = (type: string) => {
  const texts: Record<string, string> = {
    purchase_in: '采购入库',
    purchase_return: '采购退货',
    sale_out: '销售出库',
    sale_return: '销售退货',
    inventory_check: '库存盘点',
    adjustment: '库存调整'
  }
  return texts[type] || type
}

const getRefTypeText = (type: string) => {
  const texts: Record<string, string> = {
    purchase_receipt: '采购入库单',
    purchase_return: '采购退货单',
    sale_order: '销售订单',
    inventory_check: '盘点单'
  }
  return texts[type] || type || '-'
}

const loadData = async () => {
  loading.value = true
  try {
    const params: any = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      isResolved: queryForm.isResolved,
      type: queryForm.type || undefined,
      warehouseId: queryForm.warehouseId || undefined
    }
    const res = await inventoryAlertApi.getList(params)
    if (res.success) {
      tableData.value = res.data.list
      pagination.total = res.data.total
    }
  } finally {
    loading.value = false
  }
}

const loadSummary = async () => {
  try {
    const res = await inventoryAlertApi.getSummary()
    if (res.success) {
      summary.unresolvedCount = res.data.unresolvedCount
      summary.lowStockCount = res.data.lowStockCount
      summary.overStockCount = res.data.overStockCount
    }
  } catch (error) {
    console.error('加载统计失败:', error)
  }
}

const loadWarehouses = async () => {
  try {
    const res = await warehouseApi.getList({ page: 1, pageSize: 1000 })
    if (res.success) {
      warehouseList.value = res.data.list
    }
  } catch (error) {
    console.error('加载仓库列表失败:', error)
  }
}

const loadTransactions = async () => {
  transactionsLoading.value = true
  try {
    const res = await inventoryApi.getTransactions({
      page: transactionsPagination.page,
      pageSize: transactionsPagination.pageSize,
      materialId: currentMaterialId.value,
      warehouseId: currentWarehouseId.value
    })
    if (res.success) {
      transactionsList.value = res.data.list
      transactionsPagination.total = res.data.total
    }
  } finally {
    transactionsLoading.value = false
  }
}

const loadUsageAnalysis = async () => {
  analysisLoading.value = true
  try {
    const res = await inventoryAlertApi.getUsageAnalysis({
      days: analysisQueryForm.days
    })
    if (res.success) {
      analysisData.value = res.data.statistics
      analysisDialogVisible.value = true
    }
  } catch (error) {
    console.error('加载使用分析失败:', error)
    ElMessage.error('加载使用分析失败')
  } finally {
    analysisLoading.value = false
  }
}

const handleFilterByType = (type: string) => {
  queryForm.type = type
  queryForm.isResolved = type === '' ? undefined : false
  handleSearch()
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleReset = () => {
  queryForm.isResolved = undefined
  queryForm.type = ''
  queryForm.warehouseId = ''
  pagination.page = 1
  loadData()
}

const handleSelectionChange = (selection: any[]) => {
  selectedIds.value = selection.map(item => item.id)
}

const handleCheckStock = async () => {
  try {
    const res = await inventoryAlertApi.checkLowStock()
    if (res.success) {
      ElMessage.success(`库存检查完成，发现 ${res.data.newAlertsCount} 个新提醒`)
      loadData()
      loadSummary()
    }
  } catch (error: any) {
    ElMessage.error(error?.response?.data?.message || '库存检查失败')
  }
}

const handleResolve = (row: any) => {
  currentResolveId.value = row.id
  resolveForm.remark = ''
  resolveDialogVisible.value = true
}

const handleConfirmResolve = async () => {
  resolveLoading.value = true
  try {
    const res = await inventoryAlertApi.resolve(currentResolveId.value, {
      remark: resolveForm.remark
    })
    if (res.success) {
      ElMessage.success('处理成功')
      resolveDialogVisible.value = false
      loadData()
      loadSummary()
    }
  } catch (error: any) {
    ElMessage.error(error?.response?.data?.message || '处理失败')
  } finally {
    resolveLoading.value = false
  }
}

const handleBatchResolve = () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请选择要处理的提醒')
    return
  }

  ElMessageBox.confirm(`确定要处理选中的 ${selectedIds.value.length} 条提醒吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await inventoryAlertApi.batchResolve({
        ids: selectedIds.value,
        remark: '批量处理'
      })
      if (res.success) {
        ElMessage.success(`已处理 ${res.data.count} 条提醒`)
        selectedIds.value = []
        loadData()
        loadSummary()
      }
    } catch (error: any) {
      ElMessage.error(error?.response?.data?.message || '批量处理失败')
    }
  }).catch(() => {})
}

const handleViewTransactions = (row: any) => {
  currentMaterialId.value = row.materialId
  currentWarehouseId.value = row.warehouseId
  transactionsPagination.page = 1
  loadTransactions()
  transactionsDialogVisible.value = true
}

onMounted(() => {
  loadData()
  loadSummary()
  loadWarehouses()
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

.search-form {
  margin-bottom: 20px;
}

.stat-card {
  cursor: pointer;
}

.stat-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.stat-content {
  display: flex;
  align-items: center;
  padding: 10px 0;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 15px;
  font-size: 28px;
  color: white;
}

.stat-icon.warning {
  background: linear-gradient(135deg, #E6A23C 0%, #F59E0B 100%);
}

.stat-icon.danger {
  background: linear-gradient(135deg, #F56C6C 0%, #EF4444 100%);
}

.stat-icon.info {
  background: linear-gradient(135deg, #409EFF 0%, #3B82F6 100%);
}

.stat-icon.success {
  background: linear-gradient(135deg, #67C23A 0%, #10B981 100%);
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
  line-height: 1.2;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 5px;
}
</style>
