// 原型图：16 个人中心页面（患者端）
// 行为依据：功能文档 16（基本信息/病史/孕产情况/草稿箱入口；男性不展示孕产情况入口）
Page({
  data: {
    // TODO: 替换为接口数据（患者姓名、手机号、性别，登录后存入 globalData）
    name: '王女士',
    phoneMask: '138****0000',
    gender: '女', // 男性时隐藏"孕产情况"入口
  },
  goBasicInfo() {
    wx.navigateTo({ url: '/pages/basic-info/basic-info' })
  },
  goMedicalHistory() {
    wx.navigateTo({ url: '/pages/medical-history/medical-history' })
  },
  goPregnancy() {
    wx.navigateTo({ url: '/pages/pregnancy/pregnancy' })
  },
  goDraftBox() {
    wx.navigateTo({ url: '/pages/draft-box/draft-box' })
  },
})
