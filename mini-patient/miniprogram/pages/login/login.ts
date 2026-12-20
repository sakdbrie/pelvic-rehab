// 原型图：01 登录/注册页（患者端）
// 行为依据：功能文档 01 + 开发方案 3.5 微信登录
// （决策：00 角色选择页已删除；01-01 按功能文档备注改为显式"微信登录"按钮，不做静默自动登录）
import { authSession, bindPhone, BindPhoneResp, getPhoneByCode, loginBySms, sendSmsCode, wechatLogin, WechatLoginResp } from '../../utils/api'
import { IS_PROD } from '../../utils/config'

let countdownTimer: number | null = null
let bindCountdownTimer: number | null = null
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
    // #24：needBind/换绑时弹窗并入「手机号」项（选号/手动输入 + 短信验证码），直登不显示
    wechatModalVisible: false,
    wechatAvatar: '', // 头像（头像昵称填写能力：chooseAvatar 选择后持久化缓存，键 wxAvatar）
    wxNickname: '', // 昵称（头像昵称填写能力：type="nickname" 一键填入，失焦缓存，键 wxNickname）
    needBindMode: false, // wechat/login 返回 needBind：确认弹窗显示手机号项，确认时走 bindPhone（bindToken 模式）
    directBindMode: false, // #27：直登但账号无手机号（hasPhone===false，存量微信临时账号）——确认弹窗同样显示手机号项，已存直登 token，走登录 token 模式 bindPhone
    pendingLogin: null as WechatLoginResp | null, // 直登（openid 已绑定）时暂存的登录响应，确认（或绑定成功）后 afterLogin
    // 绑定手机号项状态（#24 并入确认弹窗）
    rebindMode: false, // ?rebind=1（02 页跳入）：跳过 tryAutoLogin 直接弹确认弹窗（标题「重新绑定手机号」），登录 token 模式换绑
    bindToken: '', // wechat/login needBind 返回（10 分钟有效，bindToken 模式必填）
    bindPhone: '', // 手机号（微信选号回填或手动输入）
    bindPhoneCode: '', // 微信选号一次性 code（后端换号校验与 phone 一致；手动修改号码后清空）
    bindPhoneTaken: false, // 选号命中已注册账号（弹确认：并入该账号）
    bindTakenVisible: false,
    bindSmsCode: '',
    bindCountdown: 0,
    bindLoading: false,
  },
  onLoad(options: Record<string, string | undefined>) {
    // 02 页「重新绑定」入口带 ?rebind=1：换绑模式（登录 token 模式），onShow 直接弹确认弹窗
    this.setData({ rebindMode: !!(options && options.rebind === '1') })
  },
  onShow() {
    if (this.data.rebindMode) {
      // 换绑模式：跳过启动自动分流（有 token 也不会被弹回 02），直接打开确认弹窗（含手机号项）
      this.openWechatModal()
      return
    }
    this.tryAutoLogin()
  },
  onUnload() {
    if (countdownTimer) clearInterval(countdownTimer)
    if (bindCountdownTimer) clearInterval(bindCountdownTimer)
  },
  /**
   * 启动自动分流（登录态长期有效）：本地有缓存 token 时校验会话并自动进入首页/个人信息页。
   * 分流按环境区分（02-01）：**仅生产环境（release）启动自动分流**——按 hasPatientProfile 自动进 03/02；
   * 测试环境（develop/trial）启动不自动分流、停留 01 登录页（登录后才进 02，02 返回 01 也不再被弹回，TASK_BOARD #23）。
   * 不做静默 wx.login（仍由用户点按钮触发登录）；401 由 request 层清 token 回登录页，留在登录页不循环。
   */
  tryAutoLogin() {
    if (!IS_PROD) return // 测试环境启动不自动分流（#23）；onShow 中 rebind=1 绑定弹窗判断保持优先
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
  /** 01-01 微信登录按钮（#24/#27）：先静默 wx.login + wechat/login 分支，再弹确认弹窗——needBind/直登无手机号含手机号项，直登有手机号不含 */
  onWechatLogin() {
    if (this.data.logging) return
    // 平台限制：wx.getUserProfile 自 2022-11-08 起只返回匿名数据，改为「头像昵称填写能力」由用户点选后本地缓存
    this.setData({ logging: true })
    wx.showLoading({ title: '请稍候', mask: true })
    wx.login({
      success: (res) => {
        wechatLogin(res.code)
          .then((resp) => {
            if (resp.needBind) {
              // #20 一人一号：openid 未绑定 → 确认弹窗显示手机号项（绑定是微信登录的必选步骤）
              if (!resp.bindToken) {
                wx.showToast({ title: '微信登录失败，请重试', icon: 'none' })
                return
              }
              this.setData({ bindToken: resp.bindToken, needBindMode: true, directBindMode: false, pendingLogin: null })
            } else if (resp.hasPhone === false) {
              // #27：直登但账号无手机号（存量微信临时账号）→ 弹窗同样显示手机号项；先存直登 token，
              // 选号（#A）/ bindPhone 均走登录 token 模式（Bearer 头由 request 层从 storage 注入）
              wx.setStorageSync('token', resp.accessToken || '')
              this.setData({ bindToken: '', needBindMode: false, directBindMode: true, pendingLogin: resp })
            } else {
              // 直登（有手机号）：暂存登录响应，确认弹窗无手机号项，确认后 afterLogin
              this.setData({ bindToken: '', needBindMode: false, directBindMode: false, pendingLogin: resp })
            }
            this.openWechatModal()
          })
          .catch(() => {
            // 错误已由 request 层统一提示
          })
          .finally(() => {
            this.setData({ logging: false })
            wx.hideLoading()
          })
      },
      fail: () => {
        this.setData({ logging: false })
        wx.hideLoading()
        wx.showToast({ title: '微信登录失败', icon: 'none' })
      },
    })
  },
  openWechatModal() {
    // 弹窗打开时优先展示本地缓存的头像/昵称（用户选择过一次后下次默认展示）；重置手机号项状态
    this.setData({
      wechatAvatar: wx.getStorageSync('wxAvatar') || '',
      wxNickname: wx.getStorageSync('wxNickname') || '',
      bindPhone: '',
      bindPhoneCode: '',
      bindPhoneTaken: false,
      bindTakenVisible: false,
      bindSmsCode: '',
      bindCountdown: 0,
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
  /** 取 消：直登/needBind 停留 01 页；换绑模式返回 02 个人信息页 */
  onWechatCancel() {
    if (this.data.directBindMode) {
      // #27 直登无手机号取消：丢弃刚才存入的直登 token（未完成绑定，保持未登录状态）
      wx.removeStorageSync('token')
    }
    this.setData({ wechatModalVisible: false, needBindMode: false, directBindMode: false, pendingLogin: null })
    if (this.data.rebindMode) {
      wx.navigateBack({
        fail: () => {
          // 兜底：页面栈无上一页时回 02 页
          wx.redirectTo({ url: '/pages/personal-info/personal-info' })
        },
      })
    }
  },
  /** 确认：needBind/换绑/直登无手机号 → 校验手机号项并 bindPhone；直登有手机号 → 确认即登录（afterLogin 暂存响应） */
  onWechatConfirm() {
    if (this.data.needBindMode || this.data.rebindMode || this.data.directBindMode) {
      // #27：直登无手机号时跳过手机号项点确认 → 明确提示（不放过）
      if (this.data.directBindMode && (!this.data.bindPhone || !this.data.bindSmsCode)) {
        wx.showToast({ title: '请先获取并验证手机号', icon: 'none' })
        return
      }
      this.onBindConfirm()
      return
    }
    const resp = this.data.pendingLogin
    this.setData({ wechatModalVisible: false, pendingLogin: null })
    if (!resp) return
    this.afterLogin(resp)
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

  // ---------- 绑定手机号项（#24 并入微信登录确认弹窗：needBind 绑定 / 02 页「重新绑定」换绑） ----------
  onBindPhoneInput(e: any) {
    // 手动修改号码后，选号 code 失效（后端会校验换号与 phone 一致），转为纯手动输入路径
    this.setData({ bindPhone: e.detail.value || '', bindPhoneCode: '', bindPhoneTaken: false })
  },
  /** 微信选号（getPhoneNumber 快速验证组件）：code → #A 换号接口展示号码、命中已注册号弹确认（#25 双凭证：needBind 用 bindToken、换绑用登录 token） */
  onGetPhoneNumber(e: any) {
    const code: string = (e.detail && e.detail.code) || ''
    if (!code) {
      // 用户拒绝授权或组件不可用（开发者工具/未认证主体）：手动输入路径兜底
      wx.showToast({ title: '请手动输入手机号', icon: 'none' })
      return
    }
    wx.showLoading({ title: '获取中', mask: true })
    getPhoneByCode(code, this.data.needBindMode ? this.data.bindToken : undefined)
      .then((resp) => {
        this.setData({
          bindPhone: resp.phone || '',
          bindPhoneCode: code,
          bindPhoneTaken: !!resp.phoneTaken,
          bindTakenVisible: !!resp.phoneTaken,
        })
      })
      .catch(() => {
        // 错误已由 request 层统一提示（如未认证小程序 61021 等），手动输入兜底
      })
      .finally(() => {
        wx.hideLoading()
      })
  },
  /** phoneTaken 确认：保留号码继续验证码流程（确认后并入已有账号） */
  onBindTakenConfirm() {
    this.setData({ bindTakenVisible: false })
  },
  /** phoneTaken 取消：清空选号，手动输入或重新选号 */
  onBindTakenCancel() {
    this.setData({ bindTakenVisible: false, bindPhone: '', bindPhoneCode: '', bindPhoneTaken: false })
  },
  onBindCodeInput(e: any) {
    this.setData({ bindSmsCode: e.detail.value })
  },
  /** 获取验证码（scene=BIND_PHONE，契约 #C：不强制登录态，频控沿用） */
  onBindGetCode() {
    const { bindPhone, bindCountdown } = this.data
    if (!/^1[3-9]\d{9}$/.test(bindPhone)) {
      wx.showToast({ title: '请输入正确的手机号格式', icon: 'none' })
      return
    }
    if (bindCountdown > 0) return
    sendSmsCode(bindPhone, 'BIND_PHONE')
      .then(() => {
        this.setData({ bindCountdown: 60 })
        bindCountdownTimer = setInterval(() => {
          const next = this.data.bindCountdown - 1
          if (next <= 0 && bindCountdownTimer) clearInterval(bindCountdownTimer)
          this.setData({ bindCountdown: Math.max(next, 0) })
        }, 1000) as unknown as number
        wx.showToast({ title: '验证码已发送', icon: 'none' })
      })
      .catch(() => {
        // 错误已由 request 层统一提示
      })
  },
  /** 绑定确认：needBind 模式带 bindToken（未登录）；换绑/直登无手机号模式省略（用登录 token，白名单路径 + Bearer 头） */
  onBindConfirm() {
    const { bindPhone: phoneVal, bindSmsCode, bindPhoneCode, bindToken, needBindMode, bindLoading } = this.data
    if (bindLoading) return
    if (!/^1[3-9]\d{9}$/.test(phoneVal)) {
      wx.showToast({ title: '请输入正确的手机号格式', icon: 'none' })
      return
    }
    if (!bindSmsCode) {
      wx.showToast({ title: '请输入验证码', icon: 'none' })
      return
    }
    const payload: { phone: string; smsCode: string; phoneCode?: string; bindToken?: string } = {
      phone: phoneVal,
      smsCode: bindSmsCode,
    }
    if (bindPhoneCode) payload.phoneCode = bindPhoneCode
    // 仅 needBind 模式带 bindToken（否则后端会走 bindWithToken）；直登无手机号/换绑模式由 Bearer 登录 token 鉴权
    if (needBindMode && bindToken) payload.bindToken = bindToken
    this.setData({ bindLoading: true })
    bindPhone(payload)
      .then((resp) => this.onBindSuccess(resp))
      .catch(() => {
        // 错误已由 request 层统一提示
      })
      .finally(() => {
        this.setData({ bindLoading: false })
      })
  },
  /** 绑定成功：存新 token（换绑/合并会重签）与 loginPhone；merged=true 提示并入已有账号；换绑完成回 03，其余 afterLogin 分流 */
  onBindSuccess(resp: BindPhoneResp) {
    this.setData({ wechatModalVisible: false, needBindMode: false, directBindMode: false, pendingLogin: null })
    if (resp.merged === true) {
      wx.showToast({ title: '已绑定到已有账号', icon: 'none' })
    }
    if (this.data.rebindMode) {
      const token = resp.accessToken || ''
      if (token) wx.setStorageSync('token', token)
      wx.setStorageSync('loginPhone', this.data.bindPhone)
      wx.reLaunch({ url: '/pages/home/home' })
      return
    }
    // needBind / 直登无手机号：bindPhone 响应即登录响应——新 token 覆盖，afterLogin 存 token + loginPhone + 按环境分流
    this.afterLogin(resp, this.data.bindPhone)
  },
})
