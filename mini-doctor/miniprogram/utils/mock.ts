// 离线演示数据（基础页面阶段）
// 作用：后端未启动 / 不可达时（仅非 release 环境），由 request.ts 回退到本文件，保证 13 个基础页面可直接预览。
// 数据口径对齐 docs/数据库种子数据.sql / 数据库测试账号.sql / 数据库测试业务数据.sql；
// 正式联调时接口优先，本文件不参与真实业务；写操作（新增/编辑/删除/核销）在离线模式下统一提示需连接后端。
import { MOCK_TOKEN } from './config'
import type {
  ApptItemDetail,
  BladderRecordRow,
  DoctorApptCategory,
  DoctorMessageRow,
  MiniLoginResp,
  PatientApptRow,
  PatientCheckinRow,
  PatientDetail,
  PatientRow,
  PatientStats,
  ScaleManageDetail,
  ScaleManageRow,
  ScheduleDay,
  TrainingCategoryGroup,
  TrainingContentDetail,
  TrainingModuleGroup,
  WorkbenchSummary,
} from './api'

/* ---------- 通用时间工具（演示数据按"今天"动态生成，日历/统计随时打开都有内容） ---------- */
function pad(n: number): string { return n < 10 ? '0' + n : '' + n }
function fmtDate(d: Date): string { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
function daysAgo(n: number): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - n)
  return d
}

/* ---------- 21 登录 ---------- */
// 与 数据库测试账号.sql（陈医生/盆底康复科/D002）及后端实现逻辑文档 21 页 mock（刘医生/康复医学科/D002）保持一致
const MOCK_DOCTORS = [
  { name: '陈医生', department: '盆底康复科', doctorId: 'D002' },
  { name: '刘医生', department: '康复医学科', doctorId: 'D002' },
]

export function mockDoctorLogin(data: { name: string; department: string; doctorId: string }): MiniLoginResp {
  const hit = MOCK_DOCTORS.find(
    (d) => d.name === data.name.trim() && d.department === data.department.trim() && d.doctorId === data.doctorId.trim(),
  )
  if (!hit) {
    throw new Error('医生信息不存在，请核对后重试')
  }
  return {
    needBind: false,
    accessToken: MOCK_TOKEN,
    refreshToken: 'mock-refresh-token',
    expiresIn: 0,
    account: { accountId: 2, nickname: hit.name },
    user: { userId: '2', roleCode: 'DOCTOR', roleName: '医生', permissions: [] },
    hasPatientProfile: false,
  }
}

/* ---------- 22 工作台 ---------- */
export function mockWorkbenchSummary(): WorkbenchSummary {
  const info = wx.getStorageSync('doctorLoginInfo') || {}
  return {
    doctorName: info.name || '陈医生',
    department: info.department || '盆底康复科',
    unread: mockDoctorMessages().length,
  }
}

/* ---------- 23/24 训练内容管理（对齐 数据库测试业务数据.sql 第 2 节） ---------- */
interface MockTrainingCategory { id: number; name: string; module: string; contents: TrainingContentDetail[] }

function content(
  id: number, categoryId: number, categoryName: string, name: string, form: string, durationSeconds: number, description: string,
): TrainingContentDetail {
  return { id, categoryId, categoryName, name, form, durationSeconds, description, url: '' }
}

