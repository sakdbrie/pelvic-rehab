// 原型图：28 患者详情页面（医生端）
// TODO: 联调后端接口 utils/api.ts getPatientDetail / getPatientCheckins / getPatientBladderRecords / getPatientAppointments / getPatientStats / verifyAppointment
interface InfoRow { k: string; v: string }
interface BladderLog { date: string; type: string; status: string; title: string; sub: string; tag: string }
interface ApptRow { date: string; type: string; area: string; count: string; title: string; sub: string; done: boolean }

// mock 数据（与原型 28 页一致）：
// TODO: 替换为接口数据
const MOCK_BASIC: InfoRow[] = [
  { k: '姓名', v: '王丽' }, { k: '性别', v: '女' }, { k: '出生年月日', v: '1994-03-15' },
  { k: '年龄', v: '32' }, { k: '联系电话', v: '138****0000' }, { k: '身高 / 体重', v: '162 cm / 55 kg' },
  { k: '既往运动情况', v: '每周跑步 3 次，瑜伽 2 次' }, { k: '婚姻状况', v: '已婚' },
  { k: '教育程度', v: '大学' }, { k: '从事职业', v: '全职类工作' },
]
const MOCK_HISTORY: InfoRow[] = [
  { k: '是否绝经', v: '否' }, { k: '月经周期', v: '28 天' }, { k: '持续时间', v: '5 天' },
  { k: '痛经', v: '无' }, { k: '末次月经', v: '2026-09-20' },
  { k: '女性性功能障碍', v: '未勾选' }, { k: '大便情况', v: '正常' }, { k: '小便情况', v: '尿失禁' },
  { k: '性生活频率', v: '2 次 / 月' }, { k: '冶游史', v: '无' }, { k: '手术史', v: '有' },
]
const MOCK_PREGNANCY: InfoRow[] = [
  { k: '分娩日期', v: '2020-06-15' }, { k: '怀孕 / 分娩 / 流产', v: '1 次 / 1 次 / 0 次' },
  { k: '分娩方式', v: '剖宫产' }, { k: '孕前 / 产前 / 增重', v: '52 kg / 65 kg / 13 Kg' },
]
const MOCK_CHECKINS: Record<string, { time: string; title: string; form: string; tag: string }[]> = {
  '2026-09-01': [{ time: '09:00', title: '3s慢肌训练', form: '语音视频 · 3分钟', tag: '已完成' }],
  '2026-09-02': [{ time: '20:00', title: '快肌训练', form: '语音视频 · 3分钟', tag: '已完成' }],
  '2026-09-11': [
    { time: '08:30', title: '3s慢肌训练', form: '语音视频 · 3分钟', tag: '已完成' },
    { time: '08:50', title: '腹式呼吸', form: '鼻吸嘴呼 · 5分钟', tag: '已完成' },
  ],
  '2026-09-14': [{ time: '19:00', title: '快肌训练', form: '语音视频 · 3分钟', tag: '已完成' }],
  '2026-09-23': [{ time: '09:00', title: '3s慢肌训练', form: '语音视频 · 3分钟', tag: '已完成' }],
  '2026-09-24': [{ time: '21:00', title: '快肌训练', form: '语音视频 · 3分钟', tag: '已完成' }],
  '2026-09-25': [
    { time: '08:00', title: '3s慢肌训练', form: '语音视频 · 3分钟', tag: '已完成' },
    { time: '08:20', title: '排气操', form: '屈膝压腹 · 交替蹬腿 · 5分钟', tag: '已完成' },
  ],
  '2026-09-26': [{ time: '20:30', title: '快肌训练', form: '语音视频 · 3分钟', tag: '已完成' }],
  '2026-09-28': [
    { time: '09:30', title: '3s慢肌训练', form: '语音视频 · 3分钟', tag: '已完成' },
    { time: '09:50', title: '基础核心激活', form: '臀桥 · 手膝对抗 · 8分钟', tag: '已完成' },
    { time: '21:00', title: '快肌训练', form: '语音视频 · 3分钟', tag: '已完成' },
  ],
  '2026-09-29': [
    { time: '10:00', title: '快肌训练', form: '语音视频 · 3分钟', tag: '已完成' },
    { time: '10:20', title: '臀肌激活', form: '蚌式开合 · 侧卧抬腿 · 6分钟', tag: '已完成' },
  ],
  '2026-09-30': [
    { time: '09:30', title: '3s慢肌训练', form: '语音视频 · 3分钟', tag: '已完成' },
    { time: '09:45', title: '腹式呼吸', form: '鼻吸嘴呼 · 5分钟', tag: '已完成' },
    { time: '15:00', title: '快肌训练', form: '语音视频 · 3分钟', tag: '已完成' },
    { time: '15:20', title: '凯格尔训练', form: '慢收缩慢放松 · 5分钟', tag: '已完成' },
  ],
}
const MOCK_BLADDER: BladderLog[] = [
  { date: '2026-09-30', type: 'urine', status: 'normal', title: '09-30 08:30 排尿', sub: '饮水量 250ml | 导尿量 150ml', tag: '排尿' },
  { date: '2026-09-30', type: 'urine', status: 'normal', title: '09-30 11:00 排尿', sub: '饮水量 200ml | 导尿量 0ml', tag: '排尿' },
  { date: '2026-09-30', type: 'urine', status: 'normal', title: '09-30 17:10 排尿', sub: '饮水量 180ml | 导尿量 0ml', tag: '排尿' },
  { date: '2026-09-30', type: 'urine', status: 'normal', title: '09-30 22:40 排尿', sub: '饮水量 120ml | 导尿量 0ml', tag: '夜尿' },
  { date: '2026-09-29', type: 'stool', status: 'normal', title: '09-29 09:10 排便', sub: '性状：正常 | 量：中等', tag: '排便' },
  { date: '2026-09-28', type: 'urine', status: 'normal', title: '09-28 15:40 排尿', sub: '饮水量 220ml | 导尿量 0ml', tag: '排尿' },
  { date: '2026-09-28', type: 'stool', status: 'abnormal', title: '09-28 20:30 排便', sub: '性状：稀软 | 状态：异常 | 其他：失禁', tag: '异常' },
  { date: '2026-09-27', type: 'urine', status: 'abnormal', title: '09-27 10:00 排尿', sub: '尿急 | 状态：异常', tag: '异常' },
]
const MOCK_APPTS: ApptRow[] = [
  { date: '2026-10-05', type: '盆底治疗', area: '东津院区', count: '6', title: '2026-10-05 09:40 盆底肌筋膜手法', sub: '盆底治疗 | 20分钟 | 东津院区', done: false },
  { date: '2026-10-07', type: '运动康复', area: '北院区', count: '8', title: '2026-10-07 14:00 产后运动康复', sub: '运动康复 | 40分钟 | 北院区', done: false },
  { date: '2026-09-28', type: '盆底治疗', area: '东津院区', count: '3', title: '2026-09-28 10:20 盆底生物反馈治疗', sub: '盆底治疗 | 20分钟 | 东津院区', done: true },
  { date: '2026-09-24', type: '理疗项目', area: '东津院区', count: '5', title: '2026-09-24 15:00 中频电疗', sub: '理疗项目 | 20分钟 | 东津院区', done: true },
  { date: '2026-09-20', type: '评估项目', area: '北院区', count: '6', title: '2026-09-20 09:00 盆底表面肌电评估', sub: '评估项目 | 20分钟 | 北院区', done: true },
]

