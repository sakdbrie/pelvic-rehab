// 原型图：01 登录/注册页（患者端）
// 行为依据：功能文档 01 + 开发方案 3.5 微信登录（决策：00 角色选择页已删除，本页为入口页）
import { bindBySms, sendSmsCode, wechatLogin, WechatLoginResp } from '../../utils/api'

let countdownTimer: number | null = null

Page({
  data: {
    phone: '',
    smsCode: '',
    countdown: 0, // 验证码倒计时（秒）
    bindToken: '', // 微信身份未绑定时下发的绑定令牌
    logging: false,
  },
  onLoad() {
    this.silentWechatLogin()
  },
  onUnload() {
    if (countdownTimer) clearInterval(countdownTimer)
  },
  /** 静默微信登录：已绑定直接进入（按是否已建档分流），未绑定停留在手机号绑定表单 */
  silentWechatLogin() {
    wx.login({
      success: (res) => {
        wechatLogin(res.code)
          .then((resp) => {
            if (resp.needBind) {
              this.setData({ bindToken: resp.bindToken || '' })
              return
            }
            this.afterLogin(resp)
          })
          .catch(() => {
            // 微信登录失败（如未配置 AppID）：停留在绑定表单；错误已由 request 层 toast
            this.setData({ bindToken: '' })
          })
      },
      fail: () => {
        wx.showToast({ title: '微信登录失败', icon: 'none' })
      },
    })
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
    sendSmsCode(phone)
      .then(() => {
        this.setData({ countdown: 60 })
        countdownTimer = setInterval(() => {
          const next = this.data.countdown - 1
          if (next <= 0 && countdownTimer) clearInterval(countdownTimer)
          this.setData({ countdown: Math.max(next, 0) })
        }, 1000) as unknown as number
        wx.showToast({ title: '验证码已发送', icon: 'none' })
      })
      .catch(() => {
        // 错误已由 request 层统一提示
      })
  },
  onLogin() {
    const { phone, smsCode, bindToken } = this.data
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      wx.showToast({ title: '请输入正确的手机号格式', icon: 'none' })
      return
    }
    if (!smsCode) {
      wx.showToast({ title: '请输入验证码', icon: 'none' })
      return
    }
    if (!bindToken) {
      // 尚未取得绑定令牌（如 AppID 未配置、上次微信登录失败）：重新发起静默登录
      this.silentWechatLogin()
      return
    }
    this.setData({ logging: true })
    bindBySms(phone, smsCode, bindToken)
      .then((resp) => {
        this.afterLogin(resp)
      })
      .catch(() => {
        // 错误已由 request 层统一提示
      })
      .finally(() => {
        this.setData({ logging: false })
      })
  },
  /** 登录成功：存 token，按是否已建档分流（已建档→03 首页；未建档→02 个人信息页） */
  afterLogin(resp: WechatLoginResp) {
    wx.setStorageSync('token', resp.accessToken || '')
    if (resp.hasPatientProfile === true) {
      wx.reLaunch({ url: '/pages/home/home' })
    } else {
      wx.reLaunch({ url: '/pages/personal-info/personal-info' })
    }
  },
})
