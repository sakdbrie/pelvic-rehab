// 原型图：01 登录/注册页（患者端）
// 行为依据：功能文档 01（手机号+验证码登录；患者→02 个人信息页；医生→医生端）
let countdownTimer: number | null = null

Page({
  data: {
    phone: '',
    smsCode: '',
    countdown: 0, // 验证码倒计时（秒）
  },
  onUnload() {
    if (countdownTimer) clearInterval(countdownTimer)
  },
  onPhoneInput(e: any) {
    this.setData({ phone: e.detail.value })
  },
  onCodeInput(e: any) {
    this.setData({ smsCode: e.detail.value })
  },
  onGetCode() {
    const { phone, countdown } = this.data
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      wx.showToast({ title: '请输入正确的手机号格式', icon: 'none' })
      return
    }
    if (countdown > 0) return
    // TODO: 联调后端接口 utils/api.ts sendSmsCode(phone)
    this.setData({ countdown: 60 })
    countdownTimer = setInterval(() => {
      const next = this.data.countdown - 1
      if (next <= 0 && countdownTimer) clearInterval(countdownTimer)
      this.setData({ countdown: Math.max(next, 0) })
    }, 1000) as unknown as number
    wx.showToast({ title: '验证码已发送', icon: 'none' })
  },
  onLogin() {
    const { phone, smsCode } = this.data
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      wx.showToast({ title: '请输入正确的手机号格式', icon: 'none' })
      return
    }
    if (!smsCode) {
      wx.showToast({ title: '请输入验证码', icon: 'none' })
      return
    }
    // TODO: 联调后端接口（开发方案 3.5 微信登录）：验证码登录/绑定 →
    //   已建档患者直接进首页；未建档患者进 02 个人信息页
    // 原型跳转：患者 → 02 个人信息页（#p2）；医生身份 → 医生端小程序（toast 提示）
    wx.reLaunch({ url: '/pages/personal-info/personal-info' })
  },
  onBack() {
    wx.redirectTo({ url: '/pages/role-select/role-select' })
  },
})
