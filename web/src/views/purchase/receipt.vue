<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>商品入库</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新建入库单
          </el-button>
        </div>
      </template>

      <el-form :inline="true" :model="queryForm" class="search-form">
        <el-form-item label="关键词">
          <el-input
            v-model="queryForm.keyword"
            placeholder="入库单号/订单号"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryForm.status" placeholder="全部状态" clearable style="width: 120px">
            <el-option label="待确认" value="pending" />
            <el-option label="已完成" value="completed" />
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

      <el-table :data="tableData" v-loading="loading" stripe>
        <el-table-column prop="receiptNo" label="入库单号" width="180" />
        <el-table-column prop="order.orderNo" label="关联订单" width="180">
          <template #default="{ row }">
            {{ row.order?.orderNo || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="order.supplier.name" label="供应商" width="180">
          <template #default="{ row }">
            {{ row.order?.supplier?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="warehouse.name" label="入库仓库" width="150">
          <template #default="{ row }">
            {{ row.warehouse?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="totalQty" label="入库数量" width="100" />
        <el-table-column prop="totalAmount" label="入库金额" width="120">
          <template #default="{ row }">
            ¥{{ row.totalAmount?.toFixed(2) || '0.00' }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'completed' ? 'success' : 'warning'">
              {{ row.status === 'completed' ? '已完成' : '待确认' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="receiptDate" label="入库日期" width="120">
          <template #default="{ row }">
            {{ row.receiptDate ? formatDate(row.receiptDate) : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="200">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleView(row)">查看</el-button>
            <el-button v-if="row.status === 'pending'" type="success" link size="small" @click="handleConfirm(row)">确认入库</el-button>
            <el-button v-if="row.status === 'pending'" type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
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

    <el-dialog v-model="dialogVisible" title="新建入库单" width="900px" @close="resetForm">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="采购订单" prop="orderId">
              <el-select
                v-model="form.orderId"
                placeholder="请选择采购订单"
                filterable
                style="width: 100%"
                @change="handleOrderChange"
              >
                <el-option
                  v-for="order in orderList"
                  :key="order.id"
                  :label="`${order.orderNo} - ${order.supplier?.name || ''}`"
                  :value="order.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="入库仓库" prop="warehouseId">
              <el-select
                v-model="form.warehouseId"
                placeholder="请选择入库仓库"
                filterable
                style="width: 100%"
              >
                <el-option
                  v-for="warehouse in warehouseList"
                  :key="warehouse.id"
                  :label="warehouse.name"
                  :value="warehouse.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="入库日期">
              <el-date-picker
                v-model="form.receiptDate"
                type="date"
                placeholder="请选择入库日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="入库明细">
          <div class="receipt-items">
            <el-table :data="form.items" border style="width: 100%">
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
              <el-table-column prop="material.unit" label="单位" width="80">
                <template #default="{ row }">
                  {{ row.material?.unit || '-' }}
                </template>
              </el-table-column>
              <el-table-column prop="orderItem.quantity" label="订购数量" width="100">
                <template #default="{ row }">
                  {{ row.orderItem?.quantity || 0 }}
                </template>
              </el-table-column>
              <el-table-column prop="orderItem.receivedQty" label="已入库" width="80">
                <template #default="{ row }">
                  {{ row.orderItem?.receivedQty || 0 }}
                </template>
              </el-table-column>
              <el-table-column prop="remainingQty" label="剩余可入" width="100">
                <template #default="{ row }">
                  {{ (row.orderItem?.quantity || 0) - (row.orderItem?.receivedQty || 0) }}
                </template>
              </el-table-column>
              <el-table-column prop="quantity" label="入库数量" width="120">
                <template #default="{ row, $index }">
                  <el-input-number
                    v-model="row.quantity"
                    :min="0.01"
                    :max="(row.orderItem?.quantity || 0) - (row.orderItem?.receivedQty || 0)"
                    :precision="4"
                    size="small"
                    style="width: 100%"
                    @change="calculateAmount($index)"
                  />
                </template>
              </el-table-column>
              <el-table-column prop="unitPrice" label="单价" width="100">
                <template #default="{ row }">
                  ¥{{ row.unitPrice?.toFixed(4) }}
                </template>
              </el-table-column>
              <el-table-column prop="amount" label="金额" width="120">
                <template #default="{ row }">
                  {{ row.amount?.toFixed(2) || '0.00' }}
                </template>
              </el-table-column>
              <el-table-column label="选择" width="60">
                <template #default="{ row }">
                  <el-checkbox v-model="row.selected" />
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-form-item>

        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入备注" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="viewDialogVisible" title="入库单详情" width="900px">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="入库单号">{{ currentReceipt?.receiptNo }}</el-descriptions-item>
        <el-descriptions-item label="关联订单">{{ currentReceipt?.order?.orderNo || '-' }}</el-descriptions-item>
        <el-descriptions-item label="供应商">{{ currentReceipt?.order?.supplier?.name || '-' }}</el-descriptions-item>
        <el-descriptions-item label="入库仓库">{{ currentReceipt?.warehouse?.name }}</el-descriptions-item>
        <el-descriptions-item label="入库数量">{{ currentReceipt?.totalQty }}</el-descriptions-item>
        <el-descriptions-item label="入库金额">¥{{ currentReceipt?.totalAmount?.toFixed(2) }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="currentReceipt?.status === 'completed' ? 'success' : 'warning'">
            {{ currentReceipt?.status === 'completed' ? '已完成' : '待确认' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="入库日期">{{ currentReceipt?.receiptDate ? formatDate(currentReceipt.receiptDate) : '-' }}</el-descriptions-item>
        <el-descriptions-item label="备注" :span="2">{{ currentReceipt?.remark || '-' }}</el-descriptions-item>
      </el-descriptions>

      <el-divider>入库明细</el-divider>
      <el-table :data="currentReceipt?.items" border>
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
        <el-table-column prop="material.unit" label="单位" width="80">
          <template #default="{ row }">
            {{ row.material?.unit || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="入库数量" width="100" />
        <el-table-column prop="unitPrice" label="单价" width="100">
          <template #default="{ row }">
            ¥{{ row.unitPrice?.toFixed(4) }}
          </template>
        </el-table-column>
        <el-table-column prop="amount" label="金额" width="120">
          <template #default="{ row }">
            ¥{{ row.amount?.toFixed(2) }}
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" show-overflow-tooltip />
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { purchaseReceiptApi, type PurchaseReceiptForm, type PurchaseReceiptItemForm } from '@/api/purchaseReceipt'
import { purchaseOrderApi } from '@/api/purchaseOrder'
import { warehouseApi } from '@/api/warehouse'

const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)
const viewDialogVisible = ref(false)
const formRef = ref<FormInstance>()

const tableData = ref<any[]>([])
const orderList = ref<any[]>([])
const warehouseList = ref<any[]>([])
const currentReceipt = ref<any>(null)

const queryForm = reactive({
  keyword: '',
  status: '',
  warehouseId: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const form = reactive<PurchaseReceiptForm & { items: (PurchaseReceiptItemForm & { material?: any; orderItem?: any; selected?: boolean })[] }>({
  orderId: '',
  warehouseId: '',
  items: [],
  receiptDate: '',
  remark: ''
})

const rules: FormRules = {
  orderId: [{ required: true, message: '请选择采购订单', trigger: 'change' }],
  warehouseId: [{ required: true, message: '请选择入库仓库', trigger: 'change' }]
}

const formatDate = (date: string | Date) => {
  if (!date) return '-'
  const d = new Date(date)
  return d.toISOString().slice(0, 10)
}

const loadData = async () => {
  loading.value = true
  try {
    const params: any = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      keyword: queryForm.keyword,
      status: queryForm.status || undefined,
      warehouseId: queryForm.warehouseId || undefined
    }
    const res = await purchaseReceiptApi.getList(params)
    if (res.success) {
      tableData.value = res.data.list
      pagination.total = res.data.total
    }
  } finally {
    loading.value = false
  }
}

const loadOrders = async () => {
  try {
    const res = await purchaseOrderApi.getList({ page: 1, pageSize: 1000, status: 'shipped' })
    if (res.success) {
      orderList.value = res.data.list
    }
  } catch (error) {
    console.error('加载订单列表失败:', error)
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

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleReset = () => {
  queryForm.keyword = ''
  queryForm.status = ''
  queryForm.warehouseId = ''
  pagination.page = 1
  loadData()
}

const resetForm = () => {
  form.orderId = ''
  form.warehouseId = ''
  form.items = []
  form.receiptDate = formatDate(new Date())
  form.remark = ''
  formRef.value?.resetFields()
}

const handleOrderChange = async (orderId: string) => {
  try {
    const res = await purchaseOrderApi.getById(orderId)
    if (res.success) {
      const order = res.data
      form.items = order.items
        .filter((item: any) => item.receivedQty < item.quantity)
        .map((item: any) => ({
          orderItemId: item.id,
          materialId: item.materialId,
          quantity: 0,
          unitPrice: item.unitPrice,
          amount: 0,
          material: item.material,
          orderItem: item,
          selected: false
        }))
    }
  } catch (error) {
    console.error('加载订单明细失败:', error)
    ElMessage.error('加载订单明细失败')
  }
}

const handleAdd = () => {
  resetForm()
  dialogVisible.value = true
}

const handleView = async (row: any) => {
  try {
    const res = await purchaseReceiptApi.getById(row.id)
    if (res.success) {
      currentReceipt.value = res.data
      viewDialogVisible.value = true
    }
  } catch (error) {
    console.error('加载入库单详情失败:', error)
    ElMessage.error('加载入库单详情失败')
  }
}

const handleConfirm = (row: any) => {
  ElMessageBox.confirm('确定要确认入库吗？确认后库存将自动增加。', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await purchaseReceiptApi.confirm(row.id)
      if (res.success) {
        ElMessage.success('入库确认成功，库存已更新')
        loadData()
      }
    } catch (error: any) {
      ElMessage.error(error?.response?.data?.message || '确认入库失败')
    }
  }).catch(() => {})
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该入库单吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await purchaseReceiptApi.delete(row.id)
      if (res.success) {
        ElMessage.success('删除成功')
        loadData()
      }
    } catch (error: any) {
      ElMessage.error(error?.response?.data?.message || '删除失败')
    }
  }).catch(() => {})
}

const calculateAmount = (index: number) => {
  const item = form.items[index]
  if (item.quantity && item.unitPrice) {
    item.amount = item.quantity * item.unitPrice
  }
}

const handleSubmit = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      const selectedItems = form.items.filter(item => item.selected && item.quantity > 0)
      if (selectedItems.length === 0) {
        ElMessage.warning('请选择要入库的物料并填写入库数量')
        return
      }

      submitLoading.value = true
      try {
        const submitData: any = {
          orderId: form.orderId,
          warehouseId: form.warehouseId,
          items: selectedItems.map(item => ({
            orderItemId: item.orderItemId,
            quantity: item.quantity,
            remark: item.remark
          })),
          receiptDate: form.receiptDate,
          remark: form.remark
        }
        
        const res = await purchaseReceiptApi.create(submitData)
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

onMounted(() => {
  loadData()
  loadOrders()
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

.receipt-items {
  width: 100%;
}
</style>
