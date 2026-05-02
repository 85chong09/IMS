<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>收付款管理</span>
          <div class="header-actions">
            <el-button type="primary" @click="handleAdd('RECEIPT')">
              <el-icon><Plus /></el-icon>
              新增收款
            </el-button>
            <el-button type="success" @click="handleAdd('PAYMENT')">
              <el-icon><Plus /></el-icon>
              新增付款
            </el-button>
          </div>
        </div>
      </template>

      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="收款记录" name="receipt">
          <el-form :inline="true" :model="queryForm" class="search-form">
            <el-form-item label="关键词">
              <el-input
                v-model="queryForm.keyword"
                placeholder="付款单号/客户名称"
                clearable
                @keyup.enter="loadData"
              />
            </el-form-item>
            <el-form-item label="日期范围">
              <el-date-picker
                v-model="dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
                style="width: 240px"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="loadData">搜索</el-button>
              <el-button @click="handleReset">重置</el-button>
            </el-form-item>
          </el-form>

          <el-table :data="tableData" v-loading="loading" stripe>
            <el-table-column prop="paymentNo" label="收款单号" width="180" />
            <el-table-column label="客户名称" width="150">
              <template #default="{ row }">
                {{ row.customer?.name || '-' }}
              </template>
            </el-table-column>
            <el-table-column prop="amount" label="收款金额" width="120">
              <template #default="{ row }">
                <span class="amount-receipt">¥{{ formatNumber(row.amount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="writeOffAmount" label="已勾销金额" width="120">
              <template #default="{ row }">
                ¥{{ formatNumber(row.writeOffAmount) }}
              </template>
            </el-table-column>
            <el-table-column prop="method" label="收款方式" width="100">
              <template #default="{ row }">
                {{ getMethodText(row.method) }}
              </template>
            </el-table-column>
            <el-table-column prop="paymentDate" label="收款日期" width="120">
              <template #default="{ row }">
                {{ formatDate(row.paymentDate) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" fixed="right" width="200">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="handleView(row)">查看</el-button>
                <el-button
                  type="success"
                  link
                  size="small"
                  v-if="row.amount > row.writeOffAmount"
                  @click="handleWriteOff(row)"
                >
                  勾销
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

        <el-tab-pane label="付款记录" name="payment">
          <el-form :inline="true" :model="queryForm" class="search-form">
            <el-form-item label="关键词">
              <el-input
                v-model="queryForm.keyword"
                placeholder="付款单号/供应商名称"
                clearable
                @keyup.enter="loadData"
              />
            </el-form-item>
            <el-form-item label="日期范围">
              <el-date-picker
                v-model="dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
                style="width: 240px"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="loadData">搜索</el-button>
              <el-button @click="handleReset">重置</el-button>
            </el-form-item>
          </el-form>

          <el-table :data="tableData" v-loading="loading" stripe>
            <el-table-column prop="paymentNo" label="付款单号" width="180" />
            <el-table-column label="供应商名称" width="150">
              <template #default="{ row }">
                {{ row.supplier?.name || '-' }}
              </template>
            </el-table-column>
            <el-table-column prop="amount" label="付款金额" width="120">
              <template #default="{ row }">
                <span class="amount-payment">¥{{ formatNumber(row.amount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="writeOffAmount" label="已勾销金额" width="120">
              <template #default="{ row }">
                ¥{{ formatNumber(row.writeOffAmount) }}
              </template>
            </el-table-column>
            <el-table-column prop="method" label="付款方式" width="100">
              <template #default="{ row }">
                {{ getMethodText(row.method) }}
              </template>
            </el-table-column>
            <el-table-column prop="paymentDate" label="付款日期" width="120">
              <template #default="{ row }">
                {{ formatDate(row.paymentDate) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" fixed="right" width="200">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="handleView(row)">查看</el-button>
                <el-button
                  type="success"
                  link
                  size="small"
                  v-if="row.amount > row.writeOffAmount"
                  @click="handleWriteOff(row)"
                >
                  勾销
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
            <el-form-item label="收付款类型">
              <el-select v-model="form.type" disabled>
                <el-option label="收款" value="RECEIPT" />
                <el-option label="付款" value="PAYMENT" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="收付款日期" prop="paymentDate">
              <el-date-picker
                v-model="form.paymentDate"
                type="date"
                placeholder="选择日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="收付款方式" prop="method">
              <el-select v-model="form.method" placeholder="请选择方式" style="width: 100%">
                <el-option label="现金" value="CASH" />
                <el-option label="银行转账" value="BANK_TRANSFER" />
                <el-option label="微信" value="WECHAT" />
                <el-option label="支付宝" value="ALIPAY" />
                <el-option label="信用卡" value="CREDIT_CARD" />
                <el-option label="其他" value="OTHER" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="金额" prop="amount">
              <el-input-number v-model="form.amount" :min="0.01" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20" v-if="form.type === 'RECEIPT'">
          <el-col :span="12">
            <el-form-item label="付款人">
              <el-input v-model="form.payer" placeholder="请输入付款人" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="客户">
              <el-select
                v-model="form.customerId"
                placeholder="请选择客户"
                filterable
                clearable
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
        </el-row>
        <el-row :gutter="20" v-else>
          <el-col :span="12">
            <el-form-item label="收款人">
              <el-input v-model="form.payee" placeholder="请输入收款人" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="供应商">
              <el-select
                v-model="form.supplierId"
                placeholder="请选择供应商"
                filterable
                clearable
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
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="收据编号">
              <el-input v-model="form.receiptNo" placeholder="请输入收据编号" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入备注" :rows="2" />
        </el-form-item>

        <el-divider content-position="left">勾销发票（可选）</el-divider>
        <el-form-item label="选择发票">
          <el-button type="primary" link @click="handleSelectInvoice">
            <el-icon><Plus /></el-icon>
            选择待勾销发票
          </el-button>
        </el-form-item>
        <el-table :data="selectedInvoices" stripe size="small">
          <el-table-column prop="invoiceNo" label="发票编号" width="180" />
          <el-table-column prop="customerName" label="客户/供应商" width="150">
            <template #default="{ row }">
              {{ row.customer?.name || row.supplier?.name || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="totalAmount" label="发票金额" width="120">
            <template #default="{ row }">¥{{ formatNumber(row.totalAmount) }}</template>
          </el-table-column>
          <el-table-column prop="remainingAmount" label="剩余金额" width="120">
            <template #default="{ row }">¥{{ formatNumber(row.remainingAmount) }}</template>
          </el-table-column>
          <el-table-column label="勾销金额" width="150">
            <template #default="{ row, $index }">
              <el-input-number
                v-model="row.writeOffAmount"
                :min="0.01"
                :max="row.remainingAmount"
                :precision="2"
                size="small"
                style="width: 120px"
              />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="80">
            <template #default="{ $index }">
              <el-button type="danger" link size="small" @click="removeInvoice($index)">移除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <div class="write-off-summary">
          <span>已选择勾销金额：</span>
          <span class="write-off-total">¥{{ formatNumber(totalWriteOffAmount) }}</span>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="writeOffDialogVisible" title="勾销发票" width="800px">
      <el-form :label-width="100px">
        <el-form-item label="收付款单号">
          <span>{{ currentPayment?.paymentNo }}</span>
        </el-form-item>
        <el-form-item label="总金额">
          <span>¥{{ formatNumber(currentPayment?.amount) }}</span>
        </el-form-item>
        <el-form-item label="已勾销金额">
          <span>¥{{ formatNumber(currentPayment?.writeOffAmount) }}</span>
        </el-form-item>
        <el-form-item label="剩余可勾销金额">
          <span class="amount-remaining">¥{{ formatNumber(remainingAmount) }}</span>
        </el-form-item>
      </el-form>

      <el-divider content-position="left">选择发票</el-divider>
      <el-form-item label="选择发票">
        <el-button type="primary" link @click="handleSelectInvoiceForWriteOff">
          <el-icon><Plus /></el-icon>
          选择待勾销发票
        </el-button>
      </el-form-item>
      <el-table :data="writeOffInvoices" stripe size="small">
        <el-table-column prop="invoiceNo" label="发票编号" width="180" />
        <el-table-column label="客户/供应商" width="150">
          <template #default="{ row }">
            {{ row.customer?.name || row.supplier?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="totalAmount" label="发票金额" width="120">
          <template #default="{ row }">¥{{ formatNumber(row.totalAmount) }}</template>
        </el-table-column>
        <el-table-column prop="remainingAmount" label="剩余金额" width="120">
          <template #default="{ row }">¥{{ formatNumber(row.remainingAmount) }}</template>
        </el-table-column>
        <el-table-column label="勾销金额" width="150">
          <template #default="{ row, $index }">
            <el-input-number
              v-model="row.writeOffAmount"
              :min="0.01"
              :max="row.remainingAmount"
              :precision="2"
              size="small"
              style="width: 120px"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80">
          <template #default="{ $index }">
            <el-button type="danger" link size="small" @click="removeWriteOffInvoice($index)">移除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="write-off-summary">
        <span>已选择勾销金额：</span>
        <span class="write-off-total">¥{{ formatNumber(writeOffTotalAmount) }}</span>
      </div>

      <template #footer>
        <el-button @click="writeOffDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="writeOffLoading" @click="submitWriteOff">确定勾销</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="viewDialogVisible" title="收付款详情" width="900px">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="收付款单号">{{ currentPayment?.paymentNo }}</el-descriptions-item>
        <el-descriptions-item label="类型">
          {{ currentPayment?.type === 'RECEIPT' ? '收款' : '付款' }}
        </el-descriptions-item>
        <el-descriptions-item label="金额">
          <span style="font-weight: bold; color: #409EFF">¥{{ formatNumber(currentPayment?.amount) }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="方式">
          {{ getMethodText(currentPayment?.method) }}
        </el-descriptions-item>
        <el-descriptions-item label="客户/供应商">
          {{ currentPayment?.customer?.name || currentPayment?.supplier?.name || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="日期">{{ formatDate(currentPayment?.paymentDate) }}</el-descriptions-item>
        <el-descriptions-item label="已勾销金额">
          ¥{{ formatNumber(currentPayment?.writeOffAmount) }}
        </el-descriptions-item>
        <el-descriptions-item label="收据编号">
          {{ currentPayment?.receiptNo || '-' }}
        </el-descriptions-item>
      </el-descriptions>

      <el-divider v-if="currentPayment?.paymentWriteOffs?.length > 0" content-position="left">勾销记录</el-divider>
      <el-table
        v-if="currentPayment?.paymentWriteOffs?.length > 0"
        :data="currentPayment?.paymentWriteOffs"
        stripe
        size="small"
      >
        <el-table-column prop="invoice.invoiceNo" label="发票编号" width="180" />
        <el-table-column prop="amount" label="勾销金额" width="120">
          <template #default="{ row }">¥{{ formatNumber(row.amount) }}</template>
        </el-table-column>
        <el-table-column prop="writeOffDate" label="勾销日期" width="180">
          <template #default="{ row }">{{ formatDate(row.writeOffDate) }}</template>
        </el-table-column>
      </el-table>

      <template #footer>
        <el-button @click="viewDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="invoiceSelectDialogVisible" title="选择待勾销发票" width="900px">
      <el-table
        :data="pendingInvoices"
        v-loading="invoiceSelectLoading"
        stripe
        @selection-change="handleInvoiceSelectionChange"
      >
        <el-table-column type="selection" width="50" />
        <el-table-column prop="invoiceNo" label="发票编号" width="180" />
        <el-table-column label="客户/供应商" width="150">
          <template #default="{ row }">
            {{ row.customer?.name || row.supplier?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="totalAmount" label="发票金额" width="120">
          <template #default="{ row }">¥{{ formatNumber(row.totalAmount) }}</template>
        </el-table-column>
        <el-table-column prop="paidAmount" label="已收/已付金额" width="120">
          <template #default="{ row }">¥{{ formatNumber(row.paidAmount) }}</template>
        </el-table-column>
        <el-table-column prop="remainingAmount" label="剩余金额" width="120">
          <template #default="{ row }">
            <span class="amount-remaining">¥{{ formatNumber(row.remainingAmount) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button @click="invoiceSelectDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmInvoiceSelection">确定选择</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { paymentApi, type PaymentForm, type WriteOffItem } from '@/api/payment'
import { customerApi } from '@/api/customer'
import { supplierApi } from '@/api/supplier'

const loading = ref(false)
const submitLoading = ref(false)
const writeOffLoading = ref(false)
const invoiceSelectLoading = ref(false)

const dialogVisible = ref(false)
const writeOffDialogVisible = ref(false)
const viewDialogVisible = ref(false)
const invoiceSelectDialogVisible = ref(false)

const formRef = ref<FormInstance>()
const activeTab = ref('receipt')

const tableData = ref<any[]>([])
const customerList = ref<any[]>([])
const supplierList = ref<any[]>([])
const pendingInvoices = ref<any[]>([])
const selectedInvoices = ref<any[]>([])
const writeOffInvoices = ref<any[]>([])
const selectedInvoiceItems = ref<any[]>([])
const currentPayment = ref<any>(null)

const dateRange = ref<string[]>([])

const queryForm = reactive({
  keyword: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const form = reactive<PaymentForm>({
  type: 'RECEIPT',
  method: 'OTHER',
  amount: 0,
  paymentDate: '',
  receiptNo: '',
  payer: '',
  payee: '',
  customerId: '',
  supplierId: '',
  remark: '',
  writeOffs: []
})

const rules: FormRules = {
  amount: [{ required: true, message: '请输入金额', trigger: 'blur' }],
  paymentDate: [{ required: true, message: '请选择日期', trigger: 'change' }],
  method: [{ required: true, message: '请选择收付款方式', trigger: 'change' }]
}

const dialogTitle = computed(() => form.type === 'RECEIPT' ? '新增收款' : '新增付款')

const totalWriteOffAmount = computed(() => {
  return selectedInvoices.value.reduce((sum, item) => sum + (item.writeOffAmount || 0), 0)
})

const writeOffTotalAmount = computed(() => {
  return writeOffInvoices.value.reduce((sum, item) => sum + (item.writeOffAmount || 0), 0)
})

const remainingAmount = computed(() => {
  if (!currentPayment.value) return 0
  return currentPayment.value.amount - currentPayment.value.writeOffAmount
})

const formatNumber = (num: number | undefined) => {
  if (num === undefined || num === null) return '0.00'
  return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const formatDate = (date: string | Date | undefined) => {
  if (!date) return '-'
  const d = new Date(date)
  return d.toLocaleDateString('zh-CN')
}

const getMethodText = (method: string | undefined) => {
  const map: Record<string, string> = {
    'CASH': '现金',
    'BANK_TRANSFER': '银行转账',
    'WECHAT': '微信',
    'ALIPAY': '支付宝',
    'CREDIT_CARD': '信用卡',
    'OTHER': '其他'
  }
  return map[method || ''] || method
}

const getStatusType = (status: string | undefined) => {
  switch (status) {
    case 'PENDING': return 'warning'
    case 'PARTIAL': return 'info'
    case 'PAID': return 'success'
    default: return 'info'
  }
}

const getStatusText = (status: string | undefined) => {
  switch (status) {
    case 'PENDING': return '待付款'
    case 'PARTIAL': return '部分付款'
    case 'PAID': return '已结清'
    default: return status
  }
}

const loadData = async () => {
  loading.value = true
  try {
    const type = activeTab.value === 'receipt' ? 'RECEIPT' : activeTab.value === 'payment' ? 'PAYMENT' : undefined
    
    const params: any = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      type,
      keyword: queryForm.keyword || undefined
    }

    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }

    const res = await paymentApi.getList(params)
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

const loadPendingInvoices = async () => {
  invoiceSelectLoading.value = true
  try {
    const invoiceType = form.type === 'RECEIPT' ? 'RECEIVABLE' : 'PAYABLE'
    const res = await paymentApi.getPendingInvoices(invoiceType as any)
    if (res.success) {
      pendingInvoices.value = res.data
    }
  } finally {
    invoiceSelectLoading.value = false
  }
}

const handleTabChange = () => {
  pagination.page = 1
  loadData()
}

const handleReset = () => {
  queryForm.keyword = ''
  dateRange.value = []
  pagination.page = 1
  loadData()
}

const resetForm = () => {
  form.type = 'RECEIPT'
  form.method = 'OTHER'
  form.amount = 0
  form.paymentDate = new Date().toISOString().split('T')[0]
  form.receiptNo = ''
  form.payer = ''
  form.payee = ''
  form.customerId = ''
  form.supplierId = ''
  form.remark = ''
  selectedInvoices.value = []
  formRef.value?.resetFields()
}

const handleAdd = (type: 'RECEIPT' | 'PAYMENT') => {
  resetForm()
  form.type = type
  loadCustomers()
  loadSuppliers()
  dialogVisible.value = true
}

const handleView = (row: any) => {
  currentPayment.value = row
  viewDialogVisible.value = true
}

const handleWriteOff = (row: any) => {
  currentPayment.value = row
  writeOffInvoices.value = []
  writeOffDialogVisible.value = true
}

const handleSelectInvoice = () => {
  loadPendingInvoices()
  selectedInvoiceItems.value = []
  invoiceSelectDialogVisible.value = true
}

const handleSelectInvoiceForWriteOff = () => {
  const invoiceType = currentPayment.value?.type === 'RECEIPT' ? 'RECEIVABLE' : 'PAYABLE'
  invoiceSelectLoading.value = true
  paymentApi.getPendingInvoices(invoiceType as any).then(res => {
    if (res.success) {
      pendingInvoices.value = res.data
    }
    invoiceSelectLoading.value = false
  })
  selectedInvoiceItems.value = []
  invoiceSelectDialogVisible.value = true
}

const handleInvoiceSelectionChange = (selection: any[]) => {
  selectedInvoiceItems.value = selection
}

const confirmInvoiceSelection = () => {
  if (writeOffDialogVisible.value) {
    // 勾销模式
    for (const invoice of selectedInvoiceItems.value) {
      const existing = writeOffInvoices.value.find((i: any) => i.id === invoice.id)
      if (!existing) {
        writeOffInvoices.value.push({
          ...invoice,
          writeOffAmount: invoice.remainingAmount
        })
      }
    }
  } else {
    // 新增模式
    for (const invoice of selectedInvoiceItems.value) {
      const existing = selectedInvoices.value.find((i: any) => i.id === invoice.id)
      if (!existing) {
        selectedInvoices.value.push({
          ...invoice,
          writeOffAmount: invoice.remainingAmount
        })
      }
    }
  }
  
  invoiceSelectDialogVisible.value = false
}

const removeInvoice = (index: number) => {
  selectedInvoices.value.splice(index, 1)
}

const removeWriteOffInvoice = (index: number) => {
  writeOffInvoices.value.splice(index, 1)
}

const handleSubmit = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      try {
        const submitData = { ...form }
        
        if (selectedInvoices.value.length > 0) {
          submitData.writeOffs = selectedInvoices.value.map((item: any) => ({
            invoiceId: item.id,
            amount: item.writeOffAmount
          }))
        }

        const res = await paymentApi.create(submitData)

        if (res.success) {
          ElMessage.success('创建成功')
          dialogVisible.value = false
          loadData()
        }
      } finally {
        submitLoading.value = false
      }
    }
  })
}

const submitWriteOff = async () => {
  if (writeOffInvoices.value.length === 0) {
    ElMessage.warning('请选择要勾销的发票')
    return
  }

  if (writeOffTotalAmount.value > remainingAmount.value) {
    ElMessage.warning('勾销金额不能超过剩余可勾销金额')
    return
  }

  writeOffLoading.value = true
  try {
    const writeOffs: WriteOffItem[] = writeOffInvoices.value.map((item: any) => ({
      invoiceId: item.id,
      amount: item.writeOffAmount
    }))

    const res = await paymentApi.writeOff(currentPayment.value.id, writeOffs)

    if (res.success) {
      ElMessage.success('勾销成功')
      writeOffDialogVisible.value = false
      loadData()
    }
  } finally {
    writeOffLoading.value = false
  }
}

onMounted(() => {
  loadData()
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

.amount-receipt {
  color: #67C23A;
  font-weight: bold;
}

.amount-payment {
  color: #F56C6C;
  font-weight: bold;
}

.amount-remaining {
  color: #E6A23C;
  font-weight: bold;
}

.write-off-summary {
  margin-top: 10px;
  text-align: right;
}

.write-off-total {
  font-weight: bold;
  color: #409EFF;
  font-size: 16px;
}
</style>
