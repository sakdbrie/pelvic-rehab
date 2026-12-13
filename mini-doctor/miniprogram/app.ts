// app.ts（脚手架）
// TODO: 医生登录接入（开发方案 3.5 微信登录 + 21 页医生信息校验）：
//   医生账号由网页后台创建（/api/admin/v1/doctor），小程序登录后绑定 DOCTOR 角色
App({
  globalData: {
    // TODO: 登录后存放医生档案（医生ID、姓名、科室等），替换页面内 mock 数据
    doctor: null,
  },
  onLaunch() {},
})
