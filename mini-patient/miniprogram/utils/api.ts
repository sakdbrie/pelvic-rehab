// 接口层：按后端业务模块分组的接口函数（路径遵循 /api/patient/v1/**，开发方案 3.6）
// 后端已实现：module-auth 微信登录、module-diary、module-assessment、module-training、
// module-notify、module-appointment、module-patient 档案（docs/后端实现逻辑-小程序患者端.md）
import { request } from './request'

// ---------- 认证（module-auth，后端实现逻辑-小程序患者端.md 第 2 节） ----------
export interface WechatLoginResp {
  // #20 一人一号：openid 未绑定时 needBind=true + bindToken（前端弹绑定手机号弹窗，契约 #E）；已绑定直登
  needBind?: boolean
  bindToken?: string
  accessToken?: string
  refreshToken?: string
  expiresIn?: number
  hasPatientProfile?: boolean
  hasPhone?: boolean // #26：账号是否已有手机号（wechat/login 直登返回；needBind 恒 false）——直登无手机号时确认弹窗同样显示手机号项（#27）
}
export function wechatLogin(code: string) {
  return request<WechatLoginResp>({ path: '/auth/wechat/login', method: 'POST', data: { code }, needAuth: false })
}
export function sendSmsCode(phone: string, scene: 'LOGIN' | 'BIND_PHONE' = 'LOGIN') {
  // scene：BIND_PHONE 绑定手机号（契约 #C，不强制登录态，验证码登录下线后患者端仅此场景）；LOGIN 场景后端仍保留（冒烟脚本依赖），患者端不再调用
  return request<void>({ path: '/auth/sms-code', method: 'POST', data: { phone, scene }, needAuth: false })
}
/** #A：微信 getPhoneNumber 选号 code 换手机号（双凭证 #25：登录 token 或 needBind bindToken 二选一，白名单路径；真机选号/未认证小程序报错走手动输入兜底） */
export function getPhoneByCode(code: string, bindToken?: string) {
  const data: { code: string; bindToken?: string } = { code }
  if (bindToken) data.bindToken = bindToken
  return request<{ phone: string; phoneTaken: boolean }>({ path: '/auth/phone', method: 'POST', data })
}
/** #B：绑定/合并/换绑手机号（双模式：bindToken=未登录绑定；登录 token=02 页换绑；白名单路径） */
export interface BindPhoneResp {
  accessToken?: string
  refreshToken?: string
  expiresIn?: number
  merged?: boolean
  hasPatientProfile?: boolean
}
export function bindPhone(data: { phone: string; smsCode: string; bindToken?: string }) {
  // #28：不再传 phoneCode——选号 code 一次性，选号时已被 #A 消耗，后端 phoneCode 可空即跳过换号校验；归属由短信验证码证明
  return request<BindPhoneResp>({ path: '/auth/bind-phone', method: 'POST', data })
}
export interface AuthSessionResp {
  accountId: number
  hasPatientProfile: boolean
}
export function authSession() {
  // 登录态校验（登录页启动自动分流用）：需登录，401 由 request 层清 token 并回登录页
  // cache:false：会话校验必须实时，不走 GET 短缓存
  return request<AuthSessionResp>({ path: '/auth/session', needAuth: true, cache: false })
}
export function logout() {
  // TODO: 联调后端接口 POST /patient/v1/auth/logout（撤销当前会话，功能文档 16-03）
  return request<void>({ path: '/auth/logout', method: 'POST' })
}

