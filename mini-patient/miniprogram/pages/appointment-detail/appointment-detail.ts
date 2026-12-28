// 原型图：13 预约项目详情页面（患者端）
// 行为依据：功能文档 13（选择院区/日期/时段；已占用时段不可选；预约→12 我的预约）
// 决策：固定时段方案（后端按 40 分钟网格生成时段，含周末/排班例外开放判断）
import { createAppointment, getAppointmentItemDetail, getAvailableSlots, subscribeMessage, SUBSCRIBE_TEMPLATES } from '../../utils/api'

function pad2(n: number): string {
  return n < 10 ? '0' + n : String(n)
}
const MONTHS: string[] = []
for (let m = 1; m <= 12; m++) MONTHS.push(pad2(m))

/** 仅展示当前年份（不能预约过去的日期），每次调用按当下时间取值 */
function yearsForNow(): string[] {
  return [String(new Date().getFullYear())]
}

/** 指定年份可选的月份：当前年份过滤掉已过去的月份 */
function monthsForYear(year: number): string[] {
  const now = new Date()
  const start = year === now.getFullYear() ? now.getMonth() + 1 : 1
  return MONTHS.slice(start - 1)
}
function todayStr(): string {
  const n = new Date()
  return `${n.getFullYear()}-${pad2(n.getMonth() + 1)}-${pad2(n.getDate())}`
}
function nowHHmm(): string {
  const n = new Date()
  return `${pad2(n.getHours())}:${pad2(n.getMinutes())}`
}
/** 今天的日期下，已开始/已过的时段置灰不可选 */
function markPastSlots(slots: Slot[], date: string): Slot[] {
  if (date !== todayStr()) return slots
  const now = nowHHmm()
  return slots.map((s) => (s.start <= now ? { ...s, dis: true } : s))
}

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
    year: String(new Date().getFullYear()), yearOpen: false, years: yearsForNow(),
    month: pad2(new Date().getMonth() + 1), monthOpen: false, months: monthsForYear(new Date().getFullYear()),
    day: pad2(new Date().getDate()), dayOpen: false, days: [] as string[],
    slots: [] as Slot[],
    selectedSlot: '',
    selectedStart: '',
    dateOpen: true,
    desc: '—',
    booking: false,
  },
  onLoad(query: Record<string, string | undefined>) {
    const itemId = Number(query.itemId) || 0
    if (itemId > 0) this.setData({ itemId })
    if (query.name) this.setData({ itemName: decodeURIComponent(query.name) })
    if (query.sub) {
      // sub 形如 "20分钟 | 预约过 6 次"：取时长展示
      const m = decodeURIComponent(query.sub).match(/(\d+)分钟/)
      if (m) this.setData({ itemDur: `${m[1]}分钟` })
    }
    this.resetToToday()
    this.rebuildDays()
    if (itemId > 0) {
      this.fetchItemDetail(itemId)
      this.fetchSlots()
    }
  },
  onShow() {
    // 跨年/跨天回到页面时，按当下时间同步年份与可选日期
    if (this.data.year !== String(new Date().getFullYear())) {
      this.resetToToday()
      this.rebuildDays()
      if (this.data.itemId > 0) this.fetchSlots()
    } else {
      this.rebuildDays()
    }
  },
  /** 按当前时间重置年月日为今天（含年份/月份/日期下拉可选范围） */
  resetToToday() {
    const now = new Date()
    const year = String(now.getFullYear())
    this.setData({
      years: [year],
      year,
      month: pad2(now.getMonth() + 1),
      months: monthsForYear(now.getFullYear()),
      day: pad2(now.getDate()),
    })
  },
  /** 项目详情：项目分类、项目说明/适应症 */
  fetchItemDetail(itemId: number) {
    getAppointmentItemDetail(itemId)
      .then((d) => {
        this.setData({
          itemCat: d.categoryName || '—',
          itemName: d.name || this.data.itemName,
          itemDur: d.durationMinutes ? `${d.durationMinutes}分钟` : this.data.itemDur,
          desc: d.description || '—',
        })
      })
      .catch(() => {})
  },
  rebuildDays() {
    const now = new Date()
    const y = Number(this.data.year)
    const m = Number(this.data.month)
    const max = new Date(y, m, 0).getDate()
    // 当前年月时过滤掉已过去的日期
    const min = y === now.getFullYear() && m === now.getMonth() + 1 ? now.getDate() : 1
    const days: string[] = []
    for (let d = min; d <= max; d++) days.push(pad2(d))
    let day = this.data.day
    const dn = Number(day)
    if (dn < min) day = pad2(min)
    else if (dn > max) day = pad2(max)
    this.setData({ days, day })
  },
  currentDate(): string {
    return `${this.data.year}-${this.data.month}-${this.data.day}`
  },
  fetchSlots() {
    const date = this.currentDate()
    getAvailableSlots({ itemId: this.data.itemId, date })
      .then((resp) => {
        // 等待期间日期已变更则丢弃过期响应
        if (date !== this.currentDate()) return
        this.setData({
          slots: markPastSlots(resp.slots || [], date),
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
    // 互斥下拉：翻转目标下拉，同时关闭其他已打开的下拉（只处理下拉字段，避免误伤 dateOpen）
    const dd = this.data as any
    const opening = !dd[key]
    const patch: any = { [key as string]: opening }
    const dropdowns = ['yearOpen', 'monthOpen', 'dayOpen']
    dropdowns.forEach((k) => { if (k !== key) patch[k] = false })
    if (key === 'yearOpen' && opening) {
      // 打开年份下拉时按当下年份刷新；若已跨年则重置为今天
      const years = yearsForNow()
      patch.years = years
      const stale = !years.includes(this.data.year)
      this.setData(patch)
      if (stale) {
        this.resetToToday()
        this.rebuildDays()
        if (this.data.itemId > 0) this.fetchSlots()
      }
      return
    }
    this.setData(patch)
  },
  pickOption(e: any) {
    const { key, val } = e.currentTarget.dataset
    const patch: any = { [key as string]: val, [`${key}Open`]: false }
    if (key === 'year') {
      patch.months = monthsForYear(Number(val))
      // 切换年份后若已选月份不可用（早于当前月），回落到最小可选月份
      if (!patch.months.includes(this.data.month)) patch.month = patch.months[0]
    }
    this.setData(patch)
    if (key === 'year' || key === 'month') {
      this.rebuildDays()
    }
    this.fetchSlots()
  },
  pickSlot(e: any) {
    const { time, start, dis } = e.currentTarget.dataset
    if (dis) return
    // 页面停留期间时段可能已过，刷新置灰状态
    if (this.currentDate() === todayStr() && String(start) <= nowHHmm()) {
      this.fetchSlots()
      return
    }
    this.setData({ selectedSlot: time as string, selectedStart: start as string })
  },
  onBook() {
    const { itemId, itemName, area, selectedSlot, selectedStart } = this.data
    if (!selectedSlot) {
      wx.showToast({ title: '请选择预约时段', icon: 'none' })
      return
    }
    // 订阅授权（预约提醒模板）：必须在用户点击行为中同步调用，未配置模板 ID 时静默跳过
    subscribeMessage(SUBSCRIBE_TEMPLATES.appointment)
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