const MOCK_TRAINING: MockTrainingCategory[] = [
  {
    id: 1, name: '产后便秘', module: '运动训练', contents: [
      content(1, 1, '产后便秘', '饮水计划', '文本', 120, '分时段定量饮水，软化粪便'),
      content(2, 1, '产后便秘', '腹部按摩', '音频', 300, '顺时针按摩腹部，促进肠蠕动'),
      content(3, 1, '产后便秘', '腹式呼吸', '音频', 300, '鼻吸嘴呼 · 吸气腹部隆起，呼气收紧下腹'),
    ],
  },
  {
    id: 2, name: '腹直肌分离', module: '运动训练', contents: [
      content(4, 2, '腹直肌分离', '腹式呼吸', '音频', 300, '鼻吸嘴呼 · 激活腹壁深层肌群'),
      content(5, 2, '腹直肌分离', '基础核心激活', '音频', 480, '90-90训练 · 臀桥 · 手膝对抗'),
    ],
  },
  {
    id: 3, name: '压力性尿失禁', module: '运动训练', contents: [
      content(6, 3, '压力性尿失禁', '臀肌激活', '音频', 360, '零基础臀桥 · 蚌式开合 · 侧卧抬腿'),
      content(7, 3, '压力性尿失禁', '控尿咳嗽反射训练', '音频', 300, '快吸快呼 · 慢吸紧呼，提升控尿反射'),
    ],
  },
  {
    id: 4, name: '盆底肌高张 · 盆底疼痛', module: '运动训练', contents: [
      content(8, 4, '盆底肌高张 · 盆底疼痛', '盆底肌肌筋膜放松', '音频', 360, '腹式呼吸 + 20cm 小球松解会阴筋膜'),
    ],
  },
  {
    id: 5, name: '盆腔脏器脱垂', module: '运动训练', contents: [
      content(9, 5, '盆腔脏器脱垂', '凯格尔训练', '音频', 300, '慢收缩 · 慢放松，精准激活盆底慢肌纤维'),
    ],
  },
  {
    id: 6, name: '盆底肌感知训练', module: '盆底训练', contents: [
      content(10, 6, '盆底肌感知训练', '盆底肌在哪里', '文本', 0, '骨盆底的"吊床"结构 · 前至耻骨、后至尾骨、两侧连接坐骨'),
    ],
  },
  {
    id: 7, name: '视频跟练', module: '盆底训练', contents: [
      // 内容说明与动作要领合并存储（后端仅存 description 列），供 24 页回显拆分演示
      content(11, 7, '视频跟练', '三维腹式呼吸训练', '视频', 150,
        '跟随动画引导建立三维呼吸模式\n动作要领：取仰卧位，双膝屈曲，全身放松；用鼻缓慢吸气，腹部隆起；用嘴缓慢呼气，收紧下腹；保持节奏，每次 3~5 分钟'),
      content(12, 7, '视频跟练', '快肌训练', '视频', 180, '快速收缩快速放松'),
    ],
  },
]

export function mockTrainingCategories(): { modules: TrainingModuleGroup[] } {
  const modules: TrainingModuleGroup[] = ['运动训练', '盆底训练'].map((m) => ({
    module: m,
    categories: MOCK_TRAINING.filter((c) => c.module === m).map<TrainingCategoryGroup>((c) => ({
      id: c.id,
      name: c.name,
      contents: c.contents.map((ct) => ({
        id: ct.id, name: ct.name, form: ct.form, durationSeconds: ct.durationSeconds, published: true,
      })),
    })),
  }))
  return { modules }
}

export function mockTrainingContent(contentId: number): TrainingContentDetail {
  for (const c of MOCK_TRAINING) {
    const hit = c.contents.find((ct) => ct.id === contentId)
    if (hit) return hit
  }
  throw new Error('训练内容不存在')
}

/* ---------- 25/26 量表管理（对齐 数据库测试业务数据.sql 第 1 节） ---------- */
const MOCK_SCALE_NAMES = [
  '9个条目的患者健康问卷PHQ-9',
  'FSFI 女性性功能指数',
  'SAS、SDS焦虑抑郁自评量表',
  'Wexner 便秘评分',
  'Wexner大便失禁严重程度',
  '爱丁堡产后抑郁量表EPDS',
  '膀胱过度活动症评分 (OABSS) 问卷表',
  '广泛性焦虑障碍量表GAD7',
  '国际勃起功能指数（IIEF-5）调查问卷',
  '国际尿失禁咨询委员会尿失禁问卷表简表ICIQ-SF',
  '国际前列腺症状评分表（IPSS）',
  '尿失禁生活质量问卷IQOL',
  '盆底功能障碍问卷简表PFDI-20',
  '盆底障碍影响简易问卷（PFIQ-7）',
  '盆腔脏器脱垂、尿失禁性功能问卷(PISQ-12)',
  '匹兹堡睡眠质量指数PSQI',
]

