<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>采购订单</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新建订单
          </el-button>
        </div>
      </template>

      <el-form :inline="true" :model="queryForm" class="search-form">
        <el-form-item label="关键词">
          <el-input
            v-model="queryForm.keyword"
            placeholder="订单号/供应商名称"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryForm.status" placeholder="全部状态" clearable style="width: 120px">
            <el-option label="草稿" value="draft" />
            <el-option label="待处理" value="pending" />
            <el-option label="已发货" value="shipped" />
            <el-option label="已完成" value="completed" />
            <el-option label="已取消" value="cancelled" />
          </el-select>
        </el-form-item>
        <el-form-item label="供应商">
          <el-select v-model="queryForm.supplierId" placeholder="全部供应商" clearable filterable style="width: 180px">
            <el-option
              v-for="supplier in supplierList"
              :key="supplier.id"
              :label="supplier.name"
              :value="supplier.id"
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
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" v-loading="loading" stripe>
        <el-table-column prop="orderNo" label="订单编号" width="180" />
        <el-table-column prop="supplier.name" label="供应商" width="180">
          <template #default="{ row }">
            {{ row.supplier?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="warehouse.name" label="入库仓库" width="150">
          <template #default="{ row }">
            {{ row.warehouse?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="totalAmount" label="订单金额" width="120">
          <template #default="{ row }">
            ¥{{ row.totalAmount?.toFixed(2) || '0.00' }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="shippingDate" label="发货日期" width="120">
          <template #default="{ row }">
            {{ row.shippingDate ? formatDate(row.shippingDate) : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="estimatedArrivalDate" label="预计到货" width="120">
          <template #default="{ row }">
            {{ row.estimatedArrivalDate ? formatDate(row.estimatedArrivalDate) : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="logisticsCompany" label="物流公司" width="120" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.logisticsCompany || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="280">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleView(row)">查看</el-button>
            <el-button v-if="row.status === 'draft'" type="success" link size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button v-if="row.status === 'draft'" type="warning" link size="small" @click="handleSubmit(row)">提交</el-button>
            <el-button v-if="row.status === 'pending'" type="info" link size="small" @click="handleShip(row)">发货</el-button>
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
            <el-form-item label="供应商" prop="supplierId">
              <el-select
                v-model="form.supplierId"
                placeholder="请选择供应商"
                filterable
                style="width: 100%"
                @change="handleSupplierChange"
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
            <el-form-item label="入库仓库">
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
            <el-form-item label="预计发货日期">
              <el-date-picker
                v-model="form.shippingDate"
                type="date"
                placeholder="请选择发货日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="预计到货日期">
              <el-date-picker
                v-model="form.estimatedArrivalDate"
                type="date"
                placeholder="请选择到货日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="订单明细">
          <div class="order-items">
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
              <el-table-column prop="quantity" label="数量" width="120">
                <template #default="{ row, $index }">
                  <el-input-number
                    v-model="row.quantity"
                    :min="0.01"
                    :precision="4"
                    size="small"
                    style="width: 100%"
                    @change="calculateAmount($index)"
                  />
                </template>
              </el-table-column>
              <el-table-column prop="unitPrice" label="单价" width="120">
                <template #default="{ row, $index }">
                  <el-input-number
                    v-model="row.unitPrice"
                    :min="0"
                    :precision="4"
                    size="small"
                    style="width: 100%"
                    @change="calculateAmount($index)"
                  />
                </template>
              </el-table-column>
              <el-table-column prop="amount" label="金额" width="120">
                <template #default="{ row }">
                  {{ row.amount?.toFixed(2) || '0.00' }}
                </template>
              </el-table-column>
              <el-table-column label="操作" width="80">
                <template #default="{ $index }">
                  <el-button type="danger" link size="small" @click="removeItem($index)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
            <div class="add-item-btn">
              <el-button type="primary" link @click="handleSelectMaterial">
                <el-icon><Plus /></el-icon>
                添加物料
              </el-button>
            </div>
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

    <el-dialog v-model="viewDialogVisible" title="订单详情" width="900px">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="订单编号">{{ currentOrder?.orderNo }}</el-descriptions-item>
        <el-descriptions-item label="供应商">{{ currentOrder?.supplier?.name }}</el-descriptions-item>
        <el-descriptions-item label="入库仓库">{{ currentOrder?.warehouse?.name || '-' }}</el-descriptions-item>
        <el-descriptions-item label="订单状态">
          <el-tag :type="getStatusType(currentOrder?.status)">
            {{ getStatusText(currentOrder?.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="订单金额">¥{{ currentOrder?.totalAmount?.toFixed(2) }}</el-descriptions-item>
        <el-descriptions-item label="发货日期">{{ currentOrder?.shippingDate ? formatDate(currentOrder.shippingDate) : '-' }}</el-descriptions-item>
        <el-descriptions-item label="预计到货">{{ currentOrder?.estimatedArrivalDate ? formatDate(currentOrder.estimatedArrivalDate) : '-' }}</el-descriptions-item>
        <el-descriptions-item label="实际到货">{{ currentOrder?.actualArrivalDate ? formatDate(currentOrder.actualArrivalDate) : '-' }}</el-descriptions-item>
        <el-descriptions-item label="物流公司">{{ currentOrder?.logisticsCompany || '-' }}</el-descriptions-item>
        <el-descriptions-item label="物流单号">{{ currentOrder?.trackingNo || '-' }}</el-descriptions-item>
        <el-descriptions-item label="备注" :span="2">{{ currentOrder?.remark || '-' }}</el-descriptions-item>
      </el-descriptions>

      <el-divider>订单明细</el-divider>
      <el-table :data="currentOrder?.items" border>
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
        <el-table-column prop="quantity" label="订购数量" width="100" />
        <el-table-column prop="receivedQty" label="已入库" width="100" />
        <el-table-column prop="returnedQty" label="已退货" width="100" />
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
      </el-table>

      <template v-if="currentOrder?.receipts && currentOrder.receipts.length > 0">
        <el-divider>入库记录</el-divider>
        <el-table :data="currentOrder.receipts" border>
          <el-table-column prop="receiptNo" label="入库单号" width="180" />
          <el-table-column prop="warehouse.name" label="仓库" width="150">
            <template #default="{ row }">
              {{ row.warehouse?.name || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="totalQty" label="入库数量" width="100" />
          <el-table-column prop="totalAmount" label="入库金额" width="120">
            <template #default="{ row }">
              ¥{{ row.totalAmount?.toFixed(2) }}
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
        </el-table>
      </template>

      <template v-if="currentOrder?.returns && currentOrder.returns.length > 0">
        <el-divider>退货记录</el-divider>
        <el-table :data="currentOrder.returns" border>
          <el-table-column prop="returnNo" label="退货单号" width="180" />
          <el-table-column prop="warehouse.name" label="仓库" width="150">
            <template #default="{ row }">
              {{ row.warehouse?.name || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="totalQty" label="退货数量" width="100" />
          <el-table-column prop="totalAmount" label="退货金额" width="120">
            <template #default="{ row }">
              ¥{{ row.totalAmount?.toFixed(2) }}
            </template>
          </el-table-column>
          <el-table-column prop="reason" label="退货原因" width="200" show-overflow-tooltip />
          <el-table-column prop="status" label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="row.status === 'completed' ? 'success' : 'warning'">
                {{ row.status === 'completed' ? '已完成' : '草稿' }}
              </el-tag>
            </template>
          </el-table-column>
        </el-table>
      </template>
    </el-dialog>

    <el-dialog v-model="shipDialogVisible" title="订单发货" width="500px">
      <el-form ref="shipFormRef" :model="shipForm" label-width="100px">
        <el-form-item label="物流公司">
          <el-input v-model="shipForm.logisticsCompany" placeholder="请输入物流公司" />
        </el-form-item>
        <el-form-item label="物流单号">
          <el-input v-model="shipForm.trackingNo" placeholder="请输入物流单号" />
        </el-form-item>
        <el-form-item label="发货日期">
          <el-date-picker
            v-model="shipForm.shippingDate"
            type="date"
            placeholder="请选择发货日期"
            value-format="YYYY-MM-DD"
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="shipDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="shipLoading" @click="handleConfirmShip">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="materialDialogVisible" title="选择物料" width="800px">
      <el-form :inline="true" :model="materialQueryForm" class="search-form">
        <el-form-item label="关键词">
          <el-input
            v-model="materialQueryForm.keyword"
            placeholder="名称/编码/规格"
            clearable
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadMaterials">搜索</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="materialList" @selection-change="handleMaterialSelectionChange" stripe>
        <el-table-column type="selection" width="50" />
        <el-table-column prop="code" label="物料编码" width="120" />
        <el-table-column prop="name" label="物料名称" width="180" />
        <el-table-column prop="spec" label="规格型号" width="120" />
        <el-table-column prop="unit" label="单位" width="80" />
        <el-table-column prop="purchasePrice" label="参考采购价" width="120">
          <template #default="{ row }">
            {{ row.purchasePrice !== null && row.purchasePrice !== undefined ? `¥${row.purchasePrice}` : '-' }}
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="materialPagination.page"
        v-model:page-size="materialPagination.pageSize"
        :page-sizes="[10, 20, 50]"
        :total="materialPagination.total"
        layout="total, sizes, prev, pager, next"
        @size-change="loadMaterials"
        @current-change="loadMaterials"
        style="margin-top: 20px; justify-content: flex-end"
      />

      <template #footer>
        <el-button @click="materialDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleConfirmSelectMaterial">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed, watch } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { purchaseOrderApi, type PurchaseOrderForm, type PurchaseOrderItemForm } from '@/api/purchaseOrder'
import { supplierApi } from '@/api/supplier'
import { warehouseApi } from '@/api/warehouse'
import { materialApi } from '@/api/material'

const loading = ref(false)
const submitLoading = ref(false)
const shipLoading = ref(false)
const dialogVisible = ref(false)
const viewDialogVisible = ref(false)
const shipDialogVisible = ref(false)
const materialDialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref<FormInstance>()
const shipFormRef = ref<FormInstance>()

const tableData = ref<any[]>([])
const supplierList = ref<any[]>([])
const warehouseList = ref<any[]>([])
const materialList = ref<any[]>([])
const selectedMaterials = ref<any[]>([])
const currentOrder = ref<any>(null)
const currentEditId = ref<string>('')
const dateRange = ref<[string, string] | null>(null)

const queryForm = reactive({
  keyword: '',
  status: '',
  supplierId: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const materialQueryForm = reactive({
  keyword: ''
})

const materialPagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const form = reactive<PurchaseOrderForm & { items: (PurchaseOrderItemForm & { material?: any })[] }>({
  supplierId: '',
  warehouseId: undefined,
  items: [],
  shippingDate: undefined,
  estimatedArrivalDate: undefined,
  logisticsCompany: '',
  trackingNo: '',
  remark: '',
  status: 'draft'
})

const shipForm = reactive({
  logisticsCompany: '',
  trackingNo: '',
  shippingDate: ''
})

const rules: FormRules = {
  supplierId: [{ required: true, message: '请选择供应商', trigger: 'change' }]
}

const dialogTitle = computed(() => isEdit.value ? '编辑订单' : '新建订单')

const getStatusType = (status: string) => {
  const types: Record<string, string> = {
    draft: 'info',
    pending: 'warning',
    shipped: 'primary',
    completed: 'success',
    cancelled: 'danger'
  }
  return types[status] || 'info'
}

const getStatusText = (status: string) => {
  const texts: Record<string, string> = {
    draft: '草稿',
    pending: '待处理',
    shipped: '已发货',
    completed: '已完成',
    cancelled: '已取消'
  }
  return texts[status] || status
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
      supplierId: queryForm.supplierId || undefined
    }
    if (dateRange.value) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }
    const res = await purchaseOrderApi.getList(params)
    if (res.success) {
      tableData.value = res.data.list
      pagination.total = res.data.total
    }
  } finally {
    loading.value = false
  }
}

const loadSuppliers = async () => {
  try {
    const res = await supplierApi.getList({ page: 1, pageSize: 1000 })
    if (res.success) {
      supplierList.value = res.data.list
    }
  } catch (error) {
    console.error('加载供应商列表失败:', error)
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

const loadMaterials = async () => {
  try {
    const res = await materialApi.getList({
      page: materialPagination.page,
      pageSize: materialPagination.pageSize,
      keyword: materialQueryForm.keyword
    })
    if (res.success) {
      materialList.value = res.data.list
      materialPagination.total = res.data.total
    }
  } catch (error) {
    console.error('加载物料列表失败:', error)
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleReset = () => {
  queryForm.keyword = ''
  queryForm.status = ''
  queryForm.supplierId = ''
  dateRange.value = null
  pagination.page = 1
  loadData()
}

const resetForm = () => {
  form.supplierId = ''
  form.warehouseId = undefined
  form.items = []
  form.shippingDate = undefined
  form.estimatedArrivalDate = undefined
  form.logisticsCompany = ''
  form.trackingNo = ''
  form.remark = ''
  formRef.value?.resetFields()
}

const handleSupplierChange = () => {
  form.items = []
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
  form.supplierId = row.supplierId
  form.warehouseId = row.warehouseId
  form.shippingDate = row.shippingDate ? formatDate(row.shippingDate) : undefined
  form.estimatedArrivalDate = row.estimatedArrivalDate ? formatDate(row.estimatedArrivalDate) : undefined
  form.logisticsCompany = row.logisticsCompany
  form.trackingNo = row.trackingNo
  form.remark = row.remark
  form.items = row.items.map((item: any) => ({
    materialId: item.materialId,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    amount: item.amount,
    material: item.material
  }))
  dialogVisible.value = true
}

const handleView = async (row: any) => {
  try {
    const res = await purchaseOrderApi.getById(row.id)
    if (res.success) {
      currentOrder.value = res.data
      viewDialogVisible.value = true
    }
  } catch (error) {
    console.error('加载订单详情失败:', error)
    ElMessage.error('加载订单详情失败')
  }
}

const handleSubmit = (row: any) => {
  ElMessageBox.confirm('确定要提交该订单吗？提交后将进入待处理状态。', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await purchaseOrderApi.submit(row.id)
      if (res.success) {
        ElMessage.success('提交成功')
        loadData()
      }
    } catch (error: any) {
      ElMessage.error(error?.response?.data?.message || '提交失败')
    }
  }).catch(() => {})
}

const handleShip = (row: any) => {
  currentEditId.value = row.id
  shipForm.logisticsCompany = row.logisticsCompany || ''
  shipForm.trackingNo = row.trackingNo || ''
  shipForm.shippingDate = row.shippingDate ? formatDate(row.shippingDate) : formatDate(new Date())
  shipDialogVisible.value = true
}

const handleConfirmShip = async () => {
  shipLoading.value = true
  try {
    const res = await purchaseOrderApi.ship(currentEditId.value, {
      logisticsCompany: shipForm.logisticsCompany,
      trackingNo: shipForm.trackingNo,
      shippingDate: shipForm.shippingDate
    })
    if (res.success) {
      ElMessage.success('发货成功')
      shipDialogVisible.value = false
      loadData()
    }
  } catch (error: any) {
    ElMessage.error(error?.response?.data?.message || '发货失败')
  } finally {
    shipLoading.value = false
  }
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该订单吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await purchaseOrderApi.delete(row.id)
      if (res.success) {
        ElMessage.success('删除成功')
        loadData()
      }
    } catch (error: any) {
      ElMessage.error(error?.response?.data?.message || '删除失败')
    }
  }).catch(() => {})
}

const handleSubmitForm = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      if (form.items.length === 0) {
        ElMessage.warning('请添加订单明细')
        return
      }

      submitLoading.value = true
      try {
        const submitData: any = {
          supplierId: form.supplierId,
          warehouseId: form.warehouseId,
          items: form.items.map(item => ({
            materialId: item.materialId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            remark: item.remark
          })),
          shippingDate: form.shippingDate,
          estimatedArrivalDate: form.estimatedArrivalDate,
          logisticsCompany: form.logisticsCompany,
          trackingNo: form.trackingNo,
          remark: form.remark
        }
        
        let res
        if (isEdit.value) {
          res = await purchaseOrderApi.update(currentEditId.value, submitData)
        } else {
          res = await purchaseOrderApi.create(submitData)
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

const calculateAmount = (index: number) => {
  const item = form.items[index]
  if (item.quantity && item.unitPrice) {
    item.amount = item.quantity * item.unitPrice
  }
}

const removeItem = (index: number) => {
  form.items.splice(index, 1)
}

const handleSelectMaterial = () => {
  materialQueryForm.keyword = ''
  materialPagination.page = 1
  selectedMaterials.value = []
  loadMaterials()
  materialDialogVisible.value = true
}

const handleMaterialSelectionChange = (selection: any[]) => {
  selectedMaterials.value = selection
}

const handleConfirmSelectMaterial = () => {
  if (selectedMaterials.value.length === 0) {
    ElMessage.warning('请选择要添加的物料')
    return
  }

  for (const material of selectedMaterials.value) {
    const existing = form.items.find(
      (item: any) => item.materialId === material.id
    )
    if (existing) {
      continue
    }

    form.items.push({
      materialId: material.id,
      quantity: 1,
      unitPrice: material.purchasePrice || 0,
      amount: material.purchasePrice || 0,
      material: material
    })
  }

  materialDialogVisible.value = false
}

onMounted(() => {
  loadData()
  loadSuppliers()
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

.order-items {
  width: 100%;
}

.add-item-btn {
  margin-top: 10px;
  text-align: right;
}
</style>
