<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>采购退货</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新建退货单
          </el-button>
        </div>
      </template>

      <el-form :inline="true" :model="queryForm" class="search-form">
        <el-form-item label="关键词">
          <el-input
            v-model="queryForm.keyword"
            placeholder="退货单号/订单号"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryForm.status" placeholder="全部状态" clearable style="width: 120px">
            <el-option label="草稿" value="draft" />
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
        <el-table-column prop="returnNo" label="退货单号" width="180" />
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
        <el-table-column prop="warehouse.name" label="出库仓库" width="150">
          <template #default="{ row }">
            {{ row.warehouse?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="totalQty" label="退货数量" width="100" />
        <el-table-column prop="totalAmount" label="退货金额" width="120">
          <template #default="{ row }">
            ¥{{ row.totalAmount?.toFixed(2) || '0.00' }}
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="退货原因" width="150" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'completed' ? 'success' : 'warning'">
              {{ row.status === 'completed' ? '已完成' : '草稿' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="returnDate" label="退货日期" width="120">
          <template #default="{ row }">
            {{ row.returnDate ? formatDate(row.returnDate) : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="200">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleView(row)">查看</el-button>
            <el-button v-if="row.status === 'draft'" type="success" link size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button v-if="row.status === 'draft'" type="warning" link size="small" @click="handleConfirm(row)">确认退货</el-button>
            <el-button v-if="row.status === 'draft'" type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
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

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="900px" @close="resetForm">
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
            <el-form-item label="出库仓库" prop="warehouseId">
              <el-select
                v-model="form.warehouseId"
                placeholder="请选择出库仓库"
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
            <el-form-item label="退货日期">
              <el-date-picker
                v-model="form.returnDate"
                type="date"
                placeholder="请选择退货日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="退货原因">
              <el-input v-model="form.reason" placeholder="请输入退货原因" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="退货明细">
          <div class="return-items">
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
              <el-table-column prop="orderItem.receivedQty" label="已入库" width="80">
                <template #default="{ row }">
                  {{ row.orderItem?.receivedQty || 0 }}
                </template>
              </el-table-column>
              <el-table-column prop="orderItem.returnedQty" label="已退货" width="80">
                <template #default="{ row }">
                  {{ row.orderItem?.returnedQty || 0 }}
                </template>
              </el-table-column>
              <el-table-column prop="inventoryQty" label="当前库存" width="100">
                <template #default="{ row }">
                  {{ row.inventoryQty !== undefined ? row.inventoryQty : '-' }}
                </template>
              </el-table-column>
              <el-table-column prop="quantity" label="退货数量" width="120">
                <template #default="{ row, $index }">
                  <el-input-number
                    v-model="row.quantity"
                    :min="0.01"
                    :max="Math.min(
                      (row.orderItem?.receivedQty || 0) - (row.orderItem?.returnedQty || 0),
                      row.inventoryQty || 0
                    )"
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
              <el-table-column prop="reason" label="退货原因" width="150">
                <template #default="{ row }">
                  <el-input v-model="row.reason" placeholder="退货原因" size="small" />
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
        <el-button type="primary" :loading="submitLoading" @click="handleSubmitForm">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="viewDialogVisible" title="退货单详情" width="900px">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="退货单号">{{ currentReturn?.returnNo }}</el-descriptions-item>
        <el-descriptions-item label="关联订单">{{ currentReturn?.order?.orderNo || '-' }}</el-descriptions-item>
        <el-descriptions-item label="供应商">{{ currentReturn?.order?.supplier?.name || '-' }}</el-descriptions-item>
        <el-descriptions-item label="出库仓库">{{ currentReturn?.warehouse?.name }}</el-descriptions-item>
        <el-descriptions-item label="退货数量">{{ currentReturn?.totalQty }}</el-descriptions-item>
        <el-descriptions-item label="退货金额">¥{{ currentReturn?.totalAmount?.toFixed(2) }}</el-descriptions-item>
        <el-descriptions-item label="退货原因">{{ currentReturn?.reason || '-' }}</el-descriptions-item>
        <el-descriptions-item label="退货日期">{{ currentReturn?.returnDate ? formatDate(currentReturn.returnDate) : '-' }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="currentReturn?.status === 'completed' ? 'success' : 'warning'">
            {{ currentReturn?.status === 'completed' ? '已完成' : '草稿' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="备注" :span="2">{{ currentReturn?.remark || '-' }}</el-descriptions-item>
      </el-descriptions>

      <el-divider>退货明细</el-divider>
      <el-table :data="currentReturn?.items" border>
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
        <el-table-column prop="quantity" label="退货数量" width="100" />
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
        <el-table-column prop="reason" label="退货原因" show-overflow-tooltip />
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { purchaseReturnApi, type PurchaseReturnForm, type PurchaseReturnItemForm } from '@/api/purchaseReturn'
import { purchaseOrderApi } from '@/api/purchaseOrder'
import { warehouseApi } from '@/api/warehouse'
import { inventoryApi } from '@/api/inventory'

const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)
const viewDialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref<FormInstance>()

const tableData = ref<any[]>([])
const orderList = ref<any[]>([])
const warehouseList = ref<any[]>([])
const currentReturn = ref<any>(null)
const currentEditId = ref<string>('')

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

const form = reactive<PurchaseReturnForm & { items: (PurchaseReturnItemForm & { material?: any; orderItem?: any; inventoryQty?: number; selected?: boolean })[] }>({
  orderId: '',
  warehouseId: '',
  items: [],
  returnDate: '',
  reason: '',
  remark: ''
})

const rules: FormRules = {
  orderId: [{ required: true, message: '请选择采购订单', trigger: 'change' }],
  warehouseId: [{ required: true, message: '请选择出库仓库', trigger: 'change' }]
}

const dialogTitle = computed(() => isEdit.value ? '编辑退货单' : '新建退货单')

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
    const res = await purchaseReturnApi.getList(params)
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
    const res = await purchaseOrderApi.getList({ page: 1, pageSize: 1000, status: 'completed' })
    if (res.success) {
      orderList.value = res.data.list.filter((order: any) => 
        order.items.some((item: any) => item.receivedQty > item.returnedQty)
      )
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
  form.returnDate = formatDate(new Date())
  form.reason = ''
  form.remark = ''
  formRef.value?.resetFields()
}

const handleOrderChange = async (orderId: string) => {
  try {
    const res = await purchaseOrderApi.getById(orderId)
    if (res.success) {
      const order = res.data
      
      let inventoryMap: Record<string, number> = {}
      if (form.warehouseId) {
        const invRes = await inventoryApi.getByWarehouse(form.warehouseId, { page: 1, pageSize: 1000 })
        if (invRes.success) {
          inventoryMap = invRes.data.list.reduce((map: any, inv: any) => {
            map[inv.materialId] = inv.quantity
            return map
          }, {})
        }
      }

      form.items = order.items
        .filter((item: any) => item.receivedQty > item.returnedQty)
        .map((item: any) => ({
          orderItemId: item.id,
          materialId: item.materialId,
          quantity: 0,
          unitPrice: item.unitPrice,
          amount: 0,
          reason: '',
          material: item.material,
          orderItem: item,
          inventoryQty: inventoryMap[item.materialId],
          selected: false
        }))
    }
  } catch (error) {
    console.error('加载订单明细失败:', error)
    ElMessage.error('加载订单明细失败')
  }
}

const handleAdd = () => {
  isEdit.value = false
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row: any) => {
  isEdit.value = true
  currentEditId.value = row.id
  resetForm()
  form.orderId = row.orderId
  form.warehouseId = row.warehouseId
  form.returnDate = row.returnDate ? formatDate(row.returnDate) : formatDate(new Date())
  form.reason = row.reason
  form.remark = row.remark
  form.items = row.items.map((item: any) => ({
    orderItemId: item.orderItemId,
    materialId: item.materialId,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    amount: item.amount,
    reason: item.reason,
    material: item.material,
    orderItem: row.order?.items?.find((oi: any) => oi.id === item.orderItemId),
    inventoryQty: undefined,
    selected: true
  }))
  dialogVisible.value = true
}

const handleView = async (row: any) => {
  try {
    const res = await purchaseReturnApi.getById(row.id)
    if (res.success) {
      currentReturn.value = res.data
      viewDialogVisible.value = true
    }
  } catch (error) {
    console.error('加载退货单详情失败:', error)
    ElMessage.error('加载退货单详情失败')
  }
}

const handleConfirm = (row: any) => {
  ElMessageBox.confirm('确定要确认退货吗？确认后库存将自动扣减。', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await purchaseReturnApi.confirm(row.id)
      if (res.success) {
        ElMessage.success('退货确认成功，库存已扣减')
        loadData()
      }
    } catch (error: any) {
      ElMessage.error(error?.response?.data?.message || '确认退货失败')
    }
  }).catch(() => {})
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该退货单吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await purchaseReturnApi.delete(row.id)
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

const handleSubmitForm = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      const selectedItems = form.items.filter(item => item.selected && item.quantity > 0)
      if (selectedItems.length === 0) {
        ElMessage.warning('请选择要退货的物料并填写退货数量')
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
            reason: item.reason,
            remark: item.remark
          })),
          returnDate: form.returnDate,
          reason: form.reason,
          remark: form.remark
        }
        
        let res
        if (isEdit.value) {
          res = await purchaseReturnApi.delete(currentEditId.value)
          if (!res.success) {
            ElMessage.error('更新失败：无法删除原退货单')
            return
          }
          res = await purchaseReturnApi.create(submitData)
        } else {
          res = await purchaseReturnApi.create(submitData)
        }

        if (res.success) {
          ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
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

.return-items {
  width: 100%;
}
</style>