// GAD-7 七道题（题号 8 → 编码 S0008），每题 4 个选项，分值 0/1/2/3
const GAD7_TITLES = [
  '感到紧张、焦虑或不安',
  '难以停止或控制担忧',
  '对很多事情感到过度担忧',
  '难以放松',
  '因不安而无法静坐',
  '变得容易烦躁',
  '感到害怕，好像会发生可怕的事情',
]
const GAD7_OPTIONS = [
  { text: '完全没有', score: 0 },
  { text: '有几天', score: 1 },
  { text: '超过一半的日子', score: 2 },
  { text: '几乎每天', score: 3 },
]

export function mockScaleList(): ScaleManageRow[] {
  return MOCK_SCALE_NAMES.map((name, i) => ({
    id: i + 1,
    name,
    code: `S${String(i + 1).padStart(4, '0')}`,
    status: '已发布',
    questionCount: i + 1 === 8 ? GAD7_TITLES.length : 0,
    createTime: '2026-12-01 10:00:00',
  }))
}

export function mockScaleDetail(scaleId: number): ScaleManageDetail {
  const row = mockScaleList().find((s) => s.id === scaleId)
  if (!row) throw new Error('量表不存在')
  const isGad7 = row.code === 'S0008'
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    description: isGad7 ? '根据过去两周的困扰频率选择' : '',
    scoringNote: '',
    questions: isGad7
      ? GAD7_TITLES.map((title) => ({
          title, type: '单选', required: true,
          options: GAD7_OPTIONS.map((o) => ({ text: o.text, score: o.score })),
        }))
      : [],
  }
}

/* ---------- 27/28 患者管理（对齐 数据库测试患者账号.sql：王丽=3、张伟=4） ---------- */
const MOCK_PATIENTS: PatientRow[] = [
  { id: 3, name: '王丽', patientNo: 'P20260003', gender: '女', phoneMask: '137****7000' },
  { id: 4, name: '张伟', patientNo: 'P20260004', gender: '男', phoneMask: '137****7001' },
]

export function mockSearchPatients(name?: string): PatientRow[] {
  const kw = (name || '').trim().toLowerCase()
  return MOCK_PATIENTS.filter((p) => !kw || p.name.toLowerCase().indexOf(kw) > -1)
}

export function mockPatientDetail(patientId: number): PatientDetail {
  if (patientId === 4) {
    return {
      patientId: 4, name: '张伟', phoneMask: '137****7001',
      basic: [
        { k: '姓名', v: '张伟' }, { k: '性别', v: '男' }, { k: '出生年月', v: '1990-05' }, { k: '年龄', v: '36岁' },
        { k: '联系电话', v: '137****7001' }, { k: '身高', v: '175cm' }, { k: '体重', v: '70kg' },
        { k: '运动情况', v: '每周打球 2 次' }, { k: '婚姻状况', v: '已婚' }, { k: '教育程度', v: '大学' }, { k: '从事职业', v: '全职类工作' },
      ],
      history: [
        { k: '大便情况', v: '正常' }, { k: '小便情况', v: '正常' }, { k: '冶游史', v: '无' },
        { k: '手术史', v: '无' }, { k: '既往史', v: '无' },
      ],
      pregnancy: [],
    }
  }
  if (patientId !== 3) throw new Error('患者不存在')
  return {
    patientId: 3, name: '王丽', phoneMask: '137****7000',
    basic: [
      { k: '姓名', v: '王丽' }, { k: '性别', v: '女' }, { k: '出生年月', v: '1994-03' }, { k: '年龄', v: '32岁' },
      { k: '联系电话', v: '137****7000' }, { k: '身高', v: '162cm' }, { k: '体重', v: '55kg' },
      { k: '运动情况', v: '每周跑步 3 次，瑜伽 2 次' }, { k: '婚姻状况', v: '已婚' }, { k: '教育程度', v: '大学' }, { k: '从事职业', v: '全职类工作' },
    ],
    history: [
      { k: '是否绝经', v: '否' }, { k: '月经周期', v: '28天' }, { k: '月经持续天数', v: '5天' }, { k: '痛经', v: '无' },
      { k: '大便情况', v: '正常' }, { k: '小便情况', v: '尿失禁' }, { k: '性生活频率', v: '2次/月' },
      { k: '冶游史', v: '无' }, { k: '手术史', v: '有' }, { k: '既往史', v: '有' },
    ],
    pregnancy: [
      { k: '分娩日期', v: '2020-06-15' }, { k: '怀孕次数', v: '1次' }, { k: '分娩次数', v: '1次' }, { k: '流产次数', v: '0次' },
      { k: '分娩方式', v: '剖宫产' }, { k: '孕前体重', v: '52kg' }, { k: '产前体重', v: '65kg' }, { k: '孕期增重', v: '13kg' },
    ],
  }
}

