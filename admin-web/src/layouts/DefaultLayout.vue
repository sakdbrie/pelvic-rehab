<template>
  <!-- 布局：原型各页共用左侧导航（.side）+ 主内容区（.main/topbar） -->
  <el-container class="layout">
    <el-aside width="200px" class="side">
      <div class="logo">康复管理后台</div>
      <el-menu
        :default-active="activeMenu"
        router
        class="side-menu"
        background-color="#111827"
        text-color="#D1D5DB"
        active-text-color="#1E9E8F"
      >
        <el-menu-item index="/user">用户管理</el-menu-item>
        <el-menu-item index="/dashboard">数据总览</el-menu-item>
        <el-menu-item index="/reports">报表总览</el-menu-item>
        <el-menu-item index="/profile">个人主页</el-menu-item>
      </el-menu>
      <!-- 全局组件（左侧导航栏）：退出登录固定在导航栏底部（功能文档"全局组件"行） -->
      <div class="side-footer">
        <el-button class="logout-btn" text @click="onLogout">退出登录</el-button>
      </div>
    </el-aside>

    <el-container>
      <el-header class="topbar" height="48px">
        <span>{{ route.meta.title }}</span>
      </el-header>
      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { logout } from '@/api/auth'
import { setToken } from '@/utils/auth'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

/** 侧边栏高亮：按路由前缀归一到四个一级菜单 */
const activeMenu = computed(() => {
  const p = route.path
  if (p.startsWith('/user')) return '/user'
  if (p.startsWith('/dashboard')) return '/dashboard'
  if (p.startsWith('/reports')) return '/reports'
  if (p.startsWith('/profile')) return '/profile'
  return p
})

/** 全局退出登录（导航栏底部固定入口）：确认 → 调后端撤销会话 → 清空本地登录信息 → 回登录页 */
async function onLogout() {
  await ElMessageBox.confirm('是否确认退出登录？', '提示', { type: 'warning' })
  try {
    await logout()
  } catch {
    /* 接口失败也继续本地登出 */
  }
  setToken(null)
  userStore.setUserInfo(null)
  router.push('/login')
}
</script>

<style scoped>
.layout {
  height: 100%;
}
.side {
  background: #111827;
  display: flex;
  flex-direction: column;
}
.logo {
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 700;
  font-size: 15px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.side-menu {
  border-right: none;
  flex: 1;
}
.side-footer {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding: 8px;
}
.side-footer .logout-btn {
  width: 100%;
  color: #d1d5db;
}
.side-footer .logout-btn:hover {
  color: #f87171;
}
.side-menu .el-menu-item {
  height: 44px;
  line-height: 44px;
}
.side-menu .el-menu-item.is-active {
  background: rgba(30, 158, 143, 0.12);
}
.topbar {
  background: #fff;
  border-bottom: 1px solid #edeff2;
  display: flex;
  align-items: center;
  font-size: 15px;
  font-weight: 600;
}
.main {
  background: #e9ebee;
  padding: 12px;
}
</style>
