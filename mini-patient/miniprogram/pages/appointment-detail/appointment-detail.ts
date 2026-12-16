// 原型图：13 预约项目详情页面（患者端）
// 行为依据：功能文档 13（选择院区/日期/时段；已占用时段不可选；预约→12 我的预约）
// 决策：固定时段方案（后端按 40 分钟网格生成时段，含周末/排班例外开放判断）
import { createAppointment, getAvailableSlots } from '../../utils/api'

const YEARS: string[] = []
for (let y = 2026; y >= 1926; y--) YEARS.push(String(y))
const MONTHS: string[] = []
for (let m = 1; m <= 12; m++) MONTHS.push(m < 10 ? '0' + m : String(m))

interface Slot { time: string; start: string; dis: boolean }

Page({
  data: {
    itemId: 0,
    itemCat: '—',
    itemName: '—',
    itemDur: '—',
    area: '东津院区',
    // TODO: 院区列表待后端提供接口（clinic_location），当前为本地占位
    areas: ['东津院区', '北院区'],
    year: '2026', yearOpen: false, years: YEARS,
    month: '10', monthOpen: false, months: MONTHS,
    day: '05', dayOpen: false, days: [] as string[],
    slots: [] as Slot[],
    selectedSlot: '',
    selectedStart: '',
    dateOpen: true,
    desc: '—',
    booking: false,
  },
  onLoad(query: Record<string, string | undefined>) {
    if (query.itemId) this.setData({ itemId: Number(query.itemId) })
    if (query.name) this.setData({ itemName: decodeURIComponent(query.name) })
    if (query.sub) {
      // sub 形如 "20分钟 | 预约过 6 次"：取时长展示
      const m = decodeURIComponent(query.sub).match(/(\d+)分钟/)
      if (m) this.setData({ itemDur: `${m[1]}分钟` })
    }
    this.rebuildDays()
    this.fetchSlots()
  },
  rebuildDays() {
    const max = new Date(Number(this.data.year), Number(this.data.month), 0).getDate()
    const days: string[] = []
    for (let d = 1; d <= max; d++) days.push(String(d))
    let day = this.data.day
    if (Number(day) > max) day = days[days.length - 1]
    this.setData({ days, day })
  },
  currentDate(): string {
    return `${this.data.year}-${this.data.month}-${this.data.day}`
  },
  fetchSlots() {
    getAvailableSlots({ itemId: this.data.itemId, date: this.currentDate() })
      .then((resp) => {
        this.setData({
          slots: resp.slots || [],
          dateOpen: resp.open !== false,
          selectedSlot: '',
          selectedStart: '',
        })
      })
      .catch(() => {})
  },
  pickArea(e: any) {
    this.setData({ area: e.currentTarget.dataset.val as string })
  },
  toggleDropdown(e: any) {
    const key = e.currentTarget.dataset.key as string
    // 互斥下拉：翻转目标下拉，同时关闭其他已打开的下拉
    const dd = this.data as any
    const patch: any = { [key as string]: !dd[key] }
    Object.keys(dd).forEach((k) => { if (k.endsWith('Open') && k !== key) patch[k] = false })
    this.setData(patch)
  },
  pickOption(e: any) {
    const { key, val } = e.currentTarget.dataset
    this.setData({ [key as string]: val, [`${key}Open`]: false } as any)
    if (key === 'year' || key === 'month') {
      this.rebuildDays()
    }
    this.fetchSlots()
  },
  pickSlot(e: any) {
    const { time, start, dis } = e.currentTarget.dataset
    if (dis) return
    this.setData({ selectedSlot: time as string, selectedStart: start as string })
  },
  onBook() {
    const { itemId, itemName, area, selectedSlot, selectedStart } = this.data
    if (!selectedSlot) {
      wx.showToast({ title: '请选择预约时段', icon: 'none' })
      return
    }
    // 13-03 预约确认弹窗
    wx.showModal({
      title: '提示',
      content: `确认预约「${itemName}」${this.currentDate()} ${selectedSlot}（${area}）？`,
      success: (res) => {
        if (!res.confirm) return
        this.doBook({ itemId, selectedStart, area })
      },
    })
  },
  doBook(payload: { itemId: number; selectedStart: string; area: string }) {
    const { itemId, selectedStart, area } = payload
    this.setData({ booking: true })
    createAppointment({ itemId, date: this.currentDate(), startTime: selectedStart, area })
      .then(() => {
        wx.showToast({ title: '预约成功', icon: 'success' })
        setTimeout(() => wx.redirectTo({ url: '/pages/appointment/appointment?tab=mine' }), 600)
      })
      .catch(() => {
        // 错误已由 request 层统一提示
      })
      .finally(() => this.setData({ booking: false }))
  },
  onBack() {
    wx.redirectTo({ url: '/pages/appointment/appointment' })
  },
})