function pad(n: number): string { return n < 10 ? '0' + n : '' + n }

Page({
  data: {
    patient: { name: '王丽', phone: '138****0000' },
    tab: 'info' as string,
    infoRows: { basic: MOCK_BASIC, history: MOCK_HISTORY, pregnancy: MOCK_PREGNANCY } as Record<string, InfoRow[]>,
    stats: { days: 11, count: 16, streak: 3 },
    calYear: 2026, calMonth: 9, selDate: '2026-09-30',
    calDays: [] as { day: number; date: string; off: boolean; hasRecord: boolean }[],
    dayRecords: [] as { time: string; title: string; form: string; tag: string }[],
    filter: { date: '全部时间', type: '全部类型', status: '全部状态' },
    dateOptions: ['全部时间'] as string[],
    typeOptions: ['全部类型', '排尿', '排便'],
    statusOptions: ['全部状态', '正常', '异常'],
    dateDdOpen: false, typeDdOpen: false, statusDdOpen: false,
    bladderLogs: MOCK_BLADDER as BladderLog[],
    filteredBladderLogs: MOCK_BLADDER as BladderLog[],
    apptFilter: { date: '全部时间', type: '全部类型', area: '全部院区' },
    apptDateOptions: ['全部时间'] as string[],
    apptTypeOptions: ['全部类型', '盆底治疗', '运动康复', '理疗项目', '评估项目'],
    apptAreaOptions: ['全部院区', '东津院区', '北院区'],
    apptDateDdOpen: false, apptTypeDdOpen: false, apptAreaDdOpen: false,
    appointments: MOCK_APPTS as ApptRow[],
    filteredAppointments: MOCK_APPTS as ApptRow[],
  },
  onLoad(query: Record<string, string>) {
    if (query.name) this.setData({ 'patient.name': query.name })
    const dates = MOCK_BLADDER.map((l) => l.date).filter((d, i, arr) => arr.indexOf(d) === i)
    const apptDates = MOCK_APPTS.map((a) => a.date).filter((d, i, arr) => arr.indexOf(d) === i)
    this.setData({ dateOptions: ['全部时间'].concat(dates), apptDateOptions: ['全部时间'].concat(apptDates) })
    this.renderCalendar()
    this.renderDayRecords()
  },
  onBack() {
    wx.navigateBack()
  },
  switchTab(e: any) {
    this.setData({ tab: e.currentTarget.dataset.key })
  },
  /* ---------- 打卡记录：日历 ---------- */
  renderCalendar() {
    const { calYear, calMonth, selDate } = this.data
    const first = new Date(calYear, calMonth - 1, 1)
    const startWeek = (first.getDay() + 6) % 7
    const daysInMon = new Date(calYear, calMonth, 0).getDate()
    const prevMonDays = new Date(calYear, calMonth - 1, 0).getDate()
    const calDays: { day: number; date: string; off: boolean; hasRecord: boolean }[] = []
    for (let i = startWeek - 1; i >= 0; i--) {
      calDays.push({ day: prevMonDays - i, date: '', off: true, hasRecord: false })
    }
    for (let day = 1; day <= daysInMon; day++) {
      const date = `${calYear}-${pad(calMonth)}-${pad(day)}`
      calDays.push({ day, date, off: false, hasRecord: !!MOCK_CHECKINS[date] })
    }
    const tail = (7 - (calDays.length % 7)) % 7
    for (let k = 1; k <= tail; k++) {
      calDays.push({ day: k, date: '', off: true, hasRecord: false })
    }
    this.setData({ calDays })
    // 打卡统计（基于当月 mock 记录计算，与原型一致）
    const monthPrefix = `${calYear}-${pad(calMonth)}-`
    let count = 0
    let days = 0
    Object.keys(MOCK_CHECKINS).forEach((d) => {
      if (d.indexOf(monthPrefix) === 0) {
        days++
        count += MOCK_CHECKINS[d].length
      }
    })
    let streak = 0
    for (let d = daysInMon; d >= 1; d--) {
      if (MOCK_CHECKINS[`${monthPrefix}${pad(d)}`]) streak++
      else if (streak > 0) break
    }
    this.setData({ stats: { days, count, streak } })
    void selDate
  },
  calNav(e: any) {
    const delta = Number(e.currentTarget.dataset.delta)
    const d = new Date(this.data.calYear, this.data.calMonth - 1 + delta, 1)
    const y = d.getFullYear()
    const m = d.getMonth() + 1
    const selDate = `${y}-${pad(m)}-01`
    this.setData({ calYear: y, calMonth: m, selDate })
    this.renderCalendar()
    this.renderDayRecords()
  },
  pickDay(e: any) {
    if (e.currentTarget.dataset.off) return
    this.setData({ selDate: e.currentTarget.dataset.date })
    this.renderCalendar()
    this.renderDayRecords()
  },
  renderDayRecords() {
    const records = MOCK_CHECKINS[this.data.selDate] || []
    this.setData({ dayRecords: records })
  },
  /* ---------- 膀胱监测：筛选 ---------- */
  toggleDateDd() { this.setData({ dateDdOpen: !this.data.dateDdOpen, typeDdOpen: false, statusDdOpen: false }) },
  toggleTypeDd() { this.setData({ typeDdOpen: !this.data.typeDdOpen, dateDdOpen: false, statusDdOpen: false }) },
  toggleStatusDd() { this.setData({ statusDdOpen: !this.data.statusDdOpen, dateDdOpen: false, typeDdOpen: false }) },
  pickDate(e: any) { this.setData({ 'filter.date': e.currentTarget.dataset.val, dateDdOpen: false }); this.applyBladderFilter() },
  pickType(e: any) { this.setData({ 'filter.type': e.currentTarget.dataset.val, typeDdOpen: false }); this.applyBladderFilter() },
  pickStatus(e: any) { this.setData({ 'filter.status': e.currentTarget.dataset.val, statusDdOpen: false }); this.applyBladderFilter() },
  applyBladderFilter() {
    const { date, type, status } = this.data.filter
    const logs = MOCK_BLADDER.filter((l) => {
      if (date !== '全部时间' && l.date !== date) return false
      if (type !== '全部类型') {
        if (type === '排尿' && l.type !== 'urine') return false
        if (type === '排便' && l.type !== 'stool') return false
      }
      if (status !== '全部状态') {
        if (status === '正常' && l.status !== 'normal') return false
        if (status === '异常' && l.status !== 'abnormal') return false
      }
      return true
    })
    this.setData({ filteredBladderLogs: logs })
  },
  /* ---------- 预约记录：筛选 ---------- */
  toggleApptDateDd() { this.setData({ apptDateDdOpen: !this.data.apptDateDdOpen, apptTypeDdOpen: false, apptAreaDdOpen: false }) },
  toggleApptTypeDd() { this.setData({ apptTypeDdOpen: !this.data.apptTypeDdOpen, apptDateDdOpen: false, apptAreaDdOpen: false }) },
  toggleApptAreaDd() { this.setData({ apptAreaDdOpen: !this.data.apptAreaDdOpen, apptDateDdOpen: false, apptTypeDdOpen: false }) },
  pickApptDate(e: any) { this.setData({ 'apptFilter.date': e.currentTarget.dataset.val, apptDateDdOpen: false }); this.applyApptFilter() },
  pickApptType(e: any) { this.setData({ 'apptFilter.type': e.currentTarget.dataset.val, apptTypeDdOpen: false }); this.applyApptFilter() },
  pickApptArea(e: any) { this.setData({ 'apptFilter.area': e.currentTarget.dataset.val, apptAreaDdOpen: false }); this.applyApptFilter() },
  applyApptFilter() {
    const { date, type, area } = this.data.apptFilter
    const list = MOCK_APPTS.filter((a) => {
      if (date !== '全部时间' && a.date !== date) return false
      if (type !== '全部类型' && a.type !== type) return false
      if (area !== '全部院区' && a.area !== area) return false
      return true
    })
    this.setData({ filteredAppointments: list })
  },
  /* ---------- 核销 ---------- */
  verifyAppt(e: any) {
    const index = e.currentTarget.dataset.index
    const appt = this.data.filteredAppointments[index]
    if (!appt || appt.done) return
    // 功能文档 28：点击"核销"跳出摄像头扫描二维码页面
    wx.scanCode({
      onlyFromCamera: true,
      success: () => {
        // TODO: 联调 verifyAppointment（utils/api.ts，扫描结果二维码令牌校验并核销）
        wx.showToast({ title: '核销成功', icon: 'success' })
      },
      fail: () => {},
    })
  },
})
