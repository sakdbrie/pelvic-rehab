// 环境配置：按小程序环境自动切换 baseUrl（开发方案 3.4 环境切换）
// 开发：开发者工具需勾选"不校验合法域名"；真机调试 http 需开启"开发调试"模式
const envVersion = wx.getAccountInfoSync().miniProgram.envVersion // 'develop' | 'trial' | 'release'

const BASE_URLS: Record<string, string> = {
  // 开发环境：直连测试服务器（8.138.170.238 已部署，deploy/README.md）；
  // 若想在 IDEA 跑本地后端（8080），改回 'http://127.0.0.1:8080/api'
  develop: 'http://8.138.170.238:8080/api',
  // 测试服务器：8.138.170.238 已部署（deploy/README.md）
  trial: 'http://8.138.170.238:8080/api',
  // TODO: 正式环境换成备案 HTTPS 域名（微信要求）
  release: 'http://8.138.170.238:8080/api',
}

export const BASE_URL = BASE_URLS[envVersion] || BASE_URLS.develop

// 接口前缀：/api/doctor/v1/**（开发方案 3.6 接口规范）
export const API_PREFIX = '/doctor/v1'

// 文件地址解析：后端上传接口返回站内相对路径（如 /files/training/videos/202612/xxx.mp4，完整访问地址为 BASE_URL + 该路径）；
// 已是 http(s) 绝对地址（如后续切换 COS）或本地临时路径则原样返回
export function resolveFileUrl(url?: string): string {
  const value = (url || '').trim()
  if (!value) return ''
  if (/^https?:\/\//i.test(value) || value.startsWith('wxfile://') || value.startsWith('file://')) return value
  return `${BASE_URL}${value.startsWith('/') ? value : '/' + value}`
}

// ---------- 离线演示（基础页面阶段） ----------
// 非正式环境允许在后端不可达时回退到 utils/mock.ts 的本地示例数据，保证页面可独立预览；
// 正式环境（release）关闭回退，一律走真实接口。
export const ALLOW_MOCK = envVersion !== 'release'
// 离线演示会话使用的占位 token（登录回退成功时写入缓存，并同时写入 mockMode=1）
export const MOCK_TOKEN = 'mock-token'
// 当前是否处于离线演示模式（缓存 mockMode=1 且非正式环境）
export function isMockMode(): boolean {
  return ALLOW_MOCK && wx.getStorageSync('mockMode') === '1'
}
