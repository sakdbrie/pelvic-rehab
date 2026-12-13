// 接口层骨架：按后端业务模块分组的接口函数（路径遵循 /api/doctor/v1/**，开发方案 3.6）
// 后端对应模块尚未实现（module-training/assessment/appointment/notify/inventory 等，开发方案 3.10 批次），
// 页面当前使用本地 mock 数据（标注 // TODO: 替换为接口数据），本文件的函数全部待联调。
import { request } from './request'

// ---------- 医生登录（21 页：姓名+科室+医生ID 校验） ----------
export interface DoctorLoginResp {
  accessToken: string
  doctorId: string
  name: string
  department: string
}
export function doctorLogin(data: { name: string; department: string; doctorId: string }) {
  // TODO: 联调后端接口 POST /doctor/v1/auth/login（校验与后台 doctor 表一致，开发方案 4.2）
  return request<DoctorLoginResp>({ path: '/auth/login', method: 'POST', data, needAuth: false })
}

// ---------- 工作台（22 页） ----------
export function getWorkbenchSummary() {
  // TODO: 联调后端接口 GET /doctor/v1/workbench/summary（含未读消息数量）
  return request<unknown>({ path: '/workbench/summary' })
}

// ---------- 训练内容管理（23/24 页，module-training） ----------
export function getTrainingCategories() {
  // TODO: 联调后端接口 GET /doctor/v1/training/categories（23 训练分类与计划列表）
  return request<unknown>({ path: '/training/categories' })
}
export function createTrainingCategory(data: unknown) {
  // TODO: 联调后端接口 POST /doctor/v1/training/categories（23 新增分类）
  return request<void>({ path: '/training/categories', method: 'POST', data })
}
export function deleteTrainingCategory(categoryId: string) {
  // TODO: 联调后端接口 DELETE /doctor/v1/training/categories/{categoryId}（23 删除分类）
  return request<void>({ path: `/training/categories/${categoryId}`, method: 'DELETE' })
}
export function getTrainingContent(contentId: string) {
  // TODO: 联调后端接口 GET /doctor/v1/training/contents/{contentId}（24 编辑回显）
  return request<unknown>({ path: `/training/contents/${contentId}` })
}
export function saveTrainingContent(data: unknown) {
  // TODO: 联调后端接口 POST/PUT /doctor/v1/training/contents（24 编辑保存）
  return request<void>({ path: '/training/contents', method: 'POST', data })
}
export function deleteTrainingContent(contentId: string) {
  // TODO: 联调后端接口 DELETE /doctor/v1/training/contents/{contentId}（24 删除训练内容）
  return request<void>({ path: `/training/contents/${contentId}`, method: 'DELETE' })
}

// ---------- 量表管理（25/26 页，module-assessment） ----------
export function getScaleManageList() {
  // TODO: 联调后端接口 GET /doctor/v1/assessment/scales（25 全部量表）
  return request<unknown>({ path: '/assessment/scales' })
}
export function getScaleManageDetail(scaleId: string) {
  // TODO: 联调后端接口 GET /doctor/v1/assessment/scales/{scaleId}（26-1 编辑回显）
  return request<unknown>({ path: `/assessment/scales/${scaleId}` })
}
export function saveScale(data: unknown) {
  // TODO: 联调后端接口 POST /doctor/v1/assessment/scales（26-2 新建量表）
  return request<unknown>({ path: '/assessment/scales', method: 'POST', data })
}
export function updateScale(scaleId: string, data: unknown) {
  // TODO: 联调后端接口 PUT /doctor/v1/assessment/scales/{scaleId}（26-1 修改量表：题目/选项增删改）
  return request<void>({ path: `/assessment/scales/${scaleId}`, method: 'PUT', data })
}
export function deleteScale(scaleId: string) {
  // TODO: 联调后端接口 DELETE /doctor/v1/assessment/scales/{scaleId}（26 删除量表）
  return request<void>({ path: `/assessment/scales/${scaleId}`, method: 'DELETE' })
}

