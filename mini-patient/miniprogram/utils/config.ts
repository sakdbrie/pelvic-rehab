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

// 02-01 环境区分分流（与 baseUrl 口径一致）：release=生产（按 hasPatientProfile 分流 03/02），develop/trial=测试（登录后一律进 02 个人信息页）
export const IS_PROD = envVersion === 'release'

// 接口前缀：/api/patient/v1/**（开发方案 3.6 接口规范）
export const API_PREFIX = '/patient/v1'
