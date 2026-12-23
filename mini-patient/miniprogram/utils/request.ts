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

// ---------- GET 短缓存 ----------
// tab-bar 用 wx.reLaunch 切页会销毁重建页面，每次进页都重新拉接口，切页时有短暂 loading/空白。
// 对 GET 响应做内存短缓存（TTL 内直接返回，再进页秒开）；POST/PUT/DELETE 会清掉同命名空间
// （路径首段）的缓存，避免新增/修改后读到旧数据。缓存条目绑定写入时的 token：
// 换账号登录后旧缓存自动失效，不会把上个账号的数据显示给新账号。
interface CacheEntry { data: unknown; at: number; path: string; token: string }
const GET_TTL_MS = 15 * 1000
const MAX_CACHE_ENTRIES = 200
const getCache = new Map<string, CacheEntry>()

function invalidateGetCache(path: string) {
  const ns = path.split('/').filter(Boolean)[0] || ''
  if (!ns) return
  getCache.forEach((entry, key) => {
    if (entry.path.split('/').filter(Boolean)[0] === ns) getCache.delete(key)
  })
}

interface RequestOptions {
  path: string // 形如 '/diary/urination-records'，自动拼接 BASE_URL + API_PREFIX
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: unknown
  needAuth?: boolean
  cache?: boolean // GET 短缓存开关（默认开；会话校验等需实时的接口置 false）
}

export function request<T>(options: RequestOptions): Promise<T> {
  const { path, method = 'GET', data, needAuth = true, cache = true } = options
  const token = getToken()
  const header: Record<string, string> = { 'Content-Type': 'application/json' }
  if (needAuth) {
    header.Authorization = `Bearer ${token}`
  }
  // 过滤 undefined 值：避免可选筛选参数被序列化为 "undefined" 导致后端按未知值处理
  const cleanData = data && typeof data === 'object'
    ? Object.fromEntries(Object.entries(data as Record<string, unknown>).filter(([, v]) => v !== undefined))
    : data
  const cacheKey = `${method} ${path} ${JSON.stringify(cleanData)}`
  if (method !== 'GET') {
    // 变更类请求：清同命名空间 GET 缓存，避免后续读到旧数据
    invalidateGetCache(path)
  } else if (cache) {
    const hit = getCache.get(cacheKey)
    if (hit && hit.token === token && Date.now() - hit.at < GET_TTL_MS) {
      return Promise.resolve(hit.data as T)
    }
  }
  return new Promise<T>((resolve, reject) => {
    wx.request({
      url: `${BASE_URL}${API_PREFIX}${path}`,
      method,
      data: cleanData as WechatMiniprogram.IAnyObject,
      header,
      success: (res) => {
        const body = res.data as Result<T>
        if (res.statusCode === 200 && body && body.code === 0) {
          if (method === 'GET' && cache) {
            if (getCache.size >= MAX_CACHE_ENTRIES) {
              // 满了淘汰最旧一条
              let oldestKey = ''
              let oldestAt = Infinity
              getCache.forEach((entry, key) => {
                if (entry.at < oldestAt) { oldestAt = entry.at; oldestKey = key }
              })
              getCache.delete(oldestKey)
            }
            getCache.set(cacheKey, { data: body.data, at: Date.now(), path, token })
          }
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
