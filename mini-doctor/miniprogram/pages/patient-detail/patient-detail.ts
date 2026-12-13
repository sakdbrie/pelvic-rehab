// 原型图：28 患者详情页面（医生端）
// 行为依据：功能文档 28（基本信息/打卡记录/膀胱监测/预约记录四页签；核销扫码）
// 四个页签均已接后端接口（/doctor/v1/patients/{id} 系列）
import {
  getPatientAppointments,
  getPatientBladderRecords,
  getPatientCheckinDates,
  getPatientCheckins,
  getPatientDetail,
  getPatientStats,
  PatientInfoLine,
  verifyAppointment,
} from '../../utils/api'

interface BladderLog { id: number; date: string; type: string; status: string; title: string; sub: string; tag: string }
interface ApptRow { id: number; date: string; type: string; area: string; title: string; sub: string; done: boolean }

function pad(n: number): string { return n < 10 ? '0' + n : '' + n }

Page({
  data: {
    patientId: 0,
    patient: { name: '', phone: '' },
    tab: 'info' as string,
    infoRows: { basic: [], history: [], pregnancy: [] } as Record<string, PatientInfoLine[]>,
    stats: { days: 0, count: 0, streak: 0 },
    calYear: 2026, calMonth: 9, selDate: '',
    calDays: [] as { day: number; date: string; off: boolean; hasRecord: boolean }[],
    dayRecords: [] as { time: string; title: string; form: string; tag: string }[],
    filter: { date: '全部时间', type: '全部类型', status: '全部状态' },
    dateOptions: ['全部时间'] as string[],
    typeOptions: ['全部类型', '排尿', '排便'],
    statusOptions: ['全部状态', '正常', '异常'],
    dateDdOpen: false, typeDdOpen: false, statusDdOpen: false,
    bladderLogs: [] as BladderLog[],
    filteredBladderLogs: [] as BladderLog[],
    bladderLoading: false,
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
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
    this.setData({
      patientId: Number(query.patientId) || 0,
      'patient.name': query.name ? decodeURIComponent(query.name) : '',
      calYear: now.getFullYear(),
      calMonth: now.getMonth() + 1,
      selDate: today,
    })
    if (!this.data.patientId) return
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
    getPatientCheckinDates(this.data.patientId, calYear, calMonth)
      .then((dates) => {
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
    const calDays: { day: number; date: string; off: boolean; hasRecord: boolean }[] = []
    for (let i = startWeek - 1; i >= 0; i--) {
      calDays.push({ day: prevMonDays - i, date: '', off: true, hasRecord: false })
    }
    for (let day = 1; day <= daysInMon; day++) {
      const date = `${calYear}-${pad(calMonth)}-${pad(day)}`
      calDays.push({ day, date, off: false, hasRecord: !!hasRecordSet[date] })
    }
    const tail = (7 - (calDays.length % 7)) % 7
    for (let k = 1; k <= tail; k++) {
      calDays.push({ day: k, date: '', off: true, hasRecord: false })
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
    if (e.currentTarget.dataset.off) return
    this.setData({ selDate: e.currentTarget.dataset.date })
    this.renderCalendarFromSelected()
    this.loadDayRecords()
  },
  renderCalendarFromSelected() {
    // 仅切换选中态（不重新拉接口）
    const calDays = this.data.calDays.map((c) => ({ ...c }))
    this.setData({ calDays })
  },
  loadDayRecords() {
    getPatientCheckins(this.data.patientId, this.data.selDate)
      .then((rows) => this.setData({ dayRecords: rows || [] }))
      .catch(() => this.setData({ dayRecords: [] }))
  },

  /* ---------- 膀胱监测（GET /patients/{id}/bladder-records） ---------- */
  loadBladder() {
    if (!this.data.patientId) return
    this.setData({ bladderLoading: true })
    const { date, type, status } = this.data.filter
    getPatientBladderRecords(this.data.patientId, {
      date: date === '全部时间' ? undefined : date,
      type: type === '全部类型' ? undefined : (type === '排尿' ? 'urine' : 'stool'),
      status: status === '全部状态' ? undefined : status,
    })
      .then((rows) => {
        const logs = rows.map((r) => this.toBladderLog(r))
        const dates = Array.from(new Set(logs.map((l) => l.date))).sort().reverse()
        this.setData({
          bladderLogs: logs,
          dateOptions: ['全部时间'].concat(dates),
          bladderLoading: false,
        })
        this.applyBladderFilter()
      })
      .catch(() => this.setData({ bladderLoading: false }))
  },
  toBladderLog(r: { recordId: number; type: string; time: string; water?: number; urine?: number; leak?: number; catheter?: number; stoolType?: string; speed?: string; amount?: string; abnormal?: boolean }): BladderLog {
    const dt = String(r.time || '').replace('T', ' ').substring(5, 16)
    if (r.type === 'urine') {
      return {
        id: r.recordId,
        date: String(r.time || '').substring(0, 10),
        type: 'urine',
        status: r.abnormal ? 'abnormal' : 'normal',
        title: `${dt} 排尿`,
        sub: `饮水量 ${r.water || 0}ml | 导尿量 ${r.catheter || 0}ml`,
        tag: r.abnormal ? '异常' : '排尿',
      }
    }
    return {
      id: r.recordId,
      date: String(r.time || '').substring(0, 10),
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
  pickDate(e: any) { this.setData({ 'filter.date': e.currentTarget.dataset.val, dateDdOpen: false }); this.loadBladder() },
  pickType(e: any) { this.setData({ 'filter.type': e.currentTarget.dataset.val, typeDdOpen: false }); this.loadBladder() },
  pickStatus(e: any) { this.setData({ 'filter.status': e.currentTarget.dataset.val, statusDdOpen: false }); this.loadBladder() },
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
  loadAppointments() {
    if (!this.data.patientId) return
    const { date, type, area } = this.data.apptFilter
    getPatientAppointments(this.data.patientId, {
      date: date === '全部时间' ? undefined : date,
      type: type === '全部类型' ? undefined : type,
      area: area === '全部院区' ? undefined : area,
    })
      .then((rows) => {
        const appts: ApptRow[] = (rows || []).map((r) => ({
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
        this.setData({
          appointments: appts,
          filteredAppointments: appts,
          apptDateOptions: ['全部时间'].concat(dates),
          apptTypeOptions: ['全部类型'].concat(types),
          apptAreaOptions: ['全部院区'].concat(areas),
        })
      })
      .catch(() => {})
  },
  toggleApptDateDd() { this.setData({ apptDateDdOpen: !this.data.apptDateDdOpen, apptTypeDdOpen: false, apptAreaDdOpen: false }) },
  toggleApptTypeDd() { this.setData({ apptTypeDdOpen: !this.data.apptTypeDdOpen, apptDateDdOpen: false, apptAreaDdOpen: false }) },
  toggleApptAreaDd() { this.setData({ apptAreaDdOpen: !this.data.apptAreaDdOpen, apptDateDdOpen: false, apptTypeDdOpen: false }) },
  pickApptDate(e: any) { this.setData({ 'apptFilter.date': e.currentTarget.dataset.val, apptDateDdOpen: false }); this.loadAppointments() },
  pickApptType(e: any) { this.setData({ 'apptFilter.type': e.currentTarget.dataset.val, apptTypeDdOpen: false }); this.loadAppointments() },
  pickApptArea(e: any) { this.setData({ 'apptFilter.area': e.currentTarget.dataset.val, apptAreaDdOpen: false }); this.loadAppointments() },
  applyApptFilter() {
    // 筛选由后端完成（loadAppointments 带参），此方法保留供下拉回显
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
            this.setData({ 'filteredAppointments[' + index + '].done': true })
          })
          .catch(() => {})
      },
      fail: () => {},
    })
  },
})