// 打卡记录：按"今天往前 N 天"动态生成（王丽连续 5 天，张伟 2 天）
interface MockCheckin { patientId: number; dayOffset: number; time: string; title: string; form: string; tag: string }
const MOCK_CHECKINS: MockCheckin[] = [
  { patientId: 3, dayOffset: 0, time: '08:00', title: '凯格尔训练', form: '语音视频 · 5分钟', tag: '已完成' },
  { patientId: 3, dayOffset: 1, time: '19:30', title: '臀肌激活', form: '语音视频 · 6分钟', tag: '已完成' },
  { patientId: 3, dayOffset: 2, time: '07:50', title: '腹式呼吸', form: '语音视频 · 5分钟', tag: '已完成' },
  { patientId: 3, dayOffset: 3, time: '08:10', title: '凯格尔训练', form: '语音视频 · 5分钟', tag: '已完成' },
  { patientId: 3, dayOffset: 4, time: '20:00', title: '腹式呼吸', form: '语音视频 · 5分钟', tag: '已完成' },
  { patientId: 4, dayOffset: 0, time: '09:30', title: '盆底肌肌筋膜放松', form: '语音视频 · 6分钟', tag: '已完成' },
  { patientId: 4, dayOffset: 2, time: '09:00', title: '控尿咳嗽反射训练', form: '语音视频 · 5分钟', tag: '已完成' },
]

function checkinDate(c: MockCheckin): string { return fmtDate(daysAgo(c.dayOffset)) }

// 统计口径同患者端：本月打卡天数=当月有已完成打卡的去重日期数；本月训练次数=当月已完成打卡条数；
// 连续打卡天数=从今天（今天未打卡则从昨天）向前连续有打卡的天数
export function mockPatientStats(patientId: number): PatientStats {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth() + 1
  const mine = MOCK_CHECKINS.filter((c) => c.patientId === patientId)
  const dates: Record<string, boolean> = {}
  let count = 0
  mine.forEach((c) => {
    const d = daysAgo(c.dayOffset)
    if (d.getFullYear() === y && d.getMonth() + 1 === m) {
      dates[fmtDate(d)] = true
      count++
    }
  })
  const has = (date: string) => mine.some((c) => checkinDate(c) === date)
  let cursor = daysAgo(0)
  if (!has(fmtDate(cursor))) cursor = daysAgo(1)
  let streak = 0
  for (let i = 0; i < 60; i++) {
    if (!has(fmtDate(cursor))) break
    streak++
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1)
  }
  return { days: Object.keys(dates).length, count, streak }
}

export function mockCheckinDates(patientId: number, year: number, month: number): string[] {
  const prefix = `${year}-${pad(month)}-`
  const set: Record<string, boolean> = {}
  MOCK_CHECKINS.filter((c) => c.patientId === patientId).forEach((c) => {
    const date = checkinDate(c)
    if (date.indexOf(prefix) === 0) set[date] = true
  })
  return Object.keys(set).sort()
}

export function mockCheckinsByDate(patientId: number, date: string): PatientCheckinRow[] {
  return MOCK_CHECKINS
    .filter((c) => c.patientId === patientId && checkinDate(c) === date)
    .map<PatientCheckinRow>((c) => ({ time: c.time, title: c.title, form: c.form, tag: c.tag }))
}