// ---------- 患者档案（module-patient，第 3、18~21 节） ----------
export interface ProfileResp {
  patientId: number
  name: string
  gender: string
  birthYearMonth: string
  birthday?: string | null
  age?: number | null
  heightCm: number | null
  weightKg: number | null
  hospitalNo: string
  marriage: string
  education: string
  job: string
  phoneMask: string
  // 02-02：完整手机号（本人账号，后端 #18 新增；解密失败或非 11 位为 null，前端回退脱敏 phoneMask）
  phoneFull?: string | null
  exerciseHistory: string
  // 生活习惯（17 页只读展示/编辑回填；单位：抽烟 支/天、喝酒/茶咖啡 ml/天、久坐/久站 h/天）
  sitHours?: number | null
  standHours?: number | null
  drinkCount?: number | null
  smokeCount?: number | null
  teaCoffeeCount?: number | null
  // 18 病史回填/只读展示
  medicalHistory?: MedicalHistoryResp | null
  // 19 孕产情况回填/只读展示
  pregnancy?: PregnancyResp | null
}
export interface MedicalHistoryResp {
  menopause?: string | null
  cycleDays?: number | null
  menstruationDays?: number | null
  dysmenorrhea?: string | null
  menopauseAge?: number | null
  lastMenstrualYearMonth?: string | null
  stool?: string | null
  urine?: string | null
  sexFreq?: number | null
  sexFreqUnit?: string | null
  promiscuity?: string | null
  icd11Items?: string[] | null
  icd11Other?: string | null
  maleDysfunctionItems?: string[] | null
  maleDysfunctionOther?: string | null
  pastHistoryItems?: string[] | null
  pastHistoryOther?: string | null
  lapSurgery?: string | null
  lapSurgeryDate?: string | null
  pfdSurgery?: string | null
  pfdSurgeryDate?: string | null
  otherSurgery?: string | null
  otherSurgeryDate?: string | null
  prostateSurgery?: string | null
  prostateSurgeryDate?: string | null
  vasectomySurgery?: string | null
  vasectomySurgeryDate?: string | null
  rectalCancerSurgery?: string | null
  rectalCancerSurgeryDate?: string | null
}
export interface PregnancyResp {
  pregnant?: number | null
  delivery?: number | null
  abort?: number | null
  deliveryDate?: string | null
  deliveryMode?: string | null
  naturalType?: string | null
  painless?: string | null
  headDelivery?: string | null
  birthWeight?: number | null
  midwifery?: string | null
  preWeight?: number | null
  preBirthWeight?: number | null
  gainWeight?: number | null
  sleep?: string | null
  incontinence?: string | null
  stool?: string | null
  bp?: string | null
  bg?: string | null
  thyroid?: string | null
  lowBack?: string | null
  pubis?: string | null
  leg?: string | null
  morning?: string | null
  itch?: string | null
  diet?: string | null
  sex?: string | null
}
export function getMyProfile() {
  return request<ProfileResp>({ path: '/profile' })
}
export function savePersonalInfo(data: unknown) {
  return request<void>({ path: '/profile', method: 'POST', data })
}
export function saveBasicInfo(data: unknown) {
  return request<void>({ path: '/profile/basic', method: 'PUT', data })
}
export function saveMedicalHistory(data: unknown) {
  return request<void>({ path: '/profile/medical-history', method: 'PUT', data })
}
export function savePregnancy(data: unknown) {
  return request<void>({ path: '/profile/pregnancy', method: 'PUT', data })
}

// ---------- 排尿/排便日记（module-diary，第 5~8 节） ----------
export function submitUrinationRecord(data: unknown) {
  return request<number>({ path: '/diary/urination-records', method: 'POST', data })
}
export function submitDefecationRecord(data: unknown) {
  return request<number>({ path: '/diary/defecation-records', method: 'POST', data })
}
export interface DiaryRecordRow {
  recordId: number
  type: 'urine' | 'stool'
  time: string // YYYY-MM-DD HH:mm
  water: number | null
  urine: number | null
  leak: number | null
  catheter: number | null
  residual: number | null
  stoolType: string
  speed: string
  amount: string
  abnormal: boolean
}
export function getDiaryRecords(params: { date?: string; type?: string }) {
  return request<DiaryRecordRow[]>({ path: '/diary/records', data: params })
}
export interface DiaryDetailResp {
  cap: string
  lines: { label: string; value: string }[]
}
export function getDiaryRecordDetail(recordId: number, type: string) {
  return request<DiaryDetailResp>({ path: `/diary/records/${recordId}`, data: { type } })
}
export function deleteDiaryRecord(recordId: number, type: string) {
  // 修复：wx.request 对 DELETE 方法会把 data 放进请求体，后端 @RequestParam 只读 query
  // 导致 type 缺失被兜底成 500；改为显式拼接 query string
  return request<void>({ path: `/diary/records/${recordId}?type=${type}`, method: 'DELETE' })
}

