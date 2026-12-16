// 底部导航栏组件（患者端 6 项，对应功能文档"全局组件：底部导航栏"行）
// 注意：微信原生 tabBar 最多 5 项，6 项因此用自定义组件实现；
// 六个主页面之间用 wx.reLaunch 切换（清空页面栈，模拟原生 tab 效果）。
// 修复记录：原用 wx.redirectTo 只替换栈顶——测试中从二级页直接切 tab 时
// 被钻入的页面会留在栈底，长时间操作后栈满 10 层，之后所有 wx.navigateTo
// 静默失败（表现为 10→11、12→13/14、16→17/18/19/20 点击无法跳转）。
// TODO: 图标为 emoji 占位，后续替换为设计图标资源
const TABS = [
  { key: 'home', name: '首页', icon: '🏠', url: '/pages/home/home' },
  { key: 'assessment', name: '自评表', icon: '📝', url: '/pages/assessment-list/assessment-list' },
  { key: 'training', name: '训练', icon: '🏋️', url: '/pages/training-checkin/training-checkin' },
  { key: 'appointment', name: '预约', icon: '📅', url: '/pages/appointment/appointment' },
  { key: 'messages', name: '消息', icon: '🔔', url: '/pages/messages/messages' },
  { key: 'mine', name: '个人', icon: '👤', url: '/pages/mine/mine' },
]

Component({
  properties: {
    // 当前页面 key：home / assessment / training / appointment / messages / mine
    active: { type: String, value: 'home' },
  },
  data: { tabs: TABS },
  methods: {
    onTap(e: WechatMiniprogram.TouchEvent) {
      const { key, url } = e.currentTarget.dataset
      if (key === this.data.active) return
      // TODO: 后续若改为原生 tabBar（需合并为 5 项）则改用 wx.switchTab
      wx.reLaunch({ url })
    },
  },
})
