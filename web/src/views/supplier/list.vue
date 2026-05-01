<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>供应商管理</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增供应商
          </el-button>
        </div>
      </template>

      <el-form :inline="true" :model="queryForm" class="search-form">
        <el-form-item label="关键词">
          <el-input
            v-model="queryForm.keyword"
            placeholder="名称/编码/联系人/电话"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryForm.status" placeholder="全部状态" clearable style="width: 120px">
            <el-option label="启用" :value="true" />
            <el-option label="禁用" :value="false" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" v-loading="loading" stripe>
        <el-table-column prop="code" label="供应商编码" width="140" />
        <el-table-column prop="name" label="供应商名称" width="180" />
        <el-table-column prop="contact" label="联系人" width="100" />
        <el-table-column prop="phone" label="联系电话" width="130" />
        <el-table-column prop="email" label="邮箱" width="180" />
        <el-table-column prop="address" label="地址" min-width="200" show-overflow-tooltip />
        <el-table-column prop="rating" label="评分" width="80">
          <template #default="{ row }">
            <el-rate v-model="row.rating" disabled :max="5" show-text />
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status ? 'success' : 'danger'">
              {{ row.status ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="280">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button type="success" link size="small" @click="handleMaterial(row)">供货物料</el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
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

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="800px" @close="resetForm">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="供应商名称" prop="name">
              <el-input v-model="form.name" placeholder="请输入供应商名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="供应商编码">
              <el-input v-model="form.code" placeholder="请输入供应商编码" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="联系人">
              <el-input v-model="form.contact" placeholder="请输入联系人" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系电话">
              <el-input v-model="form.phone" placeholder="请输入联系电话" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="邮箱">
              <el-input v-model="form.email" placeholder="请输入邮箱" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="地址">
              <el-input v-model="form.address" placeholder="请输入地址" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="开户银行">
              <el-input v-model="form.bankName" placeholder="请输入开户银行" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="银行账号">
              <el-input v-model="form.bankAccount" placeholder="请输入银行账号" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="税号">
              <el-input v-model="form.taxNumber" placeholder="请输入税号" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="评分">
              <el-rate v-model="form.rating" :max="5" show-text />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio :value="true">启用</el-radio>
            <el-radio :value="false">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" placeholder="请输入描述" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="materialDialogVisible" title="供货物料管理" width="1000px">
      <el-card>
        <template #header>
          <div class="card-header">
            <span>{{ currentSupplier?.name }} - 供货物料</span>
            <el-button type="primary" size="small" @click="handleAddMaterial">
              <el-icon><Plus /></el-icon>
              添加物料
            </el-button>
          </div>
        </template>

        <el-table :data="supplierMaterials" stripe>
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
          <el-table-column prop="purchasePrice" label="供货单价" width="120">
            <template #default="{ row }">
              <el-input-number
                v-model="row.purchasePrice"
                :min="0"
                :precision="2"
                size="small"
                @change="handleUpdateMaterialPrice(row)"
              />
            </template>
          </el-table-column>
          <el-table-column prop="minOrderQty" label="最小起订量" width="120">
            <template #default="{ row }">
              <el-input-number
                v-model="row.minOrderQty"
                :min="0"
                :precision="0"
                size="small"
                @change="handleUpdateMaterial(row)"
              />
            </template>
          </el-table-column>
          <el-table-column prop="leadTime" label="交货周期(天)" width="120">
            <template #default="{ row }">
              <el-input-number
                v-model="row.leadTime"
                :min="0"
                :precision="0"
                size="small"
                @change="handleUpdateMaterial(row)"
              />
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="80">
            <template #default="{ row }">
              <el-switch v-model="row.status" @change="handleUpdateMaterial(row)" />
            </template>
          </el-table-column>
          <el-table-column label="操作" fixed="right" width="100">
            <template #default="{ row }">
              <el-button type="danger" link size="small" @click="handleDeleteMaterial(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </el-dialog>

    <el-dialog v-model="addMaterialDialogVisible" title="选择物料" width="600px">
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
        <el-button @click="addMaterialDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="addMaterialLoading" @click="handleConfirmAddMaterial">确定添加</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { supplierApi, type SupplierForm, type SupplierMaterialForm } from '@/api/supplier'
import { materialApi } from '@/api/material'

const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)
const materialDialogVisible = ref(false)
const addMaterialDialogVisible = ref(false)
const addMaterialLoading = ref(false)
const isEdit = ref(false)
const formRef = ref<FormInstance>()

const tableData = ref<any[]>([])
const supplierMaterials = ref<any[]>([])
const materialList = ref<any[]>([])
const selectedMaterials = ref<any[]>([])
const currentSupplier = ref<any>(null)
const currentEditId = ref<string>('')

const queryForm = reactive({
  keyword: '',
  status: undefined as boolean | undefined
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

const form = reactive<SupplierForm>({
  name: '',
  code: '',
  contact: '',
  phone: '',
  email: '',
  address: '',
  bankName: '',
  bankAccount: '',
  taxNumber: '',
  rating: 5,
  status: true,
  description: ''
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入供应商名称', trigger: 'blur' }]
}

const dialogTitle = computed(() => isEdit.value ? '编辑供应商' : '新增供应商')

const loadData = async () => {
  loading.value = true
  try {
    const res = await supplierApi.getList({
      page: pagination.page,
      pageSize: pagination.pageSize,
      keyword: queryForm.keyword,
      status: queryForm.status
    })
    if (res.success) {
      tableData.value = res.data.list
      pagination.total = res.data.total
    }
  } finally {
    loading.value = false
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
  queryForm.status = undefined
  pagination.page = 1
  loadData()
}

const resetForm = () => {
  form.name = ''
  form.code = ''
  form.contact = ''
  form.phone = ''
  form.email = ''
  form.address = ''
  form.bankName = ''
  form.bankAccount = ''
  form.taxNumber = ''
  form.rating = 5
  form.status = true
  form.description = ''
  formRef.value?.resetFields()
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
  form.name = row.name
  form.code = row.code
  form.contact = row.contact
  form.phone = row.phone
  form.email = row.email
  form.address = row.address
  form.bankName = row.bankName
  form.bankAccount = row.bankAccount
  form.taxNumber = row.taxNumber
  form.rating = row.rating || 5
  form.status = row.status
  form.description = row.description
  dialogVisible.value = true
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该供应商吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await supplierApi.delete(row.id)
      if (res.success) {
        ElMessage.success('删除成功')
        loadData()
      }
    } catch (error: any) {
      ElMessage.error(error?.response?.data?.message || '删除失败')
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
        
        let res
        if (isEdit.value) {
          res = await supplierApi.update(currentEditId.value, submitData)
        } else {
          res = await supplierApi.create(submitData)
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

const handleMaterial = async (row: any) => {
  currentSupplier.value = row
  materialDialogVisible.value = true
  try {
    const res = await supplierApi.getById(row.id)
    if (res.success) {
      supplierMaterials.value = res.data.supplierMaterials || []
    }
  } catch (error) {
    console.error('加载供应商物料失败:', error)
  }
}

const handleAddMaterial = () => {
  materialQueryForm.keyword = ''
  materialPagination.page = 1
  selectedMaterials.value = []
  loadMaterials()
  addMaterialDialogVisible.value = true
}

const handleMaterialSelectionChange = (selection: any[]) => {
  selectedMaterials.value = selection
}

const handleConfirmAddMaterial = async () => {
  if (selectedMaterials.value.length === 0) {
    ElMessage.warning('请选择要添加的物料')
    return
  }

  addMaterialLoading.value = true
  try {
    for (const material of selectedMaterials.value) {
      const existing = supplierMaterials.value.find(
        (sm: any) => sm.materialId === material.id
      )
      if (existing) {
        continue
      }

      await supplierApi.addMaterial(currentSupplier.value.id, {
        materialId: material.id,
        purchasePrice: material.purchasePrice || 0,
        minOrderQty: 0
      })
    }

    ElMessage.success('添加成功')
    addMaterialDialogVisible.value = false
    
    const res = await supplierApi.getById(currentSupplier.value.id)
    if (res.success) {
      supplierMaterials.value = res.data.supplierMaterials || []
    }
  } catch (error: any) {
    ElMessage.error(error?.response?.data?.message || '添加失败')
  } finally {
    addMaterialLoading.value = false
  }
}

const handleUpdateMaterialPrice = async (row: any) => {
  try {
    await supplierApi.updateMaterial(currentSupplier.value.id, row.materialId, {
      purchasePrice: row.purchasePrice,
      minOrderQty: row.minOrderQty,
      leadTime: row.leadTime,
      status: row.status
    })
    ElMessage.success('更新成功')
  } catch (error) {
    console.error('更新失败:', error)
    ElMessage.error('更新失败')
  }
}

const handleUpdateMaterial = async (row: any) => {
  try {
    await supplierApi.updateMaterial(currentSupplier.value.id, row.materialId, {
      purchasePrice: row.purchasePrice,
      minOrderQty: row.minOrderQty,
      leadTime: row.leadTime,
      status: row.status
    })
  } catch (error) {
    console.error('更新失败:', error)
    ElMessage.error('更新失败')
  }
}

const handleDeleteMaterial = (row: any) => {
  ElMessageBox.confirm('确定要删除该供货物料吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await supplierApi.deleteMaterial(currentSupplier.value.id, row.materialId)
      ElMessage.success('删除成功')
      const res = await supplierApi.getById(currentSupplier.value.id)
      if (res.success) {
        supplierMaterials.value = res.data.supplierMaterials || []
      }
    } catch (error) {
      console.error('删除失败:', error)
      ElMessage.error('删除失败')
    }
  }).catch(() => {})
}

onMounted(() => {
  loadData()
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
</style>
