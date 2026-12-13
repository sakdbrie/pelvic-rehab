// 接口层骨架：按后端业务模块分组的接口函数（路径遵循 /api/patient/v1/**，开发方案 3.6）
// 后端对应模块尚未实现（module-diary/assessment/training/appointment/notify 等，开发方案 3.10 批次），
// 页面当前使用本地 mock 数据（标注 // TODO: 替换为接口数据），本文件的函数全部待联调。
import { request } from './request'

// ---------- 认证（module-auth 扩展，开发方案 3.5） ----------
export interface WechatLoginResp {
  accessToken: string
  needBind?: boolean
}
export function wechatLogin(code: string) {
  // TODO: 联调后端接口 POST /patient/v1/auth/wechat/login
  return request<WechatLoginResp>({ path: '/auth/wechat/login', method: 'POST', data: { code }, needAuth: false })
}
export function sendSmsCode(phone: string) {
  // TODO: 联调后端接口 POST /patient/v1/auth/sms-code
  return request<void>({ path: '/auth/sms-code', method: 'POST', data: { phone }, needAuth: false })
}
export function bindBySms(phone: string, smsCode: string) {
  // TODO: 联调后端接口 POST /patient/v1/auth/bind-phone（患者绑定已有账号）
  return request<WechatLoginResp>({ path: '/auth/bind-phone', method: 'POST', data: { phone, smsCode }, needAuth: false })
}

// ---------- 患者档案（module-patient 扩展） ----------
export function getMyProfile() {
  // TODO: 联调后端接口 GET /patient/v1/profile
  return request<unknown>({ path: '/profile' })
}
export function savePersonalInfo(data: unknown) {
  // TODO: 联调后端接口 POST /patient/v1/profile（02 个人信息页：必填+补充信息，保存后新增患者）
  return request<void>({ path: '/profile', method: 'POST', data })
}
export function saveBasicInfo(data: unknown) {
  // TODO: 联调后端接口 PUT /patient/v1/profile/basic（17 基本信息）
  return request<void>({ path: '/profile/basic', method: 'PUT', data })
}
export function saveMedicalHistory(data: unknown) {
  // TODO: 联调后端接口 PUT /patient/v1/profile/medical-history（18 病史）
  return request<void>({ path: '/profile/medical-history', method: 'PUT', data })
}
export function savePregnancy(data: unknown) {
  // TODO: 联调后端接口 PUT /patient/v1/profile/pregnancy（19 孕产情况，仅女性）
  return request<void>({ path: '/profile/pregnancy', method: 'PUT', data })
}

// ---------- 排尿/排便日记（module-diary，开发方案 3.10 第 2 批） ----------
export function submitUrinationRecord(data: unknown) {
  // TODO: 联调后端接口 POST /patient/v1/diary/urination-records（04-1 排尿日记提交）
  return request<void>({ path: '/diary/urination-records', method: 'POST', data })
}
export function submitDefecationRecord(data: unknown) {
  // TODO: 联调后端接口 POST /patient/v1/diary/defecation-records（04-2 排便日记提交）
  return request<void>({ path: '/diary/defecation-records', method: 'POST', data })
}
export function getDiaryRecords(params: unknown) {
  // TODO: 联调后端接口 GET /patient/v1/diary/records（05 历史记录：时间/类型筛选）
  return request<unknown>({ path: '/diary/records', data: params })
}
export function getDiaryRecordDetail(recordId: string) {
  // TODO: 联调后端接口 GET /patient/v1/diary/records/{recordId}（06 历史记录详情）
  return request<unknown>({ path: `/diary/records/${recordId}` })
}
export function deleteDiaryRecord(recordId: string) {
  // TODO: 联调后端接口 DELETE /patient/v1/diary/records/{recordId}（06 删除记录）
  return request<void>({ path: `/diary/records/${recordId}`, method: 'DELETE' })
}

