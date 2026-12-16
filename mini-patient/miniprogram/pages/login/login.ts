// 原型图：01 登录/注册页（患者端）
// 行为依据：功能文档 01 + 开发方案 3.5 微信登录
// （决策：00 角色选择页已删除；01-01 按功能文档备注改为显式"微信登录"按钮，不做静默自动登录）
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
  onUnload() {
    if (countdownTimer) clearInterval(countdownTimer)
  },
  onPhoneInput(e: any) {
    this.setData({ phone: e.detail.value })
  },
  onCodeInput(e: any) {
    this.setData({ smsCode: e.detail.value })
  },
  /** 01-01 微信登录按钮：按当前微信身份登录（已绑定直接进入；未绑定提示走验证码绑定） */
  onWechatLogin() {
    if (this.data.logging) return
    this.setData({ logging: true })
    wx.login({
      success: (res) => {
        wechatLogin(res.code)
          .then((resp) => {
            if (resp.needBind) {
              this.setData({ bindToken: resp.bindToken || '' })
              wx.showToast({ title: '首次使用请通过验证码绑定手机号', icon: 'none' })
              return
            }
            this.afterLogin(resp)
          })
          .catch(() => {
            // 错误已由 request 层统一提示
          })
          .finally(() => {
            this.setData({ logging: false })
          })
      },
      fail: () => {
        this.setData({ logging: false })
        wx.showToast({ title: '微信登录失败', icon: 'none' })
      },
    })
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
  /** 01-02 验证码登录：无绑定令牌时先取微信身份，再凭验证码绑定/登录 */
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
    if (this.data.logging) return
    this.setData({ logging: true })
    const doBind = (token: string) => {
      return bindBySms(phone, smsCode, token)
        .then((resp) => this.afterLogin(resp))
        .catch(() => {
          // 错误已由 request 层统一提示
        })
        .finally(() => this.setData({ logging: false }))
    }
    if (bindToken) {
      doBind(bindToken)
      return
    }
    // 尚未取得绑定令牌：先发起微信登录获取
    wx.login({
      success: (res) => {
        wechatLogin(res.code)
          .then((resp) => {
            if (resp.needBind && resp.bindToken) {
              this.setData({ bindToken: resp.bindToken })
              doBind(resp.bindToken)
              return
            }
            if (!resp.needBind && resp.accessToken) {
              this.afterLogin(resp)
              return
            }
            wx.showToast({ title: '微信登录异常，请重试', icon: 'none' })
          })
          .catch(() => {
            // 错误已由 request 层统一提示
          })
          .finally(() => this.setData({ logging: false }))
      },
      fail: () => {
        this.setData({ logging: false })
        wx.showToast({ title: '微信登录失败', icon: 'none' })
      },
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