// ---------- 自评量表（module-assessment，第 9~11 节） ----------
export interface ScaleSummary { id: number; name: string; last: string }
export function getScaleList() {
  return request<ScaleSummary[]>({ path: '/assessment/scales' })
}
export interface ScaleOption { id: number; text: string; score: number }
export interface ScaleRow { id: number; text: string }
export interface ScaleCol { id: number; text: string }
export interface ScaleQuestion {
  id: number
  /** 题号（沿用原表题号，如 ICIQ-SF 的 3~6） */
  no: string
  text: string
  type: '单选' | '多选' | '数值' | '文本' | '矩阵'
  required: boolean
  options: ScaleOption[]
  /** 矩阵题行/列（非矩阵题为空数组） */
  rows?: ScaleRow[]
  cols?: ScaleCol[]
}
export interface ScaleDetailResp {
  id: number
  name: string
  description: string
  questions: ScaleQuestion[]
}
export function getScaleDetail(scaleId: number) {
  return request<ScaleDetailResp>({ path: `/assessment/scales/${scaleId}` })
}
export interface SubmissionRow {
  id: number
  scaleId: number
  scaleName: string
  time: string // YYYY-MM-DD HH:mm
  status: string
  totalScore: number | null
  answeredCount: number
  questionCount: number
}
export function getMySubmissions(params: { status?: string; scaleId?: number }) {
  return request<SubmissionRow[]>({ path: '/assessment/submissions', data: params })
}
export interface SubmissionDetailResp {
  cap: string
  lines: { label: string; value: string }[]
  totalScore: number | null
  /** 标准分（SAS/SDS 等配置了标准分系数的量表） */
  standardScore?: number | null
  /** 维度得分（FSFI/PFDI-20/PFIQ-7/PSQI 等） */
  dimensions?: { name: string; score: number }[]
  /** 结果解读（分数段命中时返回） */
  interpretation?: string | null
}
export function getSubmissionDetail(submissionId: number) {
  return request<SubmissionDetailResp>({ path: `/assessment/submissions/${submissionId}` })
}
export interface AnswerPayload {
  questionId: number
  /** 矩阵题：行/列ID（非矩阵题不传） */
  rowId?: number
  colId?: number
  optionIds: number[]
  textValue?: string | null
}
export function saveSubmission(data: { scaleId: number; answers: AnswerPayload[] }) {
  return request<{ submissionId: number }>({ path: '/assessment/submissions', method: 'POST', data })
}
export function submitSubmission(submissionId: number, data: { answers: AnswerPayload[] }) {
  return request<void>({ path: `/assessment/submissions/${submissionId}/submit`, method: 'PUT', data })
}
export function deleteSubmission(submissionId: number) {
  return request<void>({ path: `/assessment/submissions/${submissionId}`, method: 'DELETE' })
}

// ---------- 训练打卡（module-training，第 12/13 节） ----------
export interface TrainingStats { days: number; count: number; streak: number }
export function getTrainingStats() {
  return request<TrainingStats>({ path: '/training/stats' })
}
export interface TrainingPlanResp {
  modules: {
    module: string // 运动训练 / 盆底训练
    categories: { id: number; name: string; contents: { id: number; name: string; form: string; durationSeconds: number | null }[] }[]
  }[]
}
export function getTrainingPlan() {
  return request<TrainingPlanResp>({ path: '/training/plan' })
}
export function getTrainingCheckinDates(year: number, month: number) {
  return request<string[]>({ path: '/training/checkin-dates', data: { year, month } })
}
export interface DayCheckinRow { time: string; title: string; form: string; tag: string }
export function getTrainingCheckins(date: string) {
  return request<DayCheckinRow[]>({ path: '/training/checkins', data: { date } })
}
export function reportVideoWatched(contentId: number) {
  return request<void>({ path: `/training/contents/${contentId}/watched`, method: 'POST' })
}
export interface TrainingContentDetail {
  id: number
  categoryId: number
  categoryName: string
  name: string
  form: string // 视频 / 音频 / 文本
  durationSeconds: number | null
  description: string
  url: string // 媒体地址（COS 地址）
  checkedToday: boolean // 今日是否已打卡该内容（每日刷新）
}
export function getTrainingContentDetail(contentId: number) {
  return request<TrainingContentDetail>({ path: `/training/contents/${contentId}` })
}