// 膀胱监测记录（排尿 + 排便，时间倒序；异常 = 命中预警规则，如单次排尿量过少）
export function mockBladderRecords(patientId: number): BladderRecordRow[] {
  let rows: BladderRecordRow[] = []
  if (patientId === 3) {
    rows = [
      { recordId: 101, type: 'urine', time: `${fmtDate(daysAgo(0))} 07:30:00`, water: 200, urine: 350, leak: 0, catheter: 0, abnormal: false },
      { recordId: 102, type: 'urine', time: `${fmtDate(daysAgo(0))} 10:20:00`, water: 250, urine: 80, leak: 30, catheter: 0, abnormal: true },
      { recordId: 103, type: 'stool', time: `${fmtDate(daysAgo(0))} 11:05:00`, stoolType: '3型（软便）', speed: '正常', amount: '适量', abnormal: false },
      { recordId: 104, type: 'urine', time: `${fmtDate(daysAgo(1))} 08:00:00`, water: 300, urine: 320, leak: 0, catheter: 0, abnormal: false },
      { recordId: 105, type: 'urine', time: `${fmtDate(daysAgo(1))} 14:10:00`, water: 200, urine: 280, leak: 0, catheter: 0, abnormal: false },
      { recordId: 106, type: 'stool', time: `${fmtDate(daysAgo(1))} 16:40:00`, stoolType: '4型（光滑软便）', speed: '正常', amount: '适量', abnormal: false },
      { recordId: 107, type: 'urine', time: `${fmtDate(daysAgo(2))} 09:00:00`, water: 400, urine: 260, leak: 0, catheter: 0, abnormal: false },
      { recordId: 108, type: 'urine', time: `${fmtDate(daysAgo(2))} 21:00:00`, water: 150, urine: 90, leak: 20, catheter: 0, abnormal: true },
    ]
  } else if (patientId === 4) {
    rows = [
      { recordId: 201, type: 'urine', time: `${fmtDate(daysAgo(0))} 08:15:00`, water: 250, urine: 300, leak: 0, catheter: 0, abnormal: false },
      { recordId: 202, type: 'stool', time: `${fmtDate(daysAgo(1))} 09:00:00`, stoolType: '4型（光滑软便）', speed: '正常', amount: '适量', abnormal: false },
    ]
  }
  return rows.sort((a, b) => b.time.localeCompare(a.time))
}

// 患者预约记录（王丽：今日待就诊 + 已核销历史 + 后续待就诊；张伟：今日待就诊）
export function mockPatientAppointments(patientId: number): PatientApptRow[] {
  const today = fmtDate(daysAgo(0))
  const past = fmtDate(daysAgo(5))
  const future = fmtDate(daysAgo(-2))
  if (patientId === 3) {
    return [
      { id: 3003, date: future, type: '盆底治疗', itemName: '盆底生物反馈治疗', slotTime: '10:00-10:20', area: '东津院区', status: '待就诊' },
      { id: 3001, date: today, type: '盆底治疗', itemName: '盆底肌筋膜手法', slotTime: '09:00-09:20', area: '东津院区', status: '待就诊' },
      { id: 3002, date: past, type: '评估项目', itemName: '盆底功能评估（手测）', slotTime: '14:00-14:15', area: '东津院区', status: '已核销' },
    ]
  }
  if (patientId === 4) {
    return [
      { id: 3004, date: today, type: '评估项目', itemName: '盆底功能评估（手测）', slotTime: '10:00-10:15', area: '东津院区', status: '待就诊' },
    ]
  }
  return []
}

/* ---------- 29 排班管理 ---------- */
export function mockScheduleByDate(date: string): ScheduleDay {
  const p = date.split('-').map((n) => Number(n))
  const day = new Date(p[0], p[1] - 1, p[2])
  const weekday = day.getDay()
  // 默认规则：周一至周五开放、周六日关闭
  const open = weekday !== 0 && weekday !== 6
  const today = fmtDate(daysAgo(0))
  const appointments = date === today
    ? [
        { appointmentId: 3001, name: '王丽', item: '盆底肌筋膜手法', time: '09:00-09:20', loc: '东津院区', done: false, status: '待就诊' },
        { appointmentId: 3004, name: '张伟', item: '盆底功能评估（手测）', time: '10:00-10:15', loc: '东津院区', done: false, status: '待就诊' },
      ]
    : []
  return { date, open, appointments }
}

