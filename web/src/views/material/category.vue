<template>
  <div class="page-container">
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>分类树</span>
              <el-button type="primary" link size="small" @click="handleAddRoot">
                <el-icon><Plus /></el-icon>
                新增
              </el-button>
            </div>
          </template>
          <el-tree
            ref="treeRef"
            :data="categoryTree"
            :props="{ label: 'name', children: 'children' }"
            node-key="id"
            highlight-current
            default-expand-all
            @node-click="handleNodeClick"
          >
            <template #default="{ node, data }">
              <span class="tree-node">
                <span>{{ data.name }}</span>
                <span class="tree-node-actions">
                  <el-button type="primary" link size="small" @click.stop="handleAdd(data)">
                    <el-icon><Plus /></el-icon>
                  </el-button>
                  <el-button type="primary" link size="small" @click.stop="handleEdit(data)">
                    <el-icon><Edit /></el-icon>
                  </el-button>
                  <el-button type="danger" link size="small" @click.stop="handleDelete(data)">
                    <el-icon><Delete /></el-icon>
                  </el-button>
                </span>
              </span>
            </template>
          </el-tree>
        </el-card>
      </el-col>
      <el-col :span="18">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>分类列表</span>
              <el-button type="primary" @click="handleAddRoot">
                <el-icon><Plus /></el-icon>
                新增分类
              </el-button>
            </div>
          </template>

          <el-table :data="tableData" v-loading="loading" stripe>
            <el-table-column prop="name" label="分类名称" width="200" />
            <el-table-column prop="code" label="分类编码" width="150" />
            <el-table-column prop="parent.name" label="父级分类" width="150">
              <template #default="{ row }">
                {{ row.parent?.name || '顶级分类' }}
              </template>
            </el-table-column>
            <el-table-column prop="sortOrder" label="排序" width="80" />
            <el-table-column prop="status" label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="row.status ? 'success' : 'danger'">
                  {{ row.status ? '启用' : '禁用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" fixed="right" width="200">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="handleAdd(row)">新增子分类</el-button>
                <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
                <el-button type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px" @close="resetForm">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="分类编码">
          <el-input v-model="form.code" placeholder="请输入分类编码" />
        </el-form-item>
        <el-form-item label="父级分类">
          <el-tree-select
            v-model="form.parentId"
            :data="selectTree"
            :props="{ label: 'name', value: 'id', children: 'children' }"
            placeholder="请选择父级分类"
            clearable
            check-strictly
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sortOrder" :min="0" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio :value="true">启用</el-radio>
            <el-radio :value="false">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { materialCategoryApi, type MaterialCategoryForm } from '@/api/materialCategory'

const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref<FormInstance>()
const treeRef = ref()

const categoryTree = ref<any[]>([])
const tableData = ref<any[]>([])

const form = reactive<MaterialCategoryForm>({
  name: '',
  code: '',
  parentId: null,
  sortOrder: 0,
  status: true
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }]
}

const dialogTitle = computed(() => isEdit.value ? '编辑分类' : '新增分类')

const selectTree = computed(() => {
  const addRootOption = (tree: any[]) => {
    const result = [{ id: null, name: '顶级分类', children: [...tree] }]
    return result
  }
  return addRootOption(categoryTree.value)
})

const flattenTree = (tree: any[], result: any[] = []): any[] => {
  tree.forEach(item => {
    result.push(item)
    if (item.children) {
      flattenTree(item.children, result)
    }
  })
  return result
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await materialCategoryApi.getTree()
    if (res.success) {
      categoryTree.value = res.data
      tableData.value = flattenTree(res.data)
    }
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  form.name = ''
  form.code = ''
  form.parentId = null
  form.sortOrder = 0
  form.status = true
  formRef.value?.resetFields()
}

const handleNodeClick = (data: any) => {
  console.log('选中节点:', data)
}

const handleAddRoot = () => {
  isEdit.value = false
  resetForm()
  form.parentId = null
  dialogVisible.value = true
}

const handleAdd = (parentData: any) => {
  isEdit.value = false
  resetForm()
  form.parentId = parentData.id
  dialogVisible.value = true
}

const handleEdit = (row: any) => {
  isEdit.value = true
  resetForm()
  form.name = row.name
  form.code = row.code
  form.parentId = row.parentId
  form.sortOrder = row.sortOrder
  form.status = row.status
  dialogVisible.value = true
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该分类吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await materialCategoryApi.delete(row.id)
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
            ElMessage.error('未找到分类ID')
            return
          }
          res = await materialCategoryApi.update(id, submitData)
        } else {
          res = await materialCategoryApi.create(submitData)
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

.tree-node {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  padding-right: 8px;
}

.tree-node-actions {
  display: none;
}

.tree-node:hover .tree-node-actions {
  display: inline-block;
}
</style>
