// 原型图：29 排班管理页面（医生端）
// TODO: 联调后端接口 utils/api.ts getScheduleByDate / openAppointmentDay / verifyAppointment
interface DayAppt { name: string; item: string; time: string; loc: string; status: string }

// mock 数据（与原型 29 页脚本 p18Appts / p18RestDays 一致）：
// TODO: 替换为接口数据
const MOCK_APPTS: Record<string, DayAppt[]> = {
  '2026-10-02': [
    { name: '张伟', item: '盆底表面肌电评估', time: '14:00', loc: '北院区', status: '已核销' },
  ],
  '2026-10-03': [
    { name: '王丽', item: '盆底肌筋膜手法', time: '10:00', loc: '东津院区', status: '待核销' },
    { name: '李梅', item: '产后运动康复', time: '10:00', loc: '东津院区', status: '待核销' },
  ],
  '2026-10-05': [
    { name: '陈静', item: '盆底肌筋膜手法', time: '09:30', loc: '东津院区', status: '待核销' },
  ],
  '2026-10-06': [
    { name: '刘洋', item: '产后运动康复', time: '15:00', loc: '北院区', status: '待核销' },
  ],
}
const MOCK_REST_DAYS = [
  '2026-10-01', '2026-10-04', '2026-10-10', '2026-10-11',
  '2026-10-17', '2026-10-18', '2026-10-24', '2026-10-25', '2026-10-31',
]
const WK = ['日', '一', '二', '三', '四', '五', '六']

function pad(n: number): string { return n < 10 ? '0' + n : '' + n }

Page({
  data: {
    calYear: 2026, calMonth: 10, selDate: '2026-10-03',
    calDays: [] as { day: number; date: string; off: boolean; hasAppt: boolean }[],
    dayTitle: '',
    dayAppts: [] as { name: string; item: string; time: string; loc: string; done: boolean }[],
    isRest: false,
    openModalVisible: false,
  },
  onLoad() {
    this.renderCalendar()
    this.renderDay()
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
      calDays.push({ day, date, off: false, hasAppt: !!MOCK_APPTS[date] })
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
    this.renderDay()
  },
  pickDay(e: any) {
    if (e.currentTarget.dataset.off) return
    this.setData({ selDate: e.currentTarget.dataset.date })
    this.renderCalendar()
    this.renderDay()
  },
  renderDay() {
    const { selDate } = this.data
    const p = selDate.split('-')
    const dt = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]))
    const isRest = MOCK_REST_DAYS.indexOf(selDate) !== -1
    const dayAppts = (MOCK_APPTS[selDate] || []).map((a) => ({
      name: a.name, item: a.item, time: a.time, loc: a.loc, done: a.status === '已核销',
    }))
    this.setData({
      dayTitle: `${selDate} 周${WK[dt.getDay()]} · 工作安排`,
      dayAppts,
      isRest,
    })
  },
  scanVerify() {
    // 功能文档 29：扫描患者二维码核销
    wx.scanCode({
      onlyFromCamera: true,
      success: () => {
        // TODO: 联调 verifyAppointment（utils/api.ts，扫描结果二维码令牌校验并核销）
        wx.showToast({ title: '核销成功', icon: 'success' })
      },
      fail: () => {},
    })
  },
  verifyRow() {
    wx.scanCode({
      onlyFromCamera: true,
      success: () => {
        // TODO: 联调 verifyAppointment
        wx.showToast({ title: '核销成功', icon: 'success' })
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
    // TODO: 联调 openAppointmentDay（功能文档 29：确认"是"→当日预约权限打开，患者可预约）
    this.setData({ openModalVisible: false })
    wx.showToast({ title: '已开放预约', icon: 'success' })
  },
  noop() {},
})
