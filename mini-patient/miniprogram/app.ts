// app.ts（脚手架）
// TODO: 微信登录态接入（方案文档 3.5 微信登录）：
//   wx.login → code → POST /api/patient/v1/auth/wechat/login → 存 token → 拉取患者档案
App({
  globalData: {
    // TODO: 登录后存放患者档案（患者ID、姓名、性别等），替换页面内 mock 数据
    patient: null,
  },
  onLaunch() {},
})
