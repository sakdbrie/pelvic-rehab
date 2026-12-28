// 请求封装：wx.request + token 注入 + 统一错误处理（开发方案 3.6 接口规范）
// 基础页面阶段补充离线演示能力：非正式环境（ALLOW_MOCK）下，后端不可达时可回退到 utils/mock.ts 的演示数据
import { ALLOW_MOCK, API_PREFIX, BASE_URL } from './config'

// 后端统一响应结构（pelvic-common-core Result<T>）
export interface Result<T> {
  code: number
  message: string
  data: T
}

// 登录成功后由登录接口写入 token（POST /api/doctor/v1/auth/login → data.accessToken）
function getToken(): string {
  return wx.getStorageSync('token') || ''
}

// 离线演示模式：登录时后端不可达，已回退为本地示例数据（仅非正式环境，见 config.ts）
function isMockMode(): boolean {
  return ALLOW_MOCK && wx.getStorageSync('mockMode') === '1'
}

interface RequestOptions<T = unknown> {
  path: string // 形如 '/patients'，自动拼接 BASE_URL + API_PREFIX
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: unknown
  needAuth?: boolean
  /** 静默请求：失败时不 toast（用于登录页加载时的静默微信登录） */
  silent?: boolean
  /**
   * 离线演示数据：在离线演示模式、后端不可达（网络异常 / 5xx / 404）或微信登录换取 openid 失败时使用，
   * 仅非 release 环境生效。传函数时若抛错，按请求失败处理（非 GET 会 toast 错误信息）。
   */
  mock?: T | (() => T)
}

// 微信 code2session / 平台配置类错误（如 invalid code、invalid appid、invalid appsecret、微信登录未配置等），
// 属于微信平台配置问题而非业务校验失败：非正式环境下允许回退演示登录/演示数据。
function isWechatCodeError(msg: string): boolean {
  return /invalid code|code been used|invalid appsecret|invalid appid|errcode|微信登录/i.test(msg || '')
}

// 记录最近一次回退演示数据的原因：工作台"离线演示模式"提示条会展示，便于区分
// 是后端连不上，还是后端已连上但微信登录配置报错（如 invalid appid）
function setMockReason(reason: string): void {
  wx.setStorageSync('mockReason', reason)
}

function resolveMock<T>(mock: T | (() => T), method: string): Promise<T> {
  try {
    return Promise.resolve(typeof mock === 'function' ? (mock as () => T)() : mock)
  } catch (err) {
    const msg = err instanceof Error ? err.message : '演示数据不可用'
    if (method !== 'GET') {
      wx.showToast({ title: msg, icon: 'none' })
    }
    return Promise.reject(new Error(msg))
  }
}

