// 原型图：01 登录/注册页（患者端）
// 行为依据：功能文档 01 + 开发方案 3.5 微信登录
// （决策：00 角色选择页已删除；01-01 按功能文档备注改为显式"微信登录"按钮，不做静默自动登录）
import { authSession, loginBySms, sendSmsCode, wechatLogin, WechatLoginResp } from '../../utils/api'

let countdownTimer: number | null = null
let sessionChecking = false // 启动分流进行中标记（防 onShow 重复触发并发请求）

Page({
  data: {
    phone: '',
    smsCode: '',
    countdown: 0, // 验证码倒计时（秒）
    logging: false,
    // 01-01 微信登录确认弹窗（功能文档：弹窗展示微信头像 + "确认使用该微信登录"按钮）
    wechatModalVisible: false,
    wechatAvatar: '', // 微信头像（getUserProfile 尽力获取，拿不到时用默认头像）
  },
  onShow() {
    this.tryAutoLogin()
  },
  onUnload() {
    if (countdownTimer) clearInterval(countdownTimer)
  },
  /**
   * 启动自动分流（登录态长期有效）：本地有缓存 token 时校验会话并自动进入首页/个人信息页。
   * 不做静默 wx.login（仍由用户点按钮触发登录）；401 由 request 层清 token 回登录页，留在登录页不循环。
   */
  tryAutoLogin() {
    if (sessionChecking) return
    if (!wx.getStorageSync('token')) return
    sessionChecking = true
    authSession()
      .then((resp) => {
        wx.reLaunch({ url: resp.hasPatientProfile ? '/pages/home/home' : '/pages/personal-info/personal-info' })
      })
      .catch(() => {
        // 401 已由 request 层清 token 并 reLaunch 登录页；网络等其它失败留在登录页
      })
      .finally(() => {
        sessionChecking = false
      })
  },
  onPhoneInput(e: any) {
    this.setData({ phone: e.detail.value })
  },
  onCodeInput(e: any) {
    this.setData({ smsCode: e.detail.value })
  },
  /** 01-01 微信登录按钮：先弹确认弹窗（微信头像 + 确认按钮），确认后才发起登录 */
  onWechatLogin() {
    if (this.data.logging) return
    // 尽力获取微信头像（新版本微信可能返回匿名数据或失败，失败时弹窗用默认头像）
    try {
      wx.getUserProfile({
        desc: '用于展示微信登录确认信息',
        success: (res) => {
          this.setData({ wechatAvatar: (res.userInfo && res.userInfo.avatarUrl) || '' })
          this.openWechatModal()
        },
        fail: () => {
          this.openWechatModal()
        },
      })
    } catch (e) {
      this.openWechatModal()
    }
  },
  openWechatModal() {
    this.setData({ wechatModalVisible: true })
  },
  onWechatCancel() {
    this.setData({ wechatModalVisible: false })
  },
  /** 弹窗确认：发起微信登录（未绑定的 openid 由后端自动注册微信账号并直登，前端无 needBind 分支） */
  onWechatConfirm() {
    this.setData({ wechatModalVisible: false })
    if (this.data.logging) return
    this.setData({ logging: true })
    wx.login({
      success: (res) => {
        wechatLogin(res.code)
          .then((resp) => this.afterLogin(resp))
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
  /** 01-02 验证码登录：手机号 + 验证码直接登录该手机号账号（不再先 wx.login / wechatLogin 取绑定令牌） */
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
    if (this.data.logging) return
    this.setData({ logging: true })
    loginBySms(phone, smsCode)
      .then((resp) => this.afterLogin(resp))
      .catch(() => {
        // 错误已由 request 层统一提示
      })
      .finally(() => this.setData({ logging: false }))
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
