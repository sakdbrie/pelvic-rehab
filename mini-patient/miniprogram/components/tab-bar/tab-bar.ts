// 底部导航栏组件（患者端 6 项，对应功能文档"全局组件：底部导航栏"行）
// 注意：微信原生 tabBar 最多 5 项，6 项因此用自定义组件实现；
// 六个主页面之间用 wx.redirectTo 切换（模拟 tab 效果，不叠加页面栈）。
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
      wx.redirectTo({ url })
    },
  },
})
