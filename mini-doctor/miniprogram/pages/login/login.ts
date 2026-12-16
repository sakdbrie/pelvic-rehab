// 原型图：21 登录/注册页（医生端）
// 行为依据：功能文档 21（姓名+科室+医生ID 校验，与后台 doctor 表一致；决策：删除 00 角色选择页相关功能）
import { doctorLogin, wechatLogin } from '../../utils/api'

Page({
  data: {
    name: '',
    department: '',
    doctorId: '',
    logging: false,
  },
  onLoad() {
    // 静默微信登录：已绑定过微信身份的医生直接进工作台（开发方案 3.5）
    this.silentWechatLogin()
  },
  silentWechatLogin() {
    wx.login({
      success: (res) => {
        wechatLogin(res.code)
          .then((resp) => {
            if (resp.needBind) {
              return // 未绑定：停留表单，等用户填写后走 doctorLogin
            }
            // 同一测试 AppID 下，微信身份可能绑定在患者账号上：
            // 非 DOCTOR 角色的账号不能进入工作台，按未绑定处理（停留表单走 doctorLogin）
            if (resp.user && resp.user.roleCode && resp.user.roleCode !== 'DOCTOR') {
              wx.removeStorageSync('token')
              return
            }
            this.afterLogin(resp)
          })
          .catch(() => {
            // 静默登录失败（如未配置 AppID）：停留表单，表单登录仍可用
          })
      },
    })
  },
  afterLogin(resp: { accessToken?: string }) {
    if (resp.accessToken) {
      wx.setStorageSync('token', resp.accessToken)
    }
    // 缓存登录信息：工作台问候语展示（TODO: 后端 workbench/summary 实现后替换）
    wx.setStorageSync('doctorLoginInfo', {
      name: this.data.name,
      department: this.data.department,
      doctorId: this.data.doctorId,
    })
    wx.reLaunch({ url: '/pages/workbench/workbench' })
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
  onLogin() {
    const { name, department, doctorId, logging } = this.data
    if (logging) return
    if (!name || !department || !doctorId) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' })
      return
    }
    this.setData({ logging: true })
    wx.login({
      success: (res) => {
        doctorLogin({ code: res.code, name, department, doctorId })
          .then((resp) => this.afterLogin(resp))
          .catch(() => {}) // request 封装已 toast 后端提示（如"医生信息不存在，请核对后重试"）
          .finally(() => this.setData({ logging: false }))
      },
      fail: () => {
        this.setData({ logging: false })
        wx.showToast({ title: '微信登录失败，请重试', icon: 'none' })
      },
    })
  },
})
