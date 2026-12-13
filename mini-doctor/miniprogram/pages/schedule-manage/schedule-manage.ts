// 原型图：29 排班管理页面（医生端）
// 行为依据：功能文档 29（日历选日展示当日预约；手动开放预约权限；扫码核销）
import { getScheduleByDate, openAppointmentDay, verifyAppointment, verifyByToken } from '../../utils/api'

const WK = ['日', '一', '二', '三', '四', '五', '六']

function pad(n: number): string { return n < 10 ? '0' + n : '' + n }

interface DayAppt { id: number; name: string; item: string; time: string; loc: string; done: boolean }

Page({
  data: {
    calYear: 2026, calMonth: 10, selDate: '',
    calDays: [] as { day: number; date: string; off: boolean; hasAppt: boolean }[],
    dayTitle: '',
    dayAppts: [] as DayAppt[],
    isOpen: false,
    openModalVisible: false,
    loading: false,
  },
  onLoad() {
    const now = new Date()
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
    this.setData({ calYear: now.getFullYear(), calMonth: now.getMonth() + 1, selDate: today })
    this.renderCalendar()
    this.loadDay()
  },
  onBack() {
    wx.navigateBack()
  },
  renderCalendar() {
    const { calYear, calMonth, selDate } = this.data
    const first = new Date(calYear, calMonth - 1, 1)
    const startWeek = (first.getDay() + 6) % 7
    const daysInMon = new Date(calYear, calMonth, 0).getDate()
    const prevMonDays = new Date(calYear, calMonth - 1, 0).getDate()
    const calDays: { day: number; date: string; off: boolean; hasAppt: boolean }[] = []
    for (let i = startWeek - 1; i >= 0; i--) {
      calDays.push({ day: prevMonDays - i, date: '', off: true, hasAppt: false })
    }
    for (let day = 1; day <= daysInMon; day++) {
      const date = `${calYear}-${pad(calMonth)}-${pad(day)}`
      calDays.push({ day, date, off: false, hasAppt: false })
    }
    const tail = (7 - (calDays.length % 7)) % 7
    for (let k = 1; k <= tail; k++) {
      calDays.push({ day: k, date: '', off: true, hasAppt: false })
    }
    this.setData({ calDays })
    void selDate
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
    if (e.currentTarget.dataset.off || !e.currentTarget.dataset.date) return
    this.setData({ selDate: e.currentTarget.dataset.date })
    this.renderCalendar()
    this.loadDay()
  },
  loadDay() {
    if (!this.data.selDate) return
    this.setData({ loading: true })
    getScheduleByDate(this.data.selDate)
      .then((resp) => {
        const p = this.data.selDate.split('-')
        const dt = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]))
        const appts: DayAppt[] = (resp.appointments || []).map((a) => ({
          id: a.appointmentId,
          name: a.name,
          item: a.item,
          time: a.time,
          loc: a.loc || '—',
          done: !!a.done,
        }))
        // 有预约的日期打标记点
        const calDays = this.data.calDays.map((c) => (c.date === this.data.selDate ? { ...c, hasAppt: appts.length > 0 } : c))
        this.setData({
          dayTitle: `${this.data.selDate} 周${WK[dt.getDay()]} · 工作安排`,
          dayAppts: appts,
          isOpen: !!resp.open,
          calDays,
          loading: false,
        })
      })
      .catch(() => this.setData({ loading: false }))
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
    const id = e.currentTarget.dataset.id
    wx.scanCode({
      onlyFromCamera: true,
      success: (res) => {
        verifyAppointment(id, res.result)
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
    this.setData({ openModalVisible: true })
  },
  closeOpenModal() {
    this.setData({ openModalVisible: false })
  },
  confirmOpenModal() {
    // 功能文档 29：确认"是"→当日预约权限打开，患者可预约
    openAppointmentDay(this.data.selDate)
      .then(() => {
        this.setData({ openModalVisible: false })
        wx.showToast({ title: '已开放预约', icon: 'success' })
        this.loadDay()
      })
      .catch(() => this.setData({ openModalVisible: false }))
  },
  noop() {},
})
