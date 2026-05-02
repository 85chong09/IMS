<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>日常开销管理</span>
          <div class="header-actions">
            <el-button type="primary" @click="handleAddExpense">
              <el-icon><Plus /></el-icon>
              新增开销
            </el-button>
            <el-button type="success" @click="handleAddCategory">
              <el-icon><Plus /></el-icon>
              新增分类
            </el-button>
          </div>
        </div>
      </template>

      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="统计概览" name="statistics">
          <el-row :gutter="20" class="statistics-row">
            <el-col :span="8">
              <el-card shadow="hover" class="stat-card">
                <div class="stat-title">本月总开销</div>
                <div class="stat-value">
                  ¥{{ formatNumber(statistics.totalAmount) }}
                </div>
              </el-card>
            </el-col>
            <el-col :span="8">
              <el-card shadow="hover" class="stat-card">
                <div class="stat-title">本月开销笔数</div>
                <div class="stat-value">
                  {{ statistics.count }} 笔
                </div>
              </el-card>
            </el-col>
            <el-col :span="8">
              <el-card shadow="hover" class="stat-card">
                <div class="stat-title">时间周期</div>
                <el-select v-model="statisticsForm.period" @change="loadStatistics" style="width: 100px">
                  <el-option label="本月" value="month" />
                  <el-option label="本年" value="year" />
                </el-select>
              </el-card>
            </el-col>
          </el-row>

          <el-divider content-position="left">分类统计</el-divider>
          <el-table :data="categoryStats" stripe>
            <el-table-column prop="name" label="分类名称" />
            <el-table-column prop="amount" label="开销金额" width="150">
              <template #default="{ row }">
                <span class="amount-expense">¥{{ formatNumber(row.amount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="count" label="笔数" width="100" />
            <el-table-column prop="percentage" label="占比" width="100">
              <template #default="{ row }">
                <el-progress :percentage="parseFloat(row.percentage)" :stroke-width="12" />
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="开销记录" name="list">
          <el-form :inline="true" :model="queryForm" class="search-form">
            <el-form-item label="关键词">
              <el-input
                v-model="queryForm.keyword"
                placeholder="描述/付款人/收据号"
                clearable
                @keyup.enter="loadData"
              />
            </el-form-item>
            <el-form-item label="分类">
              <el-select
                v-model="queryForm.categoryId"
                placeholder="全部分类"
                clearable
                filterable
                style="width: 150px"
              >
                <el-option
                  v-for="category in categoryList"
                  :key="category.id"
                  :label="category.name"
                  :value="category.id"
                />
              </el-select>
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
            <el-table-column prop="expenseNo" label="开销编号" width="180" />
            <el-table-column label="分类名称" width="120">
              <template #default="{ row }">
                {{ row.category?.name || '-' }}
              </template>
            </el-table-column>
            <el-table-column prop="description" label="描述" min-width="150" />
            <el-table-column prop="amount" label="金额" width="120">
              <template #default="{ row }">
                <span class="amount-expense">¥{{ formatNumber(row.amount) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="expenseDate" label="日期" width="120">
              <template #default="{ row }">
                {{ formatDate(row.expenseDate) }}
              </template>
            </el-table-column>
            <el-table-column prop="payer" label="付款人" width="100" />
            <el-table-column prop="receiptNo" label="收据号" width="120" />
            <el-table-column label="操作" fixed="right" width="200">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="handleEditExpense(row)">编辑</el-button>
                <el-button type="danger" link size="small" @click="handleDeleteExpense(row)">删除</el-button>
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

        <el-tab-pane label="分类管理" name="category">
          <el-table :data="categoryList" v-loading="categoryLoading" stripe>
            <el-table-column prop="name" label="分类名称" width="200" />
            <el-table-column prop="code" label="分类编码" width="150" />
            <el-table-column prop="description" label="描述" min-width="200" />
            <el-table-column prop="sortOrder" label="排序" width="80" />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status ? 'success' : 'danger'">
                  {{ row.status ? '启用' : '禁用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" fixed="right" width="200">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="handleEditCategory(row)">编辑</el-button>
                <el-button type="danger" link size="small" @click="handleDeleteCategory(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-dialog v-model="expenseDialogVisible" :title="expenseDialogTitle" width="700px" @close="resetExpenseForm">
      <el-form ref="expenseFormRef" :model="expenseForm" :rules="expenseRules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="分类" prop="categoryId">
              <el-select
                v-model="expenseForm.categoryId"
                placeholder="请选择分类"
                filterable
                style="width: 100%"
              >
                <el-option
                  v-for="category in categoryList"
                  :key="category.id"
                  :label="category.name"
                  :value="category.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="金额" prop="amount">
              <el-input-number v-model="expenseForm.amount" :min="0.01" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="日期" prop="expenseDate">
              <el-date-picker
                v-model="expenseForm.expenseDate"
                type="date"
                placeholder="选择日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="付款人">
              <el-input v-model="expenseForm.payer" placeholder="请输入付款人" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="收据号">
              <el-input v-model="expenseForm.receiptNo" placeholder="请输入收据号" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="描述">
          <el-input v-model="expenseForm.description" type="textarea" placeholder="请输入描述" :rows="2" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="expenseForm.remark" type="textarea" placeholder="请输入备注" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="expenseDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="expenseSubmitLoading" @click="handleExpenseSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="categoryDialogVisible" :title="categoryDialogTitle" width="600px" @close="resetCategoryForm">
      <el-form ref="categoryFormRef" :model="categoryForm" :rules="categoryRules" label-width="100px">
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="categoryForm.name" placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="分类编码">
          <el-input v-model="categoryForm.code" placeholder="请输入分类编码" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="categoryForm.sortOrder" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="categoryForm.status">
            <el-radio :value="true">启用</el-radio>
            <el-radio :value="false">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="categoryForm.description" type="textarea" placeholder="请输入描述" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="categoryDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="categorySubmitLoading" @click="handleCategorySubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { expenseApi, type ExpenseForm, type ExpenseCategoryForm } from '@/api/expense'

const loading = ref(false)
const categoryLoading = ref(false)
const expenseSubmitLoading = ref(false)
const categorySubmitLoading = ref(false)

const activeTab = ref('statistics')
const expenseDialogVisible = ref(false)
const categoryDialogVisible = ref(false)

const expenseFormRef = ref<FormInstance>()
const categoryFormRef = ref<FormInstance>()

const tableData = ref<any[]>([])
const categoryList = ref<any[]>([])
const categoryStats = ref<any[]>([])
const dateRange = ref<string[]>([])
const currentEditExpenseId = ref<string>('')
const currentEditCategoryId = ref<string>('')

const queryForm = reactive({
  keyword: '',
  categoryId: undefined as string | undefined
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const statisticsForm = reactive({
  period: 'month'
})

const statistics = reactive({
  totalAmount: 0,
  count: 0
})

const isExpenseEdit = ref(false)
const isCategoryEdit = ref(false)

const expenseForm = reactive<ExpenseForm>({
  categoryId: '',
  amount: 0,
  expenseDate: '',
  description: '',
  payer: '',
  receiptNo: '',
  remark: ''
})

const categoryForm = reactive<ExpenseCategoryForm>({
  name: '',
  code: '',
  sortOrder: 0,
  status: true,
  description: ''
})

const expenseRules: FormRules = {
  categoryId: [{ required: true, message: '请选择分类', trigger: 'change' }],
  amount: [{ required: true, message: '请输入金额', trigger: 'blur' }],
  expenseDate: [{ required: true, message: '请选择日期', trigger: 'change' }]
}

const categoryRules: FormRules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }]
}

const expenseDialogTitle = computed(() => isExpenseEdit.value ? '编辑开销' : '新增开销')
const categoryDialogTitle = computed(() => isCategoryEdit.value ? '编辑分类' : '新增分类')

const formatNumber = (num: number | undefined) => {
  if (num === undefined || num === null) return '0.00'
  return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const formatDate = (date: string | Date | undefined) => {
  if (!date) return '-'
  const d = new Date(date)
  return d.toLocaleDateString('zh-CN')
}

const loadStatistics = async () => {
  try {
    const res = await expenseApi.getStatistics({
      period: statisticsForm.period as 'month' | 'year'
    })
    if (res.success) {
      statistics.totalAmount = res.data.totalAmount
      statistics.count = res.data.count
      categoryStats.value = res.data.categoryStats || []
    }
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

const loadData = async () => {
  loading.value = true
  try {
    const params: any = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      keyword: queryForm.keyword || undefined,
      categoryId: queryForm.categoryId
    }

    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }

    const res = await expenseApi.getList(params)
    if (res.success) {
      tableData.value = res.data.list
      pagination.total = res.data.total
    }
  } finally {
    loading.value = false
  }
}

const loadCategories = async () => {
  categoryLoading.value = true
  try {
    const res = await expenseApi.getCategories()
    if (res.success) {
      categoryList.value = res.data
    }
  } finally {
    categoryLoading.value = false
  }
}

const handleTabChange = () => {
  if (activeTab.value === 'statistics') {
    loadStatistics()
  } else if (activeTab.value === 'list') {
    loadData()
  } else if (activeTab.value === 'category') {
    loadCategories()
  }
}

const handleReset = () => {
  queryForm.keyword = ''
  queryForm.categoryId = undefined
  dateRange.value = []
  pagination.page = 1
  loadData()
}

const resetExpenseForm = () => {
  expenseForm.categoryId = ''
  expenseForm.amount = 0
  expenseForm.expenseDate = new Date().toISOString().split('T')[0]
  expenseForm.description = ''
  expenseForm.payer = ''
  expenseForm.receiptNo = ''
  expenseForm.remark = ''
  expenseFormRef.value?.resetFields()
}

const resetCategoryForm = () => {
  categoryForm.name = ''
  categoryForm.code = ''
  categoryForm.sortOrder = 0
  categoryForm.status = true
  categoryForm.description = ''
  categoryFormRef.value?.resetFields()
}

const handleAddExpense = () => {
  isExpenseEdit.value = false
  resetExpenseForm()
  loadCategories()
  expenseDialogVisible.value = true
}

const handleEditExpense = (row: any) => {
  isExpenseEdit.value = true
  currentEditExpenseId.value = row.id
  resetExpenseForm()
  expenseForm.categoryId = row.categoryId
  expenseForm.amount = row.amount
  expenseForm.expenseDate = row.expenseDate
  expenseForm.description = row.description
  expenseForm.payer = row.payer
  expenseForm.receiptNo = row.receiptNo
  expenseForm.remark = row.remark
  loadCategories()
  expenseDialogVisible.value = true
}

const handleDeleteExpense = (row: any) => {
  ElMessageBox.confirm('确定要删除该开销记录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await expenseApi.delete(row.id)
      if (res.success) {
        ElMessage.success('删除成功')
        loadData()
        loadStatistics()
      }
    } catch (error: any) {
      ElMessage.error(error?.response?.data?.message || '删除失败')
    }
  }).catch(() => {})
}

const handleAddCategory = () => {
  isCategoryEdit.value = false
  resetCategoryForm()
  categoryDialogVisible.value = true
}

const handleEditCategory = (row: any) => {
  isCategoryEdit.value = true
  currentEditCategoryId.value = row.id
  resetCategoryForm()
  categoryForm.name = row.name
  categoryForm.code = row.code
  categoryForm.sortOrder = row.sortOrder
  categoryForm.status = row.status
  categoryForm.description = row.description
  categoryDialogVisible.value = true
}

const handleDeleteCategory = (row: any) => {
  ElMessageBox.confirm('确定要删除该分类吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await expenseApi.deleteCategory(row.id)
      if (res.success) {
        ElMessage.success('删除成功')
        loadCategories()
      }
    } catch (error: any) {
      ElMessage.error(error?.response?.data?.message || '删除失败')
    }
  }).catch(() => {})
}

const handleExpenseSubmit = async () => {
  if (!expenseFormRef.value) return
  
  await expenseFormRef.value.validate(async (valid) => {
    if (valid) {
      expenseSubmitLoading.value = true
      try {
        const submitData = { ...expenseForm }
        
        let res
        if (isExpenseEdit.value) {
          res = await expenseApi.update(currentEditExpenseId.value, submitData)
        } else {
          res = await expenseApi.create(submitData)
        }

        if (res.success) {
          ElMessage.success(isExpenseEdit.value ? '更新成功' : '创建成功')
          expenseDialogVisible.value = false
          loadData()
          loadStatistics()
        }
      } finally {
        expenseSubmitLoading.value = false
      }
    }
  })
}

const handleCategorySubmit = async () => {
  if (!categoryFormRef.value) return
  
  await categoryFormRef.value.validate(async (valid) => {
    if (valid) {
      categorySubmitLoading.value = true
      try {
        const submitData = { ...categoryForm }
        
        let res
        if (isCategoryEdit.value) {
          res = await expenseApi.updateCategory(currentEditCategoryId.value, submitData)
        } else {
          res = await expenseApi.createCategory(submitData)
        }

        if (res.success) {
          ElMessage.success(isCategoryEdit.value ? '更新成功' : '创建成功')
          categoryDialogVisible.value = false
          loadCategories()
        }
      } finally {
        categorySubmitLoading.value = false
      }
    }
  })
}

onMounted(() => {
  loadStatistics()
  loadCategories()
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
  color: #409EFF;
}

.amount-expense {
  color: #F56C6C;
  font-weight: bold;
}
</style>