// ---------- 自评量表（module-assessment，开发方案 3.10 第 3 批） ----------
export function getScaleList() {
  // TODO: 联调后端接口 GET /patient/v1/assessment/scales（07 新建记录：全部量表）
  return request<unknown>({ path: '/assessment/scales' })
}
export function getScaleDetail(scaleId: string) {
  // TODO: 联调后端接口 GET /patient/v1/assessment/scales/{scaleId}（08 量表题目与选项）
  return request<unknown>({ path: `/assessment/scales/${scaleId}` })
}
export function getMySubmissions(params: unknown) {
  // TODO: 联调后端接口 GET /patient/v1/assessment/submissions（07 历史记录 + 20 草稿箱，按状态筛选）
  return request<unknown>({ path: '/assessment/submissions', data: params })
}
export function getSubmissionDetail(submissionId: string) {
  // TODO: 联调后端接口 GET /patient/v1/assessment/submissions/{submissionId}（09 量表查看）
  return request<unknown>({ path: `/assessment/submissions/${submissionId}` })
}
export function saveSubmission(data: unknown) {
  // TODO: 联调后端接口 POST /patient/v1/assessment/submissions（08 保存：状态"未完成"，草稿箱可见）
  return request<unknown>({ path: '/assessment/submissions', method: 'POST', data })
}
export function submitSubmission(submissionId: string, data: unknown) {
  // TODO: 联调后端接口 PUT /patient/v1/assessment/submissions/{submissionId}/submit（08 提交：状态"已完成"、算总分）
  return request<unknown>({ path: `/assessment/submissions/${submissionId}/submit`, method: 'PUT', data })
}
export function deleteSubmission(submissionId: string) {
  // TODO: 联调后端接口 DELETE /patient/v1/assessment/submissions/{submissionId}（09/20 删除）
  return request<void>({ path: `/assessment/submissions/${submissionId}`, method: 'DELETE' })
}

// ---------- 训练打卡（module-training，开发方案 3.10 第 4 批） ----------
export function getTrainingStats() {
  // TODO: 联调后端接口 GET /patient/v1/training/stats（10 本月打卡天数/训练次数/连续天数）
  return request<unknown>({ path: '/training/stats' })
}
export function getTrainingCheckins(params: unknown) {
  // TODO: 联调后端接口 GET /patient/v1/training/checkins（10 打卡记录：按日期）
  return request<unknown>({ path: '/training/checkins', data: params })
}
export function getTrainingDayContents(dayNo: number) {
  // TODO: 联调后端接口 GET /patient/v1/training/days/{dayNo}/contents（10/11 训练内容与视频）
  return request<unknown>({ path: `/training/days/${dayNo}/contents` })
}
export function reportVideoWatched(contentId: string) {
  // TODO: 联调后端接口 POST /patient/v1/training/contents/{contentId}/watched（11 完整播放即打卡成功）
  return request<void>({ path: `/training/contents/${contentId}/watched`, method: 'POST' })
}

// ---------- 治疗预约（module-appointment，开发方案 3.10 第 6 批） ----------
export function getAppointmentItems() {
  // TODO: 联调后端接口 GET /patient/v1/appointment/items（12 预约项目）
  return request<unknown>({ path: '/appointment/items' })
}
export function getAvailableSlots(params: unknown) {
  // TODO: 联调后端接口 GET /patient/v1/appointment/slots（13 可预约时段，含单独项目冲突规则）
  return request<unknown>({ path: '/appointment/slots', data: params })
}
export function createAppointment(data: unknown) {
  // TODO: 联调后端接口 POST /patient/v1/appointment（13 新建预约）
  return request<void>({ path: '/appointment', method: 'POST', data })
}
export function getMyAppointments(params: unknown) {
  // TODO: 联调后端接口 GET /patient/v1/appointment/mine（12 我的预约，按时间/项目筛选）
  return request<unknown>({ path: '/appointment/mine', data: params })
}
export function cancelAppointment(appointmentId: string) {
  // TODO: 联调后端接口 DELETE /patient/v1/appointment/{appointmentId}（12 右滑取消预约）
  return request<void>({ path: `/appointment/${appointmentId}`, method: 'DELETE' })
}
export function getVerifyQrToken(appointmentId: string) {
  // TODO: 联调后端接口 GET /patient/v1/appointment/{appointmentId}/qr-token（14 核销二维码，5 分钟刷新）
  return request<unknown>({ path: `/appointment/${appointmentId}/qr-token` })
}

// ---------- 消息提醒（module-notify，开发方案 3.10 第 5 批） ----------
export function getMyMessages(params: unknown) {
  // TODO: 联调后端接口 GET /patient/v1/messages（15 消息：预约/训练/异常提醒）
  return request<unknown>({ path: '/messages', data: params })
}
export function subscribeMessage(templateId: string) {
  // TODO: 订阅消息授权请求（开发方案 3.9：一次性订阅，需先申请模板）
  return wx.requestSubscribeMessage({ tmplIds: [templateId] })
}
