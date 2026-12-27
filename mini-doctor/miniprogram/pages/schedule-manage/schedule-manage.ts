// 原型图：29 排班管理页面（医生端）
// 行为依据：功能文档 29（日历选日展示当日预约；休息日标记；手动开放/关闭预约权限；扫码核销）
// 2026-12-26：新增「手动关闭预约权限」（开放/关闭均可作用于任意日期，含周末与工作日、过去与未来日期）
import { closeAppointmentDay, getScheduleAppointmentDates, getScheduleByDate, openAppointmentDay, verifyAppointment, verifyByToken } from '../../utils/api'

const WK = ['日', '一', '二', '三', '四', '五', '六']

function pad(n: number): string { return n < 10 ? '0' + n : '' + n }
function fmtDate(d: Date): string { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }

// 展示状态（与后端 appointment.预约状态 对齐，3 种）：
// 待就诊 → 待核销（可点击扫码核销，绿色）；已完成 → 已核销（置灰）；已取消/爽约 → 已取消（浅红，不可核销）
interface DayAppt { id: number; name: string; item: string; time: string; loc: string; statusText: string; cls: string; canVerify: boolean }
interface CalDay { key: string; day: number; date: string; off: boolean; rest: boolean; hasAppt: boolean }

function mapApptStatus(rawStatus?: string, done?: boolean): { statusText: string; cls: string; canVerify: boolean } {
  // 兼容旧版后端（未返回 status 字段时按 done 布尔值兜底）
  const raw = rawStatus || (done ? '已完成' : '待就诊')
  if (raw === '已完成') return { statusText: '已核销', cls: 'done', canVerify: false }
  // 注意：class 用 pending 而非 todo，避免与 app.wxss 全局 .todo（离线提示条样式）冲突
  if (raw === '待就诊') return { statusText: '待核销', cls: 'pending', canVerify: true }
  // 已取消 / 爽约（及其他非待就诊状态）统一展示为「已取消」
  return { statusText: '已取消', cls: 'cancel', canVerify: false }
}

