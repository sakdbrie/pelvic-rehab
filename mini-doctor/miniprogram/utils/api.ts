// 接口层：医生端全部接口函数（路径遵循 /api/doctor/v1/**，后端已实现，见 docs/后端实现逻辑-小程序医生端.md）
// 基础页面阶段：读接口带离线演示数据（mock，仅非 release 环境在后端不可达时生效，见 utils/mock.ts）；
// 写接口（新增/编辑/删除/核销）不提供演示数据，离线模式下提示需连接后端，后续逐步联调。
import { request, upload } from './request'
import * as mock from './mock'

/**
 * 从新建类接口的返回值中解析主键：兼容 number / { id } / { contentId | scaleId | itemId } / null。
 * 解析不到返回 0，由页面决定兜底（如返回管理页刷新，避免重复新建）。
 */
export function resolveCreatedId(res: unknown, key?: string): number {
  if (typeof res === 'number' && res > 0) return res
  if (res && typeof res === 'object') {
    const obj = res as Record<string, unknown>
    const keys = key ? ['id', key] : ['id']
    for (const k of keys) {
      const v = Number(obj[k])
      if (v > 0) return v
    }
  }
  return 0
}

// ---------- 医生登录（21 页） ----------
export interface MiniLoginResp {
  needBind: boolean
  bindToken?: string
  accessToken?: string
  refreshToken?: string
  expiresIn?: number
  account?: { accountId: number; nickname: string }
  user?: { userId: string; roleCode: string; roleName: string; permissions: string[] }
  hasPatientProfile?: boolean
}

/** 微信登录：已绑定→token；未绑定→needBind+bindToken（开发方案 3.5）；silent：页面加载时静默调用，失败不弹 toast */
export function wechatLogin(code: string) {
  return request<MiniLoginResp>({ path: '/auth/wechat/login', method: 'POST', data: { code }, needAuth: false, silent: true })
}

/** 医生信息校验登录（功能文档 21：姓名+科室+医生ID 与后台一致后绑定微信身份并登录） */
export function doctorLogin(data: { name: string; department: string; doctorId: string; code: string }) {
  return request<MiniLoginResp>({
    path: '/auth/login', method: 'POST', data, needAuth: false,
    mock: () => mock.mockDoctorLogin(data),
  })
}

// ---------- 工作台（22 页） ----------
export interface WorkbenchSummary { doctorName: string; department: string; unread: number }

export function getWorkbenchSummary() {
  // 后端接口 GET /doctor/v1/workbench/summary（医生姓名、科室、未读消息数）
  return request<WorkbenchSummary>({ path: '/workbench/summary', mock: () => mock.mockWorkbenchSummary() })
}

// ---------- 训练内容管理（23/24 页，module-training） ----------
export interface TrainingContentBrief { id: number; name: string; form: string; durationSeconds: number; published: boolean }
export interface TrainingCategoryGroup { id: number; name: string; contents: TrainingContentBrief[] }
export interface TrainingModuleGroup { module: string; categories: TrainingCategoryGroup[] }
export interface TrainingContentDetail { id: number; categoryId: number; categoryName: string; name: string; form: string; durationSeconds: number; description: string; url?: string }
export interface TrainingContentPayload { categoryId: number; name: string; form: string; durationSeconds: number; description: string; url?: string }
export interface TrainingVideoUploadResult { url: string; size?: number }

export function getTrainingCategories() {
  // 后端接口 GET /doctor/v1/training/categories（含未发布，编辑回显用）
  return request<{ modules: TrainingModuleGroup[] }>({ path: '/training/categories', mock: () => mock.mockTrainingCategories() })
}
export function createTrainingCategory(data: { name: string; module: string }) {
  return request<number>({ path: '/training/categories', method: 'POST', data })
}
export function deleteTrainingCategory(categoryId: number) {
  return request<void>({ path: `/training/categories/${categoryId}`, method: 'DELETE' })
}
export function getTrainingContent(contentId: number) {
  return request<TrainingContentDetail>({ path: `/training/contents/${contentId}`, mock: () => mock.mockTrainingContent(contentId) })
}
export function saveTrainingContent(data: TrainingContentPayload) {
  return request<number>({ path: '/training/contents', method: 'POST', data })
}
export function updateTrainingContent(contentId: number, data: TrainingContentPayload) {
  return request<void>({ path: `/training/contents/${contentId}`, method: 'PUT', data })
}
export function deleteTrainingContent(contentId: number) {
  return request<void>({ path: `/training/contents/${contentId}`, method: 'DELETE' })
}
/** 上传训练视频（POST /training/upload/video，multipart 字段 file）→ 返回站内相对地址 /files/training/videos/... */
export function uploadTrainingVideo(filePath: string, onProgress?: (percent: number) => void) {
  return upload<TrainingVideoUploadResult>({ path: '/training/upload/video', filePath, name: 'file', onProgress })
}
/** 丢弃尚未保存的上传视频（取消编辑/替换上传时清理服务器文件；后端仅删本地上传目录内文件，幂等） */
export function deleteTrainingVideo(url: string) {
  return request<void>({ path: `/training/upload/video?url=${encodeURIComponent(url)}`, method: 'DELETE', silent: true })
}

