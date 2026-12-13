// 原型图：00 角色选择页（通用入口）
Page({
  data: {
    // TODO: 替换为接口数据（无）
  },
  onSelectPatient() {
    wx.redirectTo({ url: '/pages/login/login' })
  },
  onSelectDoctor() {
    // TODO: 医生端为独立小程序（mini-doctor），此处引导用户前往医生端小程序
    wx.showToast({ title: '请使用医生端小程序', icon: 'none' })
  },
})