export function request<T>(options: RequestOptions<T>): Promise<T> {
  const { path, method = 'GET', data, needAuth = true, mock, silent = false } = options

  // 离线演示模式：不再发起网络请求。读接口返回演示数据；写接口提示需连接后端
  if (needAuth && isMockMode()) {
    if (mock !== undefined) {
      return resolveMock<T>(mock, method)
    }
    const msg = method === 'GET' ? '离线演示模式：暂无该接口的演示数据' : '离线演示模式：写操作需连接后端服务'
    if (method !== 'GET') {
      wx.showToast({ title: msg, icon: 'none' })
    }
    return Promise.reject(new Error(msg))
  }

  const header: Record<string, string> = { 'Content-Type': 'application/json' }
  if (needAuth) {
    header.Authorization = `Bearer ${getToken()}`
  }
  // 过滤 undefined 值：避免可选筛选参数被序列化为 "undefined" 导致后端按未知值处理
  const cleanData = data && typeof data === 'object'
    ? Object.fromEntries(Object.entries(data as Record<string, unknown>).filter(([, v]) => v !== undefined))
    : data
  return new Promise<T>((resolve, reject) => {
    wx.request({
      url: `${BASE_URL}${API_PREFIX}${path}`,
      method,
      data: cleanData as WechatMiniprogram.IAnyObject,
      header,
      success: (res) => {
        const body = res.data as Result<T>
        if (res.statusCode === 200 && body && body.code === 0) {
          resolve(body.data)
          return
        }
        if (res.statusCode === 401 && needAuth) {
          // 登录失效：清 token 与离线演示标记，回登录页（已在登录页则不重复跳转；refreshToken 续期见 server TODO-2）
          wx.removeStorageSync('token')
          wx.removeStorageSync('mockMode')
          const pages = getCurrentPages()
          const current = pages.length ? pages[pages.length - 1] : null
          if (!current || current.route !== 'pages/login/login') {
            wx.reLaunch({ url: '/pages/login/login' })
          }
        }
        const msg = (body && body.message) || `请求失败（${res.statusCode}）`
        // 非正式环境：后端不可达（5xx）或微信登录换取 openid 失败（invalid code 等配置类错误）时回退演示数据；
        // 业务错误（200 + code≠0）与 404（接口路径不存在，通常为前后端版本不一致）仍按失败处理，便于联调发现问题
        if (ALLOW_MOCK && mock !== undefined && (res.statusCode >= 500 || isWechatCodeError(msg))) {
          setMockReason(isWechatCodeError(msg) ? `后端返回「${msg}」` : `后端异常（HTTP ${res.statusCode}）`)
          resolveMock<T>(mock, method).then(resolve, reject)
          return
        }
        if (method !== 'GET' && !silent) {
          wx.showToast({ title: msg, icon: 'none' })
        }
        reject(new Error(msg))
      },
      fail: () => {
        // 非正式环境：网络异常（后端未启动 / 不可达）时回退演示数据
        if (ALLOW_MOCK && mock !== undefined) {
          setMockReason('无法连接后端（服务未启动、地址端口不对或未关闭域名校验）')
          resolveMock<T>(mock, method).then(resolve, reject)
          return
        }
        if (!silent) {
          wx.showToast({ title: '网络异常，请检查网络', icon: 'none' })
        }
        reject(new Error('network error'))
      },
    })
  })
}

interface UploadOptions {
  path: string // 形如 '/training/upload/video'，自动拼接 BASE_URL + API_PREFIX
  filePath: string // 本地临时文件路径（wx.chooseMedia 等返回）
  name?: string // 后端接收的文件字段名，默认 file
  onProgress?: (percent: number) => void
}

/**
 * 文件上传封装（wx.uploadFile，multipart/form-data）：注入 token、解包 Result<T>、401 跳登录、失败 toast。
 * 视频文件较大，超时放宽到 10 分钟（wx.uploadFile 默认 60s）。
 * 离线演示模式与 request.ts 写操作一致：直接提示需连接后端并拒绝，不伪造成功。
 */
export function upload<T>(options: UploadOptions): Promise<T> {
  const { path, filePath, name = 'file', onProgress } = options
  if (isMockMode()) {
    const msg = '离线演示模式：写操作需连接后端服务'
    wx.showToast({ title: msg, icon: 'none' })
    return Promise.reject(new Error(msg))
  }
  return new Promise<T>((resolve, reject) => {
    const task = wx.uploadFile({
      url: `${BASE_URL}${API_PREFIX}${path}`,
      filePath,
      name,
      header: { Authorization: `Bearer ${getToken()}` },
      timeout: 10 * 60 * 1000,
      success: (res) => {
        let body: Result<T> | null = null
        try {
          body = JSON.parse(res.data) as Result<T>
        } catch {
          body = null
        }
        if (res.statusCode === 200 && body && body.code === 0) {
          resolve(body.data)
          return
        }
        if (res.statusCode === 401) {
          // 登录失效：与 request 保持一致，清 token 后回登录页（已在登录页则不重复跳转）
          wx.removeStorageSync('token')
          wx.removeStorageSync('mockMode')
          const pages = getCurrentPages()
          const current = pages.length ? pages[pages.length - 1] : null
          if (!current || current.route !== 'pages/login/login') {
            wx.reLaunch({ url: '/pages/login/login' })
          }
        }
        const msg = (body && body.message) || `上传失败（${res.statusCode}）`
        wx.showToast({ title: msg, icon: 'none' })
        reject(new Error(msg))
      },
      fail: () => {
        wx.showToast({ title: '网络异常，请检查网络', icon: 'none' })
        reject(new Error('network error'))
      },
    })
    if (onProgress && task && typeof task.onProgressUpdate === 'function') {
      task.onProgressUpdate((p) => {
        if (onProgress) onProgress(p.progress)
      })
    }
  })
}
