// 原型图：21 登录/注册页（医生端）
// TODO: 联调后端接口 utils/api.ts doctorLogin（姓名+科室+医生ID 校验，与后台 doctor 表一致）
// mock 医生数据（仅演示校验逻辑）：
// TODO: 替换为接口数据
const MOCK_DOCTOR = { name: '刘医生', department: '康复医学科', doctorId: 'D002' }

Page({
  data: {
    name: '',
    department: '',
    doctorId: '',
  },
  onNameInput(e: any) {
    this.setData({ name: e.detail.value })
  },
  onDeptInput(e: any) {
    this.setData({ department: e.detail.value })
  },
  onIdInput(e: any) {
    this.setData({ doctorId: e.detail.value })
  },
  onBack() {
    // TODO: 原型返回【00 角色选择页（通用入口）】，该页在患者端小程序；医生端为入口页，暂无上一页
    wx.showToast({ title: '请打开通用入口选择身份', icon: 'none' })
  },
  onLogin() {
    const { name, department, doctorId } = this.data
    if (!name || !department || !doctorId) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' })
      return
    }
    // TODO: 联调 doctorLogin，校验失败时提示（功能文档 21：校验与后台数据库相符，失败弹提示）
    if (name !== MOCK_DOCTOR.name || department !== MOCK_DOCTOR.department || doctorId !== MOCK_DOCTOR.doctorId) {
      wx.showToast({ title: '医生信息不存在，请核对后重试', icon: 'none' })
      return
    }
    // TODO: 登录成功后存储医生档案与 token（app.globalData.doctor / 本地缓存）
    wx.reLaunch({ url: '/pages/workbench/workbench' })
  },
})
