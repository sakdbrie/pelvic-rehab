// 原型图：03 首页（患者端）
Page({
  data: {
    // TODO: 替换为接口数据（登录后患者档案：姓名等）
    patientName: '王女士',
  },
  goUrinationDiary() {
    wx.navigateTo({ url: '/pages/urination-diary/urination-diary' })
  },
  goDefecationDiary() {
    wx.navigateTo({ url: '/pages/defecation-diary/defecation-diary' })
  },
  goHistory() {
    wx.navigateTo({ url: '/pages/history-list/history-list' })
  },
})
