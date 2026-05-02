<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>应收应付管理</span>
          <div class="header-actions">
            <el-button type="primary" @click="handleAdd('RECEIVABLE')">
              <el-icon><Plus /></el-icon>
              新增应收
            </el-button>
            <el-button type="success" @click="handleAdd('PAYABLE')">
              <el-icon><Plus /></el-icon>
              新增应付
            </el-button>
          </div>
        </div>
      </template>

      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="统计概览" name="statistics">
          <el-row :gutter="20" class="statistics-row">
            <el-col :span="6">
              <el-card shadow="hover" class="stat-card">
                <div class="stat-title">应收总额</div>
                <div class="stat-value receivable">
                  ¥{{ formatNumber(statistics.receivable.total) }}
                </div>
              </el-card>
            </el-col>
            <el-col :span="6">
              <el-card shadow="hover" class="stat-card">
                <div class="stat-title">应收已收</div>
                <div class="stat-value success">
                  ¥{{ formatNumber(statistics.receivable.paid) }}
                </div>
              </el-card>
            </el-col>
            <el-col :span="6">
              <el-card shadow="hover" class="stat-card">
                <div class="stat-title">应付总额</div>
                <div class="stat-value payable">
                  ¥{{ formatNumber(statistics.payable.total) }}
                </div>
              </el-card>
            </el-col>
            <el-col :span="6">
              <el-card shadow="hover" class="stat-card">
                <div class="stat-title">应付已付</div>
                <div class="stat-value success">
                  ¥{{ formatNumber(statistics.payable.paid) }}
                </div>
              </el-card>
            </el-col>
          </el-row>

          <el-form :inline="true" :model="statisticsForm" class="search-form">
            <el-form-item label="时间周期">
              <el-select v-model="statisticsForm.period" @change="loadStatistics">
                <el-option label="今日" value="day" />
                <el-option label="本周" value="week" />
                <el-option label="本月" value="month" />
                <el-option label="本季度" value="quarter" />
                <el-option label="本年" value="year" />
              </el-select>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <el-tab-pane label="应收账单" name="receivable">
          <el-form :inline="true" :model="queryForm" class="search-form">
            <el-form-item label="关键词">
              <el-input
                v-model="queryForm.keyword"
                placeholder="发票号/客户名称"
                clearable
                @keyup.enter="loadData"
              />
            </el-form-item>
            <el-form-item label="状态">
              <el-select v-model="queryForm.status" placeholder="全部状态" clearable style="width: 120px">
                <el-option label="待付款" value="PENDING" />
                <el-option label="部分付款" value="PARTIAL" />
                <el-option label="已结清" value="PAID" />
                <el-option label="已取消" value="CANCELLED" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="loadData">搜索</el-button>
              <el-button @click="handleReset">重置</el-button>
            </el-form-item>
          </el-form>

          <el-table :data="tableData" v-loading="loading" stripe>
            <el-table-column prop="invoiceNo" label="发票编号" width="180" />
            <el-table-column label="客户名称" width="150">
              <template #default="{ row }">
                {{ row.customer?.name || '-' }}
              </template>
            </el-table-column>
            <el-table-column prop="totalAmount" label="应收金额" width="120">
              <template #default="{ row }">
                <span class="amount-receivable">¥{{ formatNumber(row.totalAmount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="paidAmount" label="已收金额" width="120">
              <template #default="{ row }">
                <span class="amount-success">¥{{ formatNumber(row.paidAmount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="remainingAmount" label="待收金额" width="120">
              <template #default="{ row }">
                <span class="amount-warning">¥{{ formatNumber(row.remainingAmount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="getStatusType(row.status)">
                  {{ getStatusText(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="invoiceDate" label="开票日期" width="120">
              <template #default="{ row }">
                {{ formatDate(row.invoiceDate) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" fixed="right" width="250">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="handleView(row)">查看</el-button>
                <el-button
                  type="success"
                  link
                  size="small"
                  v-if="row.status !== 'CANCELLED' && row.status !== 'PAID'"
                  @click="handlePayment(row)"
                >
                  收款
                </el-button>
                <el-button
                  type="danger"
                  link
                  size="small"
                  v-if="row.status === 'PENDING'"
                  @click="handleCancel(row)"
                >
                  取消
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
        </el-tab-pane>

        <el-tab-pane label="应付账单" name="payable">
          <el-form :inline="true" :model="queryForm" class="search-form">
            <el-form-item label="关键词">
              <el-input
                v-model="queryForm.keyword"
                placeholder="发票号/供应商名称"
                clearable
                @keyup.enter="loadData"
              />
            </el-form-item>
            <el-form-item label="状态">
              <el-select v-model="queryForm.status" placeholder="全部状态" clearable style="width: 120px">
                <el-option label="待付款" value="PENDING" />
                <el-option label="部分付款" value="PARTIAL" />
                <el-option label="已结清" value="PAID" />
                <el-option label="已取消" value="CANCELLED" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="loadData">搜索</el-button>
              <el-button @click="handleReset">重置</el-button>
            </el-form-item>
          </el-form>

          <el-table :data="tableData" v-loading="loading" stripe>
            <el-table-column prop="invoiceNo" label="发票编号" width="180" />
            <el-table-column label="供应商名称" width="150">
              <template #default="{ row }">
                {{ row.supplier?.name || '-' }}
              </template>
            </el-table-column>
            <el-table-column prop="totalAmount" label="应付金额" width="120">
              <template #default="{ row }">
                <span class="amount-payable">¥{{ formatNumber(row.totalAmount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="paidAmount" label="已付金额" width="120">
              <template #default="{ row }">
                <span class="amount-success">¥{{ formatNumber(row.paidAmount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="remainingAmount" label="待付金额" width="120">
              <template #default="{ row }">
                <span class="amount-warning">¥{{ formatNumber(row.remainingAmount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="getStatusType(row.status)">
                  {{ getStatusText(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="invoiceDate" label="开票日期" width="120">
              <template #default="{ row }">
                {{ formatDate(row.invoiceDate) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" fixed="right" width="250">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="handleView(row)">查看</el-button>
                <el-button
                  type="success"
                  link
                  size="small"
                  v-if="row.status !== 'CANCELLED' && row.status !== 'PAID'"
                  @click="handlePayment(row)"
                >
                  付款
                </el-button>
                <el-button
                  type="danger"
                  link
                  size="small"
                  v-if="row.status === 'PENDING'"
                  @click="handleCancel(row)"
                >
                  取消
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
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="900px" @close="resetForm">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="发票类型">
              <el-select v-model="form.type" disabled>
                <el-option label="应收" value="RECEIVABLE" />
                <el-option label="应付" value="PAYABLE" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="开票日期">
              <el-date-picker
                v-model="form.invoiceDate"
                type="date"
                placeholder="选择开票日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12" v-if="form.type === 'RECEIVABLE'">
            <el-form-item label="客户" prop="customerId">
              <el-select
                v-model="form.customerId"
                placeholder="请选择客户"
                filterable
                style="width: 100%"
              >
                <el-option
                  v-for="customer in customerList"
                  :key="customer.id"
                  :label="customer.name"
                  :value="customer.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12" v-else>
            <el-form-item label="供应商" prop="supplierId">
              <el-select
                v-model="form.supplierId"
                placeholder="请选择供应商"
                filterable
                style="width: 100%"
              >
                <el-option
                  v-for="supplier in supplierList"
                  :key="supplier.id"
                  :label="supplier.name"
                  :value="supplier.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="总金额" prop="totalAmount">
              <el-input-number v-model="form.totalAmount" :min="0" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="到期日期">
              <el-date-picker
                v-model="form.dueDate"
                type="date"
                placeholder="选择到期日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入备注" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="viewDialogVisible" title="发票详情" width="900px">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="发票编号">{{ currentInvoice?.invoiceNo }}</el-descriptions-item>
        <el-descriptions-item label="发票类型">
          {{ currentInvoice?.type === 'RECEIVABLE' ? '应收' : '应付' }}
        </el-descriptions-item>
        <el-descriptions-item label="客户/供应商">
          {{ currentInvoice?.customer?.name || currentInvoice?.supplier?.name || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusType(currentInvoice?.status)">
            {{ getStatusText(currentInvoice?.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="开票日期">{{ formatDate(currentInvoice?.invoiceDate) }}</el-descriptions-item>
        <el-descriptions-item label="到期日期">{{ formatDate(currentInvoice?.dueDate) }}</el-descriptions-item>
        <el-descriptions-item label="总金额">
          <span style="font-weight: bold; color: #409EFF">¥{{ formatNumber(currentInvoice?.totalAmount) }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="已收/已付金额">
          <span style="font-weight: bold; color: #67C23A">¥{{ formatNumber(currentInvoice?.paidAmount) }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="待收/待付金额">
          <span style="font-weight: bold; color: #E6A23C">¥{{ formatNumber(currentInvoice?.remainingAmount) }}</span>
        </el-descriptions-item>
      </el-descriptions>

      <el-divider content-position="left">商品明细</el-divider>
      <el-table :data="currentInvoice?.invoiceItems || []" stripe>
        <el-table-column prop="material.name" label="商品名称" />
        <el-table-column prop="quantity" label="数量" width="100" />
        <el-table-column prop="unitPrice" label="单价" width="120">
          <template #default="{ row }">¥{{ formatNumber(row.unitPrice) }}</template>
        </el-table-column>
        <el-table-column prop="amount" label="金额" width="120">
          <template #default="{ row }">¥{{ formatNumber(row.amount) }}</template>
        </el-table-column>
      </el-table>

      <template #footer>
        <el-button @click="viewDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { invoiceApi, type InvoiceForm } from '@/api/invoice'
import { customerApi } from '@/api/customer'
import { supplierApi } from '@/api/supplier'

const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)
const viewDialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref<FormInstance>()
const activeTab = ref('statistics')

const tableData = ref<any[]>([])
const customerList = ref<any[]>([])
const supplierList = ref<any[]>([])
const currentInvoice = ref<any>(null)

const queryForm = reactive({
  keyword: '',
  status: undefined as string | undefined
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const statisticsForm = reactive({
  period: 'month' as 'day' | 'week' | 'month' | 'quarter' | 'year'
})

const statistics = reactive({
  receivable: { total: 0, paid: 0, pending: 0, count: 0 },
  payable: { total: 0, paid: 0, pending: 0, count: 0 }
})

const form = reactive<InvoiceForm>({
  type: 'RECEIVABLE',
  customerId: '',
  supplierId: '',
  totalAmount: 0,
  invoiceDate: '',
  dueDate: '',
  remark: ''
})

const rules: FormRules = {
  totalAmount: [{ required: true, message: '请输入金额', trigger: 'blur' }]
}

const dialogTitle = computed(() => isEdit.value ? '编辑发票' : '新增发票')

const formatNumber = (num: number | undefined) => {
  if (num === undefined || num === null) return '0.00'
  return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const formatDate = (date: string | Date | undefined) => {
  if (!date) return '-'
  const d = new Date(date)
  return d.toLocaleDateString('zh-CN')
}

const getStatusType = (status: string | undefined) => {
  switch (status) {
    case 'PENDING': return 'warning'
    case 'PARTIAL': return 'info'
    case 'PAID': return 'success'
    case 'CANCELLED': return 'danger'
    default: return 'info'
  }
}

const getStatusText = (status: string | undefined) => {
  switch (status) {
    case 'PENDING': return '待付款'
    case 'PARTIAL': return '部分付款'
    case 'PAID': return '已结清'
    case 'CANCELLED': return '已取消'
    default: return status
  }
}

const loadStatistics = async () => {
  try {
    const res = await invoiceApi.getStatistics({
      period: statisticsForm.period
    })
    if (res.success) {
      Object.assign(statistics.receivable, res.data.stats.receivable)
      Object.assign(statistics.payable, res.data.stats.payable)
    }
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

const loadData = async () => {
  loading.value = true
  try {
    const type: 'RECEIVABLE' | 'PAYABLE' | undefined = 
      activeTab.value === 'receivable' ? 'RECEIVABLE' : 
      activeTab.value === 'payable' ? 'PAYABLE' : undefined
    
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      type,
      keyword: queryForm.keyword || undefined,
      status: queryForm.status
    }

    const res = await invoiceApi.getList(params)
    if (res.success) {
      tableData.value = res.data.list
      pagination.total = res.data.total
    }
  } finally {
    loading.value = false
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

const loadSuppliers = async () => {
  try {
    const res = await supplierApi.getAll()
    if (res.success) {
      supplierList.value = res.data
    }
  } catch (error) {
    console.error('加载供应商列表失败:', error)
  }
}

const handleTabChange = () => {
  if (activeTab.value === 'statistics') {
    loadStatistics()
  } else {
    pagination.page = 1
    loadData()
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleReset = () => {
  queryForm.keyword = ''
  queryForm.status = undefined
  pagination.page = 1
  loadData()
}

const resetForm = () => {
  form.type = 'RECEIVABLE'
  form.customerId = ''
  form.supplierId = ''
  form.totalAmount = 0
  form.invoiceDate = ''
  form.dueDate = ''
  form.remark = ''
  formRef.value?.resetFields()
}

const handleAdd = (type: 'RECEIVABLE' | 'PAYABLE') => {
  isEdit.value = false
  resetForm()
  form.type = type
  loadCustomers()
  loadSuppliers()
  dialogVisible.value = true
}

const handleView = (row: any) => {
  currentInvoice.value = row
  viewDialogVisible.value = true
}

const handlePayment = (row: any) => {
  ElMessage.info('请前往收付款管理页面进行收款/付款操作')
}

const handleCancel = (row: any) => {
  ElMessageBox.confirm('确定要取消该发票吗？取消后将无法恢复。', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await invoiceApi.cancel(row.id)
      if (res.success) {
        ElMessage.success('取消成功')
        loadData()
      }
    } catch (error: any) {
      ElMessage.error(error?.response?.data?.message || '取消失败')
    }
  }).catch(() => {})
}

const handleSubmit = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      try {
        const submitData = { ...form }
        
        let res: any
        if (isEdit.value) {
          // res = await invoiceApi.update(currentEditId.value, submitData)
        } else {
          res = await invoiceApi.create(submitData)
        }

        if (res && res.success) {
          ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
          dialogVisible.value = false
          loadData()
          loadStatistics()
        }
      } finally {
        submitLoading.value = false
      }
    }
  })
}

onMounted(() => {
  loadStatistics()
  loadCustomers()
  loadSuppliers()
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

.search-form {
  margin-bottom: 20px;
}

.statistics-row {
  margin-bottom: 20px;
}

.stat-card {
  text-align: center;
}

.stat-title {
  font-size: 14px;
  color: #909399;
  margin-bottom: 10px;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
}

.stat-value.receivable {
  color: #409EFF;
}

.stat-value.payable {
  color: #F56C6C;
}

.stat-value.success {
  color: #67C23A;
}

.amount-receivable {
  color: #409EFF;
  font-weight: bold;
}

.amount-payable {
  color: #F56C6C;
  font-weight: bold;
}

.amount-success {
  color: #67C23A;
}

.amount-warning {
  color: #E6A23C;
  font-weight: bold;
}
</style>