// ---------- 患者管理（27/28 页，module-patient 扩展） ----------
export function searchPatients(params: unknown) {
  // TODO: 联调后端接口 GET /doctor/v1/patients（27 患者列表/查询）
  return request<unknown>({ path: '/patients', data: params })
}
export function getPatientDetail(patientId: string) {
  // TODO: 联调后端接口 GET /doctor/v1/patients/{patientId}（28 基本信息）
  return request<unknown>({ path: `/patients/${patientId}` })
}
export function getPatientCheckins(patientId: string, params: unknown) {
  // TODO: 联调后端接口 GET /doctor/v1/patients/{patientId}/checkins（28 打卡记录，按日期）
  return request<unknown>({ path: `/patients/${patientId}/checkins`, data: params })
}
export function getPatientBladderRecords(patientId: string, params: unknown) {
  // TODO: 联调后端接口 GET /doctor/v1/patients/{patientId}/bladder-records（28 膀胱监测：排尿/排便记录+筛选）
  return request<unknown>({ path: `/patients/${patientId}/bladder-records`, data: params })
}
export function getPatientAppointments(patientId: string, params: unknown) {
  // TODO: 联调后端接口 GET /doctor/v1/patients/{patientId}/appointments（28 预约记录+筛选）
  return request<unknown>({ path: `/patients/${patientId}/appointments`, data: params })
}
export function getPatientStats(patientId: string) {
  // TODO: 联调后端接口 GET /doctor/v1/patients/{patientId}/stats（28 打卡统计+近7日膀胱概览）
  return request<unknown>({ path: `/patients/${patientId}/stats` })
}
export function verifyAppointment(appointmentId: string, qrToken: string) {
  // TODO: 联调后端接口 POST /doctor/v1/appointments/{appointmentId}/verify（28 扫码核销）
  return request<void>({ path: `/appointments/${appointmentId}/verify`, method: 'POST', data: { qrToken } })
}

// ---------- 排班管理（29 页，module-appointment） ----------
export function getScheduleByDate(date: string) {
  // TODO: 联调后端接口 GET /doctor/v1/schedule?date=xxx（29 某日预约记录）
  return request<unknown>({ path: '/schedule', data: { date } })
}
export function openAppointmentDay(date: string) {
  // TODO: 联调后端接口 POST /doctor/v1/schedule/open-day（29 手动开放预约权限）
  return request<void>({ path: '/schedule/open-day', method: 'POST', data: { date } })
}

// ---------- 预约管理（30/31 页，module-appointment） ----------
export function getAppointmentItemCategories() {
  // TODO: 联调后端接口 GET /doctor/v1/appointment/items（30 项目分类与项目列表）
  return request<unknown>({ path: '/appointment/items' })
}
export function createAppointmentItemCategory(data: unknown) {
  // TODO: 联调后端接口 POST /doctor/v1/appointment/item-categories（30 新增分类）
  return request<void>({ path: '/appointment/item-categories', method: 'POST', data })
}
export function deleteAppointmentItemCategory(categoryId: string) {
  // TODO: 联调后端接口 DELETE /doctor/v1/appointment/item-categories/{categoryId}（30 删除分类及项目）
  return request<void>({ path: `/appointment/item-categories/${categoryId}`, method: 'DELETE' })
}
export function getAppointmentItemDetail(itemId: string) {
  // TODO: 联调后端接口 GET /doctor/v1/appointment/items/{itemId}（31 编辑回显）
  return request<unknown>({ path: `/appointment/items/${itemId}` })
}
export function saveAppointmentItem(data: unknown) {
  // TODO: 联调后端接口 POST /doctor/v1/appointment/items（31 上传/新建项目）
  return request<void>({ path: '/appointment/items', method: 'POST', data })
}
export function updateAppointmentItem(itemId: string, data: unknown) {
  // TODO: 联调后端接口 PUT /doctor/v1/appointment/items/{itemId}（31 编辑保存）
  return request<void>({ path: `/appointment/items/${itemId}`, method: 'PUT', data })
}
export function deleteAppointmentItem(itemId: string) {
  // TODO: 联调后端接口 DELETE /doctor/v1/appointment/items/{itemId}（31 删除项目）
  return request<void>({ path: `/appointment/items/${itemId}`, method: 'DELETE' })
}

// ---------- 消息提醒（32 页，module-notify） ----------
export function getDoctorMessages(params: unknown) {
  // TODO: 联调后端接口 GET /doctor/v1/messages（32 消息：预约/训练/异常提醒）
  return request<unknown>({ path: '/messages', data: params })
}
export function getUnreadCount() {
  // TODO: 联调后端接口 GET /doctor/v1/messages/unread-count（22 工作台未读数）
  return request<unknown>({ path: '/messages/unread-count' })
}

// ---------- 物品交接（33 页，module-inventory） ----------
export function getInventoryHandovers(params: unknown) {
  // TODO: 联调后端接口 GET /doctor/v1/inventory/handovers（33 交接记录）
  return request<unknown>({ path: '/inventory/handovers', data: params })
}
export function createInventoryHandover(data: unknown) {
  // TODO: 联调后端接口 POST /doctor/v1/inventory/handovers（33 新建交接）
  return request<void>({ path: '/inventory/handovers', method: 'POST', data })
}