// ---------- 量表管理（25/26 页，module-assessment） ----------
export interface ScaleManageRow { id: number; name: string; code: string; status: string; questionCount: number; createTime: string }
export interface ScaleOption { id?: number; text: string; score: number }
export interface ScaleQuestion { id?: number; title: string; type?: string; required?: boolean; options: ScaleOption[] }
export interface ScaleManageDetail { id: number; name: string; code: string; description: string; scoringNote: string; questions: ScaleQuestion[] }

export function getScaleManageList() {
  return request<ScaleManageRow[]>({ path: '/assessment/scales', mock: () => mock.mockScaleList() })
}
export function getScaleManageDetail(scaleId: number) {
  return request<ScaleManageDetail>({ path: `/assessment/scales/${scaleId}`, mock: () => mock.mockScaleDetail(scaleId) })
}
export function saveScale(data: { name: string; description: string; questions: ScaleQuestion[] }) {
  return request<{ scaleId?: number; id?: number }>({ path: '/assessment/scales', method: 'POST', data })
}
export function updateScale(scaleId: number, data: { name: string; description: string; questions: ScaleQuestion[] }) {
  return request<void>({ path: `/assessment/scales/${scaleId}`, method: 'PUT', data })
}
export function deleteScale(scaleId: number) {
  return request<void>({ path: `/assessment/scales/${scaleId}`, method: 'DELETE' })
}

// ---------- 患者管理（27/28 页） ----------
export interface PatientRow { id: number; name: string; patientNo: string; gender: string; phoneMask: string }
export interface PatientInfoLine { k: string; v: string }
export interface PatientDetail {
  patientId: number
  name: string
  phoneMask: string
  basic: PatientInfoLine[]
  history: PatientInfoLine[]
  pregnancy: PatientInfoLine[]
}
export interface PatientStats { days: number; count: number; streak: number }
export interface PatientCheckinRow { time: string; title: string; form: string; tag: string }
export interface PatientApptRow { id: number; date: string; type: string; itemName: string; slotTime: string; area: string; status: string }

export function searchPatients(name?: string) {
  // 后端接口 GET /doctor/v1/patients?name=（患者列表/按姓名查询）
  return request<PatientRow[]>({ path: '/patients', data: name ? { name } : undefined, mock: () => mock.mockSearchPatients(name) })
}
export function getPatientDetail(patientId: number) {
  // 后端接口 GET /doctor/v1/patients/{patientId}（基本信息三组 k/v 行）
  return request<PatientDetail>({ path: `/patients/${patientId}`, mock: () => mock.mockPatientDetail(patientId) })
}
export function getPatientStats(patientId: number) {
  // 后端接口 GET /doctor/v1/patients/{patientId}/stats（打卡统计）
  return request<PatientStats>({ path: `/patients/${patientId}/stats`, mock: () => mock.mockPatientStats(patientId) })
}
export function getPatientCheckinDates(patientId: number, year: number, month: number) {
  // 后端接口 GET /doctor/v1/patients/{patientId}/checkin-dates?year=&month=（日历标记）
  return request<string[]>({ path: `/patients/${patientId}/checkin-dates`, data: { year, month }, mock: () => mock.mockCheckinDates(patientId, year, month) })
}
export function getPatientCheckins(patientId: number, date: string) {
  // 后端接口 GET /doctor/v1/patients/{patientId}/checkins?date=（当日打卡记录）
  return request<PatientCheckinRow[]>({ path: `/patients/${patientId}/checkins`, data: { date }, mock: () => mock.mockCheckinsByDate(patientId, date) })
}
export function getPatientAppointments(patientId: number, params: { date?: string; type?: string; area?: string }) {
  // 后端接口 GET /doctor/v1/patients/{patientId}/appointments（预约记录，status 为 待就诊/已核销）
  return request<PatientApptRow[]>({ path: `/patients/${patientId}/appointments`, data: params, mock: () => mock.mockPatientAppointments(patientId) })
}
export function getPatientBladderRecords(patientId: number, params: { date?: string; type?: string; status?: string }) {
  // 已实现：GET /doctor/v1/patients/{patientId}/bladder-records
  return request<BladderRecordRow[]>({ path: `/patients/${patientId}/bladder-records`, data: params, mock: () => mock.mockBladderRecords(patientId) })
}
export interface BladderRecordRow {
  recordId: number
  type: 'urine' | 'stool'
  time: string
  water?: number
  urine?: number
  leak?: number
  catheter?: number
  stoolType?: string
  speed?: string
  amount?: string
  abnormal?: boolean
}
export function verifyAppointment(appointmentId: number, qrToken: string) {
  // 已实现：POST /doctor/v1/appointments/{appointmentId}/verify（按 预约二维码令牌哈希 校验）
  return request<void>({ path: `/appointments/${appointmentId}/verify`, method: 'POST', data: { qrToken } })
}
export function verifyByToken(qrToken: string) {
  // 已实现：POST /doctor/v1/appointments/verify-by-token（按令牌核销，29 页扫码无预约上下文场景）
  return request<void>({ path: '/appointments/verify-by-token', method: 'POST', data: { qrToken } })
}