// ---------- 治疗预约（module-appointment，第 14~16 节） ----------
export interface PatientItemGroup {
  categoryId: number | null
  name: string
  rows: { id: number; name: string; durationMinutes: number; bookedCount: number }[]
}
export function getAppointmentItems() {
  return request<PatientItemGroup[]>({ path: '/appointment/items' })
}
export interface AppointmentItemDetail {
  id: number
  categoryId: number | null
  categoryName: string | null
  name: string
  durationMinutes: number
  description: string | null
  reservationType: string
  capacity: number
  enabled: boolean
}
export function getAppointmentItemDetail(itemId: number) {
  return request<AppointmentItemDetail>({ path: `/appointment/items/${itemId}` })
}
export interface SlotQueryResp {
  open: boolean
  date: string
  slots: { time: string; start: string; dis: boolean }[]
}
export function getAvailableSlots(params: { itemId: number; date: string }) {
  return request<SlotQueryResp>({ path: '/appointment/slots', data: params })
}
export function createAppointment(data: { itemId: number; date: string; startTime: string; area: string }) {
  return request<number>({ path: '/appointment', method: 'POST', data })
}
export interface MyAppointmentRow {
  id: number
  itemId: number
  date: string
  type: string
  itemName: string
  slotTime: string
  area: string
  status: string // 待就诊 / 已核销
}
export function getMyAppointments(params: { date?: string; type?: string }) {
  return request<MyAppointmentRow[]>({ path: '/appointment/mine', data: params })
}
export function cancelAppointment(appointmentId: number) {
  return request<void>({ path: `/appointment/${appointmentId}`, method: 'DELETE' })
}
export function getVerifyQrToken(appointmentId: number) {
  // cache:false：二维码 token 一次性且有有效期，不能复用短缓存
  return request<{ appointmentId: number; token: string }>({ path: `/appointment/${appointmentId}/qr-token`, cache: false })
}

// ---------- 消息提醒（module-notify，第 17 节） ----------
export interface MessageRow {
  id: number
  type: string // 预约提醒 / 训练提醒 / 异常提醒
  content: string
  tag: string
  tagType: string // '' / 'gray' / 'red'
}
export function getMyMessages() {
  return request<MessageRow[]>({ path: '/messages' })
}
export interface MessageDetail extends MessageRow {
  time: string // 发送时间 yyyy-MM-dd HH:mm
}
export function getMessageDetail(id: number) {
  return request<MessageDetail>({ path: `/messages/${id}` })
}

// ---------- 订阅消息（提醒推送，开发方案 3.9：一次性订阅） ----------
/**
 * 微信订阅消息模板 ID：需在公众平台申请一次性订阅模板后填入（与后端 pelvic.job.templates 对应）。
 * 用户勾选"总是保持以上选择"后再次调用不再弹窗、自动续订。
 */
export const SUBSCRIBE_TEMPLATES = {
  appointment: '', // 预约提醒模板
  training: '', // 训练提醒模板
  alert: '', // 异常提醒模板
}
export function subscribeMessage(templateId: string) {
  // 必须在用户点击行为中同步调用（微信要求）；模板 ID 未配置时不请求
  if (!templateId) return
  wx.requestSubscribeMessage({ tmplIds: [templateId] })
}