/** 有预约的日期列表（口径与 mockScheduleByDate 一致：演示数据仅今天有预约） */
export function mockScheduleAppointmentDates(): string[] {
  return [fmtDate(daysAgo(0))]
}

/* ---------- 30/31 预约管理（对齐 数据库测试业务数据.sql 第 3 节） ---------- */
interface MockItemDef { id: number; categoryId: number; categoryName: string; name: string; durationMinutes: number }
const MOCK_ITEM_DEFS: MockItemDef[] = [
  { id: 1, categoryId: 1, categoryName: '盆底治疗', name: '盆底肌筋膜手法', durationMinutes: 20 },
  { id: 2, categoryId: 1, categoryName: '盆底治疗', name: '盆底生物反馈治疗', durationMinutes: 20 },
  { id: 3, categoryId: 1, categoryName: '盆底治疗', name: '盆底磁刺激治疗', durationMinutes: 20 },
  { id: 4, categoryId: 2, categoryName: '运动康复', name: '产后运动康复', durationMinutes: 40 },
  { id: 5, categoryId: 2, categoryName: '运动康复', name: '体态调整运动康复', durationMinutes: 40 },
  { id: 6, categoryId: 2, categoryName: '运动康复', name: '运动康复团课', durationMinutes: 40 },
  { id: 7, categoryId: 3, categoryName: '理疗项目', name: '中频电疗', durationMinutes: 20 },
  { id: 8, categoryId: 3, categoryName: '理疗项目', name: '针灸治疗', durationMinutes: 25 },
  { id: 9, categoryId: 3, categoryName: '理疗项目', name: '超声治疗', durationMinutes: 10 },
  { id: 10, categoryId: 3, categoryName: '理疗项目', name: '中药熏洗', durationMinutes: 20 },
  { id: 11, categoryId: 3, categoryName: '理疗项目', name: '超短波', durationMinutes: 20 },
  { id: 12, categoryId: 4, categoryName: '评估项目', name: '盆底功能评估（手测）', durationMinutes: 15 },
  { id: 13, categoryId: 4, categoryName: '评估项目', name: '盆底表面肌电评估', durationMinutes: 20 },
]
const MOCK_CATEGORY_IDS = [1, 2, 3, 4]
const MOCK_CATEGORY_NAMES: Record<number, string> = { 1: '盆底治疗', 2: '运动康复', 3: '理疗项目', 4: '评估项目' }

export function mockAppointmentCategories(): DoctorApptCategory[] {
  return MOCK_CATEGORY_IDS.map((categoryId) => ({
    categoryId,
    name: MOCK_CATEGORY_NAMES[categoryId],
    items: MOCK_ITEM_DEFS.filter((it) => it.categoryId === categoryId).map((it) => ({
      id: it.id, name: it.name, durationMinutes: it.durationMinutes, reservationType: '单独预约', capacity: 1, enabled: true,
    })),
  }))
}

export function mockAppointmentItemDetail(itemId: number): ApptItemDetail {
  const def = MOCK_ITEM_DEFS.find((it) => it.id === itemId)
  if (!def) throw new Error('项目不存在')
  return {
    id: def.id, categoryId: def.categoryId, categoryName: def.categoryName, name: def.name,
    durationMinutes: def.durationMinutes, description: '', reservationType: '单独预约', capacity: 1, enabled: true,
  }
}

/* ---------- 32 消息提醒（演示数据额外带 patientId/patientName，便于离线时从提醒跳转患者详情） ---------- */
export function mockDoctorMessages(): DoctorMessageRow[] {
  return [
    {
      id: 1, type: '预约提醒', content: '王丽 预约了 盆底肌筋膜手法（今日 09:00 东津院区），请提前做好准备',
      tag: '待就诊', tagType: '', patientId: 3, patientName: '王丽',
    },
    {
      id: 2, type: '异常提醒', content: '王丽 的排尿记录出现异常（单次排尿量过少），请注意观察',
      tag: '异常', tagType: 'red', patientId: 3, patientName: '王丽',
    },
    {
      id: 3, type: '系统通知', content: '本周六排班调整：东津院区盆底康复门诊停诊一天，请知悉',
      tag: '通知', tagType: 'gray',
    },
  ]
}
