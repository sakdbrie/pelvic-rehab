// 原型图：01 登录/注册页（患者端）
// 行为依据：功能文档 01 + 开发方案 3.5 微信登录
// （决策：00 角色选择页已删除；01-01 按功能文档备注改为显式"微信登录"按钮，不做静默自动登录）
import { authSession, loginBySms, sendSmsCode, wechatLogin, WechatLoginResp } from '../../utils/api'
import { IS_PROD } from '../../utils/config'

let countdownTimer: number | null = null
let sessionChecking = false // 启动分流进行中标记（防 onShow 重复触发并发请求）

/**
 * 02-01 环境区分分流：测试环境（develop/trial）登录后一律进 02 个人信息页（不管是否已建档）；
 * 生产环境（release）才按 hasPatientProfile 分流（已建档→03 首页，未建档→02 个人信息页）。
 */
function routeAfterAuth(hasPatientProfile?: boolean) {
  const url = IS_PROD && hasPatientProfile === true ? '/pages/home/home' : '/pages/personal-info/personal-info'
  wx.reLaunch({ url })
}

Page({
  data: {
    phone: '',
    smsCode: '',
    countdown: 0, // 验证码倒计时（秒）
    logging: false,
    // 01-01 微信登录确认弹窗（功能文档：弹窗展示微信头像/昵称 + "确认使用该微信登录"按钮）
    wechatModalVisible: false,
    wechatAvatar: '', // 头像（头像昵称填写能力：chooseAvatar 选择后持久化缓存，键 wxAvatar）
    wxNickname: '', // 昵称（头像昵称填写能力：type="nickname" 一键填入，失焦缓存，键 wxNickname）
  },
  onShow() {
    this.tryAutoLogin()
  },
  onUnload() {
    if (countdownTimer) clearInterval(countdownTimer)
  },
  /**
   * 启动自动分流（登录态长期有效）：本地有缓存 token 时校验会话并自动进入首页/个人信息页。
   * 分流按环境区分（02-01）：测试环境一律 02 个人信息页，生产按 hasPatientProfile。
   * 不做静默 wx.login（仍由用户点按钮触发登录）；401 由 request 层清 token 回登录页，留在登录页不循环。
   */
  tryAutoLogin() {
    if (sessionChecking) return
    if (!wx.getStorageSync('token')) return
    sessionChecking = true
    authSession()
      .then((resp) => {
        routeAfterAuth(resp.hasPatientProfile)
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
  /** 01-01 微信登录按钮：先弹确认弹窗（头像/昵称 + 确认按钮），确认后才发起登录 */
  onWechatLogin() {
    if (this.data.logging) return
    // 平台限制：wx.getUserProfile 自 2022-11-08 起只返回匿名数据，改为「头像昵称填写能力」由用户点选后本地缓存
    this.openWechatModal()
  },
  openWechatModal() {
    // 弹窗打开时优先展示本地缓存的头像/昵称（用户选择过一次后下次默认展示）
    this.setData({
      wechatAvatar: wx.getStorageSync('wxAvatar') || '',
      wxNickname: wx.getStorageSync('wxNickname') || '',
      wechatModalVisible: true,
    })
  },
  /** 头像昵称填写能力：选择微信头像/相册图片 → saveFile 持久化后写入缓存 wxAvatar */
  onChooseAvatar(e: any) {
    const tempPath: string = (e.detail && e.detail.avatarUrl) || ''
    if (!tempPath) return
    this.setData({ wechatAvatar: tempPath })
    const fsm = wx.getFileSystemManager()
    const oldPath: string = wx.getStorageSync('wxAvatar') || ''
    fsm.saveFile({
      tempFilePath: tempPath,
      success: (res: any) => {
        const savedFilePath: string = res.savedFilePath
        this.setData({ wechatAvatar: savedFilePath })
        wx.setStorageSync('wxAvatar', savedFilePath)
        // 清理上一次保存的旧头像文件，避免本地存储累积
        if (oldPath && oldPath !== savedFilePath && oldPath.indexOf('wxfile://usr') === 0) {
          try {
            fsm.removeSavedFile({ filePath: oldPath, fail: () => {} })
          } catch (err) {
            // 忽略清理失败
          }
        }
      },
      fail: () => {
        // 持久化失败时仍展示本次选择的临时路径（本次会话有效）
        wx.setStorageSync('wxAvatar', tempPath)
      },
    })
  },
  /** 头像昵称填写能力：昵称输入框失焦时保存并缓存 wxNickname（空值清除缓存） */
  onNicknameBlur(e: any) {
    const nickname: string = ((e.detail && e.detail.value) || '').trim()
    this.setData({ wxNickname: nickname })
    if (nickname) {
      wx.setStorageSync('wxNickname', nickname)
    } else {
      wx.removeStorageSync('wxNickname')
    }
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
      .then((resp) => this.afterLogin(resp, phone))
      .catch(() => {
        // 错误已由 request 层统一提示
      })
      .finally(() => this.setData({ logging: false }))
  },
  /**
   * 登录成功：存 token，按环境分流（02-01：测试环境一律 02 个人信息页；生产按 hasPatientProfile 03/02）。
   * 02-02：记录本次登录的账号手机号（验证码登录=该手机号、微信直登无号清除），
   * 供 02 页在 GET /profile 尚未建档（404）时回填联系方式并判断「已绑定」。
   */
  afterLogin(resp: WechatLoginResp, phone?: string) {
    const token = resp.accessToken || ''
    if (!token) {
      // 空 token 守卫：异常响应（如旧后端 needBind=true 无 token）停留登录页，避免空 token 跳 02 后被 401 弹回 01
      wx.showToast({ title: '微信登录失败，请重试', icon: 'none' })
      return
    }
    wx.setStorageSync('token', token)
    if (phone) {
      wx.setStorageSync('loginPhone', phone)
    } else {
      wx.removeStorageSync('loginPhone')
    }
    routeAfterAuth(resp.hasPatientProfile)
  },
})
