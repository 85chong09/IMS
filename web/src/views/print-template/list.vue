<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>打印模板</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增模板
          </el-button>
        </div>
      </template>

      <el-form :inline="true" :model="queryForm" class="search-form">
        <el-form-item label="模板类型">
          <el-select v-model="queryForm.type" placeholder="请选择类型" clearable style="width: 150px;">
            <el-option label="进货单" value="purchase" />
            <el-option label="销售单" value="sale" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" v-loading="loading" stripe>
        <el-table-column prop="name" label="模板名称" width="200" />
        <el-table-column prop="type" label="模板类型" width="120">
          <template #default="{ row }">
            <el-tag :type="row.type === 'purchase' ? 'primary' : 'success'">
              {{ row.type === 'purchase' ? '进货单' : '销售单' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="isDefault" label="默认模板" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.isDefault" type="success">是</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="250">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handlePreview(row)">预览</el-button>
            <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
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
            <el-form-item label="模板名称" prop="name">
              <el-input v-model="form.name" placeholder="请输入模板名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="模板类型" prop="type">
              <el-select v-model="form.type" placeholder="请选择类型" style="width: 100%;">
                <el-option label="进货单" value="purchase" />
                <el-option label="销售单" value="sale" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="设为默认">
          <el-switch v-model="form.isDefault" />
        </el-form-item>
        <el-form-item label="模板内容" prop="content">
          <el-input
            v-model="form.content"
            type="textarea"
            placeholder="请输入HTML模板内容"
            :rows="15"
            style="font-family: 'Courier New', monospace;"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handlePreviewCurrent">预览</el-button>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="previewDialogVisible" title="模板预览" width="900px">
      <iframe
        ref="previewFrame"
        style="width: 100%; height: 600px; border: 1px solid #ddd;"
      />
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { printTemplateApi, type PrintTemplateForm } from '@/api/printTemplate'

const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)
const previewDialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref<FormInstance>()
const previewFrame = ref()

const tableData = ref<any[]>([])

const queryForm = reactive({
  type: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const form = reactive<PrintTemplateForm>({
  name: '',
  type: 'purchase',
  content: '',
  isDefault: false
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入模板名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择模板类型', trigger: 'change' }],
  content: [{ required: true, message: '请输入模板内容', trigger: 'blur' }]
}

const dialogTitle = computed(() => isEdit.value ? '编辑模板' : '新增模板')

const sampleData = {
  logo: '',
  companyName: 'XX贸易有限公司',
  supplier: 'XX供应商',
  customer: 'XX客户',
  orderNo: 'PO20260501001',
  warehouse: '主仓库',
  date: '2026-05-01',
  operator: '张三',
  remark: '无',
  items: [
    { index: 1, name: '商品A', spec: '规格1', unit: '件', quantity: 10, price: 100, amount: 1000 },
    { index: 2, name: '商品B', spec: '规格2', unit: '台', quantity: 5, price: 200, amount: 1000 },
    { index: 3, name: '商品C', spec: '规格3', unit: '个', quantity: 20, price: 50, amount: 1000 }
  ],
  totalAmount: '¥3,000.00',
  totalAmountCN: '叁仟元整'
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleString()
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await printTemplateApi.getList({
      page: pagination.page,
      pageSize: pagination.pageSize,
      type: queryForm.type || undefined
    })
    if (res.success) {
      tableData.value = res.data.list
      pagination.total = res.data.total
    }
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const handleReset = () => {
  queryForm.type = ''
  pagination.page = 1
  loadData()
}

const resetForm = () => {
  form.name = ''
  form.type = 'purchase'
  form.content = ''
  form.isDefault = false
  formRef.value?.resetFields()
}

const renderTemplate = (template: string, data: any) => {
  let result = template
  for (const key in data) {
    if (key === 'items') continue
    result = result.replace(new RegExp(`{{${key}}}`, 'g'), data[key])
  }
  
  if (result.includes('{{#items}}')) {
    const itemsMatch = result.match(/\{\{#items\}\}([\s\S]*?)\{\{\/items\}\}/)
    if (itemsMatch) {
      const itemsTemplate = itemsMatch[1]
      let itemsHtml = ''
      data.items.forEach((item: any) => {
        let itemHtml = itemsTemplate
        for (const key in item) {
          itemHtml = itemHtml.replace(new RegExp(`{{${key}}}`, 'g'), item[key])
        }
        itemsHtml += itemHtml
      })
      result = result.replace(itemsMatch[0], itemsHtml)
    }
  }
  
  return result
}

const handleAdd = () => {
  isEdit.value = false
  resetForm()
  form.content = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Microsoft YaHei', sans-serif; padding: 20px; }
    .header { text-align: center; margin-bottom: 20px; }
    .title { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    .info-table { width: 100%; margin-bottom: 20px; border-collapse: collapse; }
    .info-table td { padding: 5px 10px; border: 1px solid #ddd; }
    .info-table .label { background: #f5f5f5; width: 100px; }
    .goods-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    .goods-table th, .goods-table td { border: 1px solid #ddd; padding: 8px; text-align: center; }
    .goods-table th { background: #f5f5f5; }
  </style>
</head>
<body>
  <div class="header">
    <div class="title">{{companyName}}</div>
    <div>{{type === 'purchase' ? '进货单' : '销售单'}}</div>
  </div>
  <table class="info-table">
    <tr>
      <td class="label">单据编号</td>
      <td>{{orderNo}}</td>
      <td class="label">日期</td>
      <td>{{date}}</td>
    </tr>
  </table>
  <table class="goods-table">
    <thead>
      <tr>
        <th>序号</th>
        <th>商品名称</th>
        <th>规格</th>
        <th>单位</th>
        <th>数量</th>
        <th>单价</th>
        <th>金额</th>
      </tr>
    </thead>
    <tbody>
      {{#items}}
      <tr>
        <td>{{index}}</td>
        <td>{{name}}</td>
        <td>{{spec}}</td>
        <td>{{unit}}</td>
        <td>{{quantity}}</td>
        <td>{{price}}</td>
        <td>{{amount}}</td>
      </tr>
      {{/items}}
    </tbody>
  </table>
  <div style="text-align: right;">合计：{{totalAmount}}</div>
</body>
</html>`
  dialogVisible.value = true
}

const handleEdit = (row: any) => {
  isEdit.value = true
  resetForm()
  form.name = row.name
  form.type = row.type
  form.content = row.content
  form.isDefault = row.isDefault
  dialogVisible.value = true
}

const handlePreview = (row: any) => {
  if (previewFrame.value) {
    const iframe = previewFrame.value as HTMLIFrameElement
    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (doc) {
      doc.open()
      doc.write(renderTemplate(row.content, sampleData))
      doc.close()
    }
  }
  previewDialogVisible.value = true
}

const handlePreviewCurrent = () => {
  if (previewFrame.value) {
    const iframe = previewFrame.value as HTMLIFrameElement
    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (doc) {
      doc.open()
      doc.write(renderTemplate(form.content || '', sampleData))
      doc.close()
    }
  }
  previewDialogVisible.value = true
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该模板吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await printTemplateApi.delete(row.id)
      if (res.success) {
        ElMessage.success('删除成功')
        loadData()
      }
    } catch (error) {
      console.error('删除失败:', error)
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
          const id = tableData.value.find(item => item.name === form.name)?.id
          if (!id) {
            ElMessage.error('未找到模板ID')
            return
          }
          res = await printTemplateApi.update(id, submitData)
        } else {
          res = await printTemplateApi.create(submitData)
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