// ---------- 排班管理（29 页，module-appointment） ----------
export interface ScheduleAppt { appointmentId: number; name: string; item: string; time: string; loc: string; done: boolean; status?: string }
export interface ScheduleDay { date: string; open: boolean; appointments: ScheduleAppt[] }

export function getScheduleByDate(date: string) {
  return request<ScheduleDay>({ path: '/schedule', data: { date }, mock: () => mock.mockScheduleByDate(date) })
}
/** 有预约的日期列表（GET /schedule/appointment-dates；日历绿点标记，进入页面一次拉全） */
export function getScheduleAppointmentDates() {
  return request<string[]>({ path: '/schedule/appointment-dates', mock: () => mock.mockScheduleAppointmentDates() })
}
export function openAppointmentDay(date: string) {
  return request<void>({ path: '/schedule/open-day', method: 'POST', data: { date } })
}
/** 手动关闭某日预约权限（POST /schedule/close-day；任意日期均可关闭，仅阻止新预约，已有预约不受影响） */
export function closeAppointmentDay(date: string) {
  return request<void>({ path: '/schedule/close-day', method: 'POST', data: { date } })
}

// ---------- 预约管理（30/31 页，module-appointment） ----------
export interface DoctorApptItem { id: number; name: string; durationMinutes: number; reservationType: string; capacity: number; enabled: boolean }
export interface DoctorApptCategory { categoryId: number; name: string; items: DoctorApptItem[] }
export interface ApptItemDetail { id: number; categoryId: number; categoryName: string; name: string; durationMinutes: number; description: string; reservationType: string; capacity: number; enabled: boolean }

export function getAppointmentItemCategories() {
  return request<DoctorApptCategory[]>({ path: '/appointment/item-categories', mock: () => mock.mockAppointmentCategories() })
}
export function createAppointmentItemCategory(data: { name: string }) {
  return request<number>({ path: '/appointment/item-categories', method: 'POST', data })
}
export function deleteAppointmentItemCategory(categoryId: number) {
  return request<void>({ path: `/appointment/item-categories/${categoryId}`, method: 'DELETE' })
}
export function getAppointmentItemDetail(itemId: number) {
  return request<ApptItemDetail>({ path: `/appointment/items/${itemId}`, mock: () => mock.mockAppointmentItemDetail(itemId) })
}
export function saveAppointmentItem(data: { categoryId: number; name: string; durationMinutes: number; description: string; reservationType: string; capacity: number }) {
  return request<number>({ path: '/appointment/items', method: 'POST', data })
}
export function updateAppointmentItem(itemId: number, data: { categoryId: number; name: string; durationMinutes: number; description: string; reservationType: string; capacity: number }) {
  return request<void>({ path: `/appointment/items/${itemId}`, method: 'PUT', data })
}
export function deleteAppointmentItem(itemId: number) {
  return request<void>({ path: `/appointment/items/${itemId}`, method: 'DELETE' })
}

// ---------- 消息提醒（32 页，module-notify） ----------
// patientId/patientName 为前端预留字段：后端消息接口后续补充关联患者后，32 页可直接跳转 28 患者详情
export interface DoctorMessageRow { id: number; type: string; content: string; tag: string; tagType: string; patientId?: number; patientName?: string }

export function getDoctorMessages() {
  return request<DoctorMessageRow[]>({ path: '/messages', mock: () => mock.mockDoctorMessages() })
}
export function getUnreadCount() {
  return request<{ count: number }>({ path: '/messages/unread-count', mock: () => ({ count: mock.mockDoctorMessages().length }) })
}

// ---------- 物品交接（33 页，module-inventory） ----------
// TODO: 后端未实现（原型标注"该页面待设计"），页面保持占位