Page({
  data: {
    calYear: 2026, calMonth: 10, selDate: '',
    calDays: [] as CalDay[],
    dayTitle: '',
    dayAppts: [] as DayAppt[],
    isOpen: false,
    // 手动开放/关闭预约权限确认弹窗：modalAction = 'open' | 'close'
    dayModalVisible: false,
    modalAction: 'open' as string,
    loading: false,
    daySubmitting: false,
  },
  // restMarks：接口按日返回的 open 逐日累积（日历“休”标记）；apptMarks：有预约的日期（绿点标记，进入页面时由 /schedule/appointment-dates 一次载入全部）
  restMarks: {} as Record<string, boolean>,
  apptMarks: {} as Record<string, boolean>,
  onLoad() {
    const now = new Date()
    this.setData({ calYear: now.getFullYear(), calMonth: now.getMonth() + 1, selDate: fmtDate(now) })
    this.renderCalendar()
    this.loadDay()
    this.loadApptMarks()
  },
  // 进入页面即拉取全部有预约的日期，日历上一次性显示所有绿点（此前只有点开某天才标记当天）
  loadApptMarks() {
    getScheduleAppointmentDates()
      .then((dates) => {
        const marks: Record<string, boolean> = {}
        ;(dates || []).forEach((d) => {
          if (d) marks[d] = true
        })
        this.apptMarks = marks
        this.renderCalendar()
      })
      .catch(() => {})
  },
  onBack() {
    wx.navigateBack()
  },
  renderCalendar() {
    const { calYear, calMonth } = this.data
    const first = new Date(calYear, calMonth - 1, 1)
    const startWeek = (first.getDay() + 6) % 7
    const daysInMon = new Date(calYear, calMonth, 0).getDate()
    const prevMonDays = new Date(calYear, calMonth - 1, 0).getDate()
    const calDays: CalDay[] = []
    for (let i = startWeek - 1; i >= 0; i--) {
      const day = prevMonDays - i
      calDays.push({ key: `p${day}`, day, date: '', off: true, rest: false, hasAppt: false })
    }
    for (let day = 1; day <= daysInMon; day++) {
      const date = `${calYear}-${pad(calMonth)}-${pad(day)}`
      const weekday = new Date(calYear, calMonth - 1, day).getDay()
      // 默认规则：周一至周五开放、周六日休息；已从接口取到 open 的日期以接口为准
      const isWeekend = weekday === 0 || weekday === 6
      const rest = date in this.restMarks ? this.restMarks[date] : isWeekend
      calDays.push({ key: date, day, date, off: false, rest, hasAppt: !!this.apptMarks[date] })
    }
    const tail = (7 - (calDays.length % 7)) % 7
    for (let k = 1; k <= tail; k++) {
      calDays.push({ key: `n${k}`, day: k, date: '', off: true, rest: false, hasAppt: false })
    }
    this.setData({ calDays })
  },
  calNav(e: any) {
    const delta = Number(e.currentTarget.dataset.delta)
    const d = new Date(this.data.calYear, this.data.calMonth - 1 + delta, 1)
    const y = d.getFullYear()
    const m = d.getMonth() + 1
    this.setData({ calYear: y, calMonth: m, selDate: `${y}-${pad(m)}-01` })
    this.renderCalendar()
    this.loadDay()
  },
  pickDay(e: any) {
    const date = e.currentTarget.dataset.date
    if (!date) return
    if (date === this.data.selDate) return
    this.setData({ selDate: date })
    this.loadDay()
  },
  loadDay() {
    const date = this.data.selDate
    if (!date) return
    this.setData({ loading: true })
    getScheduleByDate(date)
      .then((resp) => {
        const p = date.split('-')
        const dt = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]))
        const appts: DayAppt[] = (resp.appointments || []).map((a) => {
          const st = mapApptStatus(a.status, a.done)
          return {
            id: a.appointmentId,
            name: a.name,
            item: a.item,
            time: a.time,
            loc: a.loc || '—',
            statusText: st.statusText,
            cls: st.cls,
            canVerify: st.canVerify,
          }
        })
        this.restMarks[date] = !resp.open
        this.apptMarks[date] = appts.length > 0
        if (date !== this.data.selDate) return // 已切换到其他日期，丢弃过期响应
        this.setData({
          dayTitle: `${date} 周${WK[dt.getDay()]} · 工作安排`,
          dayAppts: appts,
          isOpen: !!resp.open,
          loading: false,
        })
        this.renderCalendar()
      })
      .catch(() => {
        if (date === this.data.selDate) this.setData({ loading: false })
      })
  },
  scanVerify() {
    // 功能文档 29：扫描患者二维码核销（无预约上下文，按令牌核销）
    wx.scanCode({
      onlyFromCamera: true,
      success: (res) => {
        verifyByToken(res.result)
          .then(() => {
            wx.showToast({ title: '核销成功', icon: 'success' })
            this.loadDay()
          })
          .catch(() => {})
      },
      fail: () => {},
    })
  },
  verifyRow(e: any) {
    const id = Number(e.currentTarget.dataset.id)
    const appt = this.data.dayAppts.find((a) => a.id === id)
    if (!appt || !appt.canVerify) return // 仅「待核销」（待就诊）可扫码核销；已核销 / 已取消 / 爽约不触发扫码
    wx.scanCode({
      onlyFromCamera: true,
      success: (res) => {
        verifyAppointment(appt.id, res.result)
          .then(() => {
            wx.showToast({ title: '核销成功', icon: 'success' })
            this.loadDay()
          })
          .catch(() => {})
      },
      fail: () => {},
    })
  },
  openOpenModal() {
    this.setData({ dayModalVisible: true, modalAction: 'open' })
  },
  openCloseModal() {
    this.setData({ dayModalVisible: true, modalAction: 'close' })
  },
  closeDayModal() {
    this.setData({ dayModalVisible: false })
  },
  confirmDayModal() {
    // 功能文档 29：确认"是"→开放/关闭当日预约权限（任意日期均可操作）
    // 开放：患者可预约当日项目；关闭：仅阻止新预约，当日已有预约不受影响
    if (this.data.daySubmitting) return
    const date = this.data.selDate
    if (!date) return
    const isOpenAction = this.data.modalAction === 'open'
    this.setData({ daySubmitting: true })
    const action = isOpenAction ? openAppointmentDay(date) : closeAppointmentDay(date)
    action
      .then(() => {
        this.setData({ dayModalVisible: false })
        wx.showToast({ title: isOpenAction ? '已开放预约' : '已关闭预约', icon: 'success' })
        this.loadDay()
      })
      .catch(() => this.setData({ dayModalVisible: false }))
      .finally(() => this.setData({ daySubmitting: false }))
  },
  noop() {},
})
