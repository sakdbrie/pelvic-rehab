// 请求封装：wx.request + token 注入 + 统一错误处理（开发方案 3.6 接口规范）
import { BASE_URL, API_PREFIX } from './config'

// 后端统一响应结构（pelvic-common-core Result<T>）
export interface Result<T> {
  code: number
  message: string
  data: T
}

// TODO: 微信登录接入（开发方案 3.5）后由登录接口写入：
//   POST /api/patient/v1/auth/wechat/login { code } → data.accessToken
function getToken(): string {
  return wx.getStorageSync('token') || ''
}

interface RequestOptions {
  path: string // 形如 '/diary/urination-records'，自动拼接 BASE_URL + API_PREFIX
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: unknown
  needAuth?: boolean
}

export function request<T>(options: RequestOptions): Promise<T> {
  const { path, method = 'GET', data, needAuth = true } = options
  const header: Record<string, string> = { 'Content-Type': 'application/json' }
  if (needAuth) {
    header.Authorization = `Bearer ${getToken()}`
  }
  // 过滤 undefined 值：避免可选筛选参数被序列化为 "undefined" 导致后端按未知值处理
  const cleanData = data && typeof data === "object"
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
        if (res.statusCode === 401) {
          // TODO: 登录失效处理：清 token、跳登录页（与 refreshToken 续期联动，server TODO-2）
          wx.removeStorageSync('token')
          wx.reLaunch({ url: '/pages/login/login' })
        }
        const msg = (body && body.message) || `请求失败（${res.statusCode}）`
        if (method !== 'GET') {
          wx.showToast({ title: msg, icon: 'none' })
        }
        reject(new Error(msg))
      },
      fail: () => {
        wx.showToast({ title: '网络异常，请检查网络', icon: 'none' })
        reject(new Error('network error'))
      },
    })
  })
}
