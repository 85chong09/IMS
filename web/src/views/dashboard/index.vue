<template>
  <div class="dashboard-container">
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #409eff;">
              <el-icon><Goods /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.materials }}</div>
              <div class="stat-label">物料总数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #67c23a;">
              <el-icon><User /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.users }}</div>
              <div class="stat-label">员工数量</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #e6a23c;">
              <el-icon><OfficeBuilding /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.stores }}</div>
              <div class="stat-label">门店数量</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #f56c6c;">
              <el-icon><Warehouse /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.warehouses }}</div>
              <div class="stat-label">仓库数量</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="12">
        <el-card>
          <template #header>
            <span>快捷入口</span>
          </template>
          <div class="quick-actions">
            <router-link to="/material/list" class="action-item">
              <el-icon :size="36" color="#409eff"><Goods /></el-icon>
              <span>物料档案</span>
            </router-link>
            <router-link to="/system/user" class="action-item">
              <el-icon :size="36" color="#67c23a"><User /></el-icon>
              <span>用户管理</span>
            </router-link>
            <router-link to="/store/list" class="action-item">
              <el-icon :size="36" color="#e6a23c"><OfficeBuilding /></el-icon>
              <span>门店管理</span>
            </router-link>
            <router-link to="/warehouse/list" class="action-item">
              <el-icon :size="36" color="#f56c6c"><Warehouse /></el-icon>
              <span>仓库管理</span>
            </router-link>
          </div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header>
            <span>系统信息</span>
          </template>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="系统名称">进销存管理系统</el-descriptions-item>
            <el-descriptions-item label="当前用户">{{ userInfo?.name || '-' }}</el-descriptions-item>
            <el-descriptions-item label="用户角色">{{ userInfo?.role?.name || '-' }}</el-descriptions-item>
            <el-descriptions-item label="所属门店">{{ userStore || '-' }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useUserStore } from '@/store/user'
import { materialApi } from '@/api/material'
import { userApi } from '@/api/user'
import { storeApi } from '@/api/store'
import { warehouseApi } from '@/api/warehouse'

const userStore = useUserStore()

const stats = ref({
  materials: 0,
  users: 0,
  stores: 0,
  warehouses: 0
})

const userInfo = computed(() => userStore.userInfo)
const userStoreName = computed(() => {
  return '-'
})

const loadStats = async () => {
  try {
    const [materialRes, userRes, storeRes, warehouseRes] = await Promise.all([
      materialApi.getList({ page: 1, pageSize: 1 }),
      userApi.getList({ page: 1, pageSize: 1 }),
      storeApi.getList({ page: 1, pageSize: 1 }),
      warehouseApi.getList({ page: 1, pageSize: 1 })
    ])

    stats.value.materials = materialRes.data?.total || 0
    stats.value.users = userRes.data?.total || 0
    stats.value.stores = storeRes.data?.total || 0
    stats.value.warehouses = warehouseRes.data?.total || 0
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

loadStats()
</script>

<style scoped>
.stat-card {
  cursor: pointer;
  transition: transform 0.3s;
}

.stat-card:hover {
  transform: translateY(-5px);
}

.stat-content {
  display: flex;
  align-items: center;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 28px;
}

.stat-info {
  margin-left: 16px;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 4px;
}

.quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
}

.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  text-decoration: none;
  color: #303133;
}

.action-item:hover {
  background: #f5f7fa;
}

.action-item span {
  margin-top: 8px;
  font-size: 14px;
}
</style>
