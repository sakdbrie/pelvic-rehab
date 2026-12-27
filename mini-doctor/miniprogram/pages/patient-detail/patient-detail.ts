// 原型图：28 患者详情页面（医生端）
// 行为依据：功能文档 28（基本信息/打卡记录/膀胱监测/预约记录四页签；核销扫码）
// 四个页签均已接后端接口（/doctor/v1/patients/{id} 系列）
import {
  BladderRecordRow,
  getPatientAppointments,
  getPatientBladderRecords,
  getPatientCheckinDates,
  getPatientCheckins,
  getPatientDetail,
  getPatientStats,
  PatientApptRow,
  PatientCheckinRow,
  PatientInfoLine,
  verifyAppointment,
} from '../../utils/api'

interface BladderLog { key: string; id: number; date: string; type: string; status: string; title: string; sub: string; tag: string }
interface ApptRow { id: number; date: string; type: string; area: string; title: string; sub: string; done: boolean }
interface CalDay { key: string; day: number; date: string; off: boolean; hasRecord: boolean }
interface BladderOverview { urinePerDay: number; stoolPerDay: number; urineAvg: number; waterPerDay: number }

function pad(n: number): string { return n < 10 ? '0' + n : '' + n }
function fmtDate(d: Date): string { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
function safeDecode(v: string): string {
  try {
    return decodeURIComponent(v)
  } catch (e) {
    return v
  }
}
// 日均保留 1 位小数（如 0.9），整数则直接显示整数
function round1(n: number): number { return Math.round(n * 10) / 10 }

Page({
  data: {
    patientId: 0,
    patient: { name: '', phone: '' },
    tab: 'info' as string,
    infoRows: { basic: [], history: [], pregnancy: [] } as Record<string, PatientInfoLine[]>,
    stats: { days: 0, count: 0, streak: 0 },
    calYear: 2026, calMonth: 9, selDate: '',
    calDays: [] as CalDay[],
    dayRecords: [] as PatientCheckinRow[],
    filter: { date: '全部时间', type: '全部类型', status: '全部状态' },
    dateOptions: ['全部时间'] as string[],
    typeOptions: ['全部类型', '排尿', '排便'],
    statusOptions: ['全部状态', '正常', '异常'],
    dateDdOpen: false, typeDdOpen: false, statusDdOpen: false,
    bladderLogs: [] as BladderLog[],
    filteredBladderLogs: [] as BladderLog[],
    bladderLoading: false,
    bladderOverview: { urinePerDay: 0, stoolPerDay: 0, urineAvg: 0, waterPerDay: 0 } as BladderOverview,
    apptFilter: { date: '全部时间', type: '全部类型', area: '全部院区' },
    apptDateOptions: ['全部时间'] as string[],
    apptTypeOptions: ['全部类型'] as string[],
    apptAreaOptions: ['全部院区'] as string[],
    apptDateDdOpen: false, apptTypeDdOpen: false, apptAreaDdOpen: false,
    appointments: [] as ApptRow[],
    filteredAppointments: [] as ApptRow[],
  },
  onLoad(query: Record<string, string>) {
    const now = new Date()
    const today = fmtDate(now)
    this.setData({
      patientId: Number(query.patientId) || 0,
      'patient.name': query.name ? safeDecode(query.name) : '',
      calYear: now.getFullYear(),
      calMonth: now.getMonth() + 1,
      selDate: today,
    })
    if (!this.data.patientId) {
      // 缺少患者ID（如消息占位跳转）：仅渲染空页面骨架，不请求数据
      this.renderCalendar({})
      return
    }
    this.loadBasicInfo()
    this.loadStats()
    this.loadCheckinDates()
    this.loadDayRecords()
    this.loadBladder()
    this.loadAppointments()
  },
  onBack() {
    wx.navigateBack()
  },
  switchTab(e: any) {
    this.setData({ tab: e.currentTarget.dataset.key })
  },

  /* ---------- 基本信息（GET /patients/{id}） ---------- */
  loadBasicInfo() {
    getPatientDetail(this.data.patientId)
      .then((detail) => {
        this.setData({
          'patient.name': detail.name || this.data.patient.name,
          'patient.phone': detail.phoneMask || '',
          infoRows: {
            basic: detail.basic || [],
            history: detail.history || [],
            pregnancy: detail.pregnancy || [],
          },
        })
      })
      .catch(() => {})
  },

  /* ---------- 打卡记录（stats + checkin-dates 日历标记 + checkins 当日记录） ---------- */
  loadStats() {
    getPatientStats(this.data.patientId)
      .then((stats) => this.setData({ stats: { days: stats.days || 0, count: stats.count || 0, streak: stats.streak || 0 } }))
      .catch(() => {})
  },
  loadCheckinDates() {
    const { calYear, calMonth } = this.data
    const year = calYear
    const month = calMonth
    getPatientCheckinDates(this.data.patientId, year, month)
      .then((dates) => {
        // 已切换月份则丢弃过期响应
        if (year !== this.data.calYear || month !== this.data.calMonth) return
        const set: Record<string, boolean> = {}
        ;(dates || []).forEach((d) => { set[d] = true })
        this.renderCalendar(set)
      })
      .catch(() => this.renderCalendar({}))
  },
  renderCalendar(hasRecordSet: Record<string, boolean>) {
    const { calYear, calMonth } = this.data
    const first = new Date(calYear, calMonth - 1, 1)
    const startWeek = (first.getDay() + 6) % 7
    const daysInMon = new Date(calYear, calMonth, 0).getDate()
    const prevMonDays = new Date(calYear, calMonth - 1, 0).getDate()
    const calDays: CalDay[] = []
    for (let i = startWeek - 1; i >= 0; i--) {
      const day = prevMonDays - i
      calDays.push({ key: `p${day}`, day, date: '', off: true, hasRecord: false })
    }
    for (let day = 1; day <= daysInMon; day++) {
      const date = `${calYear}-${pad(calMonth)}-${pad(day)}`
      calDays.push({ key: date, day, date, off: false, hasRecord: !!hasRecordSet[date] })
    }
    const tail = (7 - (calDays.length % 7)) % 7
    for (let k = 1; k <= tail; k++) {
      calDays.push({ key: `n${k}`, day: k, date: '', off: true, hasRecord: false })
    }
    this.setData({ calDays })
  },
  calNav(e: any) {
    const delta = Number(e.currentTarget.dataset.delta)
    const d = new Date(this.data.calYear, this.data.calMonth - 1 + delta, 1)
    const y = d.getFullYear()
    const m = d.getMonth() + 1
    this.setData({ calYear: y, calMonth: m, selDate: `${y}-${pad(m)}-01` })
    this.loadCheckinDates()
    this.loadDayRecords()
  },
  pickDay(e: any) {
    const date = e.currentTarget.dataset.date
    // 上/下月补齐格与休息日没有日期，忽略
    if (!date) return
    if (date === this.data.selDate) return
    this.setData({ selDate: date })
    this.loadDayRecords()
  },
  loadDayRecords() {
    const date = this.data.selDate
    getPatientCheckins(this.data.patientId, date)
      .then((rows) => {
        if (date !== this.data.selDate) return
        this.setData({ dayRecords: rows || [] })
      })
      .catch(() => {
        if (date === this.data.selDate) this.setData({ dayRecords: [] })
      })
  },

  /* ---------- 膀胱监测（GET /patients/{id}/bladder-records） ---------- */
  // 一次拉取全部记录，筛选在本地完成：保证"筛选时间"下拉选项不随筛选结果丢失
  loadBladder() {
    if (!this.data.patientId) return
    this.setData({ bladderLoading: true })
    getPatientBladderRecords(this.data.patientId, {})
      .then((rows) => {
        const list = rows || []
        const logs = list.map((r) => this.toBladderLog(r))
        const dates = Array.from(new Set(logs.map((l) => l.date).filter((d) => !!d))).sort().reverse()
        const dateOptions = ['全部时间'].concat(dates)
        // 重新加载后若当前所选日期已不存在，回到"全部时间"
        const curDate = dateOptions.indexOf(this.data.filter.date) > -1 ? this.data.filter.date : '全部时间'
        this.setData({
          bladderLogs: logs,
          dateOptions,
          'filter.date': curDate,
          bladderLoading: false,
          bladderOverview: this.computeBladderOverview(list),
        })
        this.applyBladderFilter()
      })
      .catch(() => this.setData({ bladderLoading: false }))
  },
  // 近 7 日概览：按最近 7 个自然日统计（含无记录日）
  computeBladderOverview(rows: BladderRecordRow[]): BladderOverview {
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    start.setDate(start.getDate() - 6)
    const startStr = fmtDate(start)
    const endStr = fmtDate(new Date())
    let urineCount = 0
    let stoolCount = 0
    let urineSum = 0
    let waterSum = 0
    rows.forEach((r) => {
      const date = String(r.time || '').replace('T', ' ').substring(0, 10)
      if (!date || date < startStr || date > endStr) return
      if (r.type === 'urine') {
        urineCount++
        urineSum += Number(r.urine) || 0
        waterSum += Number(r.water) || 0
      } else if (r.type === 'stool') {
        stoolCount++
      }
    })
    return {
      urinePerDay: round1(urineCount / 7),
      stoolPerDay: round1(stoolCount / 7),
      urineAvg: urineCount ? Math.round(urineSum / urineCount) : 0,
      waterPerDay: Math.round(waterSum / 7),
    }
  },
  toBladderLog(r: BladderRecordRow): BladderLog {
    const dt = String(r.time || '').replace('T', ' ').substring(5, 16)
    if (r.type === 'urine') {
      return {
        key: `urine-${r.recordId}`,
        id: r.recordId,
        date: String(r.time || '').replace('T', ' ').substring(0, 10),
        type: 'urine',
        status: r.abnormal ? 'abnormal' : 'normal',
        title: `${dt} 排尿`,
        sub: `饮水量 ${r.water || 0}ml | 导尿量 ${r.catheter || 0}ml`,
        tag: r.abnormal ? '异常' : '排尿',
      }
    }
    return {
      key: `stool-${r.recordId}`,
      id: r.recordId,
      date: String(r.time || '').replace('T', ' ').substring(0, 10),
      type: 'stool',
      status: r.abnormal ? 'abnormal' : 'normal',
      title: `${dt} 排便`,
      sub: `性状：${r.stoolType || '—'} | 量：${r.amount || '—'}`,
      tag: r.abnormal ? '异常' : '排便',
    }
  },
  toggleDateDd() { this.setData({ dateDdOpen: !this.data.dateDdOpen, typeDdOpen: false, statusDdOpen: false }) },
  toggleTypeDd() { this.setData({ typeDdOpen: !this.data.typeDdOpen, dateDdOpen: false, statusDdOpen: false }) },
  toggleStatusDd() { this.setData({ statusDdOpen: !this.data.statusDdOpen, dateDdOpen: false, typeDdOpen: false }) },
  pickDate(e: any) { this.setData({ 'filter.date': e.currentTarget.dataset.val, dateDdOpen: false }); this.applyBladderFilter() },
  pickType(e: any) { this.setData({ 'filter.type': e.currentTarget.dataset.val, typeDdOpen: false }); this.applyBladderFilter() },
  pickStatus(e: any) { this.setData({ 'filter.status': e.currentTarget.dataset.val, statusDdOpen: false }); this.applyBladderFilter() },
  applyBladderFilter() {
    const { date, type, status } = this.data.filter
    const logs = this.data.bladderLogs.filter((l) => {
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

  /* ---------- 预约记录（GET /patients/{id}/appointments） ---------- */
  // 一次拉取全部预约，三个筛选条件在本地组合过滤：保证下拉选项始终来自全量数据
  loadAppointments() {
    if (!this.data.patientId) return
    getPatientAppointments(this.data.patientId, {})
      .then((rows) => {
        const list: PatientApptRow[] = rows || []
        const appts: ApptRow[] = list.map((r) => ({
          id: r.id,
          date: r.date,
          type: r.type,
          area: r.area || '—',
          title: `${r.date} ${r.slotTime} ${r.itemName}`,
          sub: `${r.type} | ${r.area || '—'}`,
          done: r.status === '已核销',
        }))
        const dates = Array.from(new Set(appts.map((a) => a.date))).sort().reverse()
        const types = Array.from(new Set(appts.map((a) => a.type)))
        const areas = Array.from(new Set(appts.map((a) => a.area)))
        const apptDateOptions = ['全部时间'].concat(dates)
        const apptTypeOptions = ['全部类型'].concat(types)
        const apptAreaOptions = ['全部院区'].concat(areas)
        const cur = this.data.apptFilter
        this.setData({
          appointments: appts,
          apptDateOptions,
          apptTypeOptions,
          apptAreaOptions,
          'apptFilter.date': apptDateOptions.indexOf(cur.date) > -1 ? cur.date : '全部时间',
          'apptFilter.type': apptTypeOptions.indexOf(cur.type) > -1 ? cur.type : '全部类型',
          'apptFilter.area': apptAreaOptions.indexOf(cur.area) > -1 ? cur.area : '全部院区',
        })
        this.applyApptFilter()
      })
      .catch(() => {})
  },
  toggleApptDateDd() { this.setData({ apptDateDdOpen: !this.data.apptDateDdOpen, apptTypeDdOpen: false, apptAreaDdOpen: false }) },
  toggleApptTypeDd() { this.setData({ apptTypeDdOpen: !this.data.apptTypeDdOpen, apptDateDdOpen: false, apptAreaDdOpen: false }) },
  toggleApptAreaDd() { this.setData({ apptAreaDdOpen: !this.data.apptAreaDdOpen, apptDateDdOpen: false, apptTypeDdOpen: false }) },
  pickApptDate(e: any) { this.setData({ 'apptFilter.date': e.currentTarget.dataset.val, apptDateDdOpen: false }); this.applyApptFilter() },
  pickApptType(e: any) { this.setData({ 'apptFilter.type': e.currentTarget.dataset.val, apptTypeDdOpen: false }); this.applyApptFilter() },
  pickApptArea(e: any) { this.setData({ 'apptFilter.area': e.currentTarget.dataset.val, apptAreaDdOpen: false }); this.applyApptFilter() },
  applyApptFilter() {
    const { date, type, area } = this.data.apptFilter
    const list = this.data.appointments.filter((a) => {
      if (date !== '全部时间' && a.date !== date) return false
      if (type !== '全部类型' && a.type !== type) return false
      if (area !== '全部院区' && a.area !== area) return false
      return true
    })
    this.setData({ filteredAppointments: list })
  },

  /* ---------- 核销（POST /doctor/v1/appointments/{id}/verify） ---------- */
  verifyAppt(e: any) {
    const index = e.currentTarget.dataset.index
    const appt = this.data.filteredAppointments[index]
    if (!appt || appt.done) return
    // 功能文档 28：点击"核销"跳出摄像头扫描二维码页面
    wx.scanCode({
      onlyFromCamera: true,
      success: (res) => {
        verifyAppointment(appt.id, res.result)
          .then(() => {
            wx.showToast({ title: '核销成功', icon: 'success' })
            // 同步更新源列表与筛选列表中的核销状态
            const appointments = this.data.appointments.map((a) => (a.id === appt.id ? { ...a, done: true } : a))
            this.setData({ appointments })
            this.applyApptFilter()
          })
          .catch(() => {})
      },
      fail: () => {},
    })
  },
})
