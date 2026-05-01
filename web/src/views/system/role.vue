<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>角色管理</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增角色
          </el-button>
        </div>
      </template>

      <el-table :data="tableData" v-loading="loading" stripe>
        <el-table-column prop="name" label="角色名称" width="150" />
        <el-table-column prop="code" label="角色编码" width="150" />
        <el-table-column prop="description" label="描述" />
        <el-table-column prop="userCount" label="用户数量" width="100" />
        <el-table-column prop="createdAt" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="250">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button type="primary" link size="small" @click="handlePermission(row)">权限配置</el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)" :disabled="row.code === 'admin'">删除</el-button>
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

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px" @close="resetForm">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="角色名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入角色名称" />
        </el-form-item>
        <el-form-item label="角色编码" prop="code">
          <el-input v-model="form.code" placeholder="请输入角色编码" :disabled="isEdit" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" placeholder="请输入描述" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="permissionDialogVisible" title="权限配置" width="600px">
      <el-tree
        ref="treeRef"
        :data="permissionTree"
        :props="{ label: 'name', children: 'children' }"
        show-checkbox
        node-key="code"
        default-expand-all
      />
      <template #footer>
        <el-button @click="permissionDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="permissionLoading" @click="handleSavePermission">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { roleApi, type RoleForm } from '@/api/role'

const loading = ref(false)
const submitLoading = ref(false)
const permissionLoading = ref(false)
const dialogVisible = ref(false)
const permissionDialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref<FormInstance>()
const treeRef = ref()

const tableData = ref<any[]>([])
const permissionTree = ref<any[]>([])
const currentRoleId = ref('')

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const form = reactive<RoleForm>({
  name: '',
  code: '',
  description: '',
  permissions: []
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入角色编码', trigger: 'blur' }]
}

const dialogTitle = computed(() => isEdit.value ? '编辑角色' : '新增角色')

const formatDate = (date: string) => {
  return new Date(date).toLocaleString()
}

const buildPermissionTree = (permissions: any[]) => {
  const map: Record<string, any> = {}
  const tree: any[] = []

  const groups: Record<string, string> = {
    'dashboard': '仪表盘',
    'material': '物料管理',
    'user': '用户管理',
    'role': '角色管理',
    'store': '门店管理',
    'warehouse': '仓库管理',
    'print-template': '打印模板'
  }

  permissions.forEach(p => {
    const groupKey = p.code.split(':')[0]
    const groupName = groups[groupKey] || groupKey

    if (!map[groupKey]) {
      map[groupKey] = {
        code: groupKey,
        name: groupName,
        children: []
      }
      tree.push(map[groupKey])
    }
    map[groupKey].children.push(p)
  })

  return tree
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await roleApi.getList({
      page: pagination.page,
      pageSize: pagination.pageSize
    })
    if (res.success) {
      tableData.value = res.data.list
      pagination.total = res.data.total
    }
  } finally {
    loading.value = false
  }
}

const loadPermissions = async () => {
  try {
    const res = await roleApi.getPermissions()
    if (res.success) {
      permissionTree.value = buildPermissionTree(res.data)
    }
  } catch (error) {
    console.error('加载权限列表失败:', error)
  }
}

const resetForm = () => {
  form.name = ''
  form.code = ''
  form.description = ''
  form.permissions = []
  formRef.value?.resetFields()
}

const handleAdd = () => {
  isEdit.value = false
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row: any) => {
  isEdit.value = true
  resetForm()
  form.name = row.name
  form.code = row.code
  form.description = row.description
  dialogVisible.value = true
}

const handlePermission = (row: any) => {
  currentRoleId.value = row.id
  const checkedKeys = row.permissions || []
  treeRef.value?.setCheckedKeys(checkedKeys)
  permissionDialogVisible.value = true
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该角色吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await roleApi.delete(row.id)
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
        let res
        if (isEdit.value) {
          const id = tableData.value.find(item => item.code === form.code)?.id
          if (!id) {
            ElMessage.error('未找到角色ID')
            return
          }
          res = await roleApi.update(id, form)
        } else {
          res = await roleApi.create(form)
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

const handleSavePermission = async () => {
  const checkedKeys = treeRef.value?.getCheckedKeys() || []
  permissionLoading.value = true
  try {
    const res = await roleApi.update(currentRoleId.value, {
      permissions: checkedKeys
    })
    if (res.success) {
      ElMessage.success('权限配置成功')
      permissionDialogVisible.value = false
      loadData()
    }
  } finally {
    permissionLoading.value = false
  }
}

onMounted(() => {
  loadData()
  loadPermissions()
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
</style>
