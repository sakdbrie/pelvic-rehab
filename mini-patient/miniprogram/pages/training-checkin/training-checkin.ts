// 原型图：10 训练打卡（患者端）
// 行为依据：功能文档 10（训练计划展示全部训练内容；打卡记录按日期展示+日历标记；统计本月打卡天数/训练次数/连续打卡天数）
import { getTrainingCheckinDates, getTrainingCheckins, getTrainingPlan, getTrainingStats, TrainingPlanResp } from '../../utils/api'

interface TrainItem { n: string; d: string; b: string; contentId: number }
interface TrainGroup { t: string; s: string; open: boolean; items: TrainItem[] }
interface TrainCat { key: string; name: string; groups: TrainGroup[] }
interface DayCell { day: number; key: string; on: boolean; checked: boolean }

/** 训练形式显示名（内容形式：视频/音频/文本） */
function formLabel(form: string): string {
  if (form === '视频') return '动画视频'
  if (form === '音频') return '语音引导'
  return '图文讲解'
}

/** 秒 → mm:ss */
function fmt(seconds: number | null): string {
  const s = seconds || 0
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m < 10 ? '0' + m : m}:${sec < 10 ? '0' + sec : sec}`
}

/** 后端模块名 → 前端显示名 */
function moduleDisplay(module: string): string {
  return module === '盆底训练' ? '盆底康复' : module
}

Page({
  data: {
    tab: 'plan', // plan=训练计划 log=打卡记录
    activeCat: 'sport',
    cats: [] as TrainCat[],
    currentCat: null as TrainCat | null,
    // 打卡记录
    statDays: 0,
    statCount: 0,
    statStreak: 0,
    calTitle: '',
    calYear: 2026,
    calMonth: 9,
    calDays: [] as DayCell[],
    selectedDate: '',
    dayTitle: '',
    dayRows: [] as { n: string; s: string }[],
    dayEmpty: false,
    checkedDates: [] as string[],
    loading: true,
  },
  onLoad() {
    this.fetchPlan()
    this.buildCalendar(this.data.calYear, this.data.calMonth)
    this.fetchStats()
  },
  fetchPlan() {
    getTrainingPlan()
      .then((plan: TrainingPlanResp) => {
        const cats: TrainCat[] = plan.modules.map((m) => ({
          key: m.module === '运动训练' ? 'sport' : 'pelvic',
          name: moduleDisplay(m.module),
          groups: m.categories.map((c) => ({
            t: c.name,
            s: '',
            open: false,
            items: c.contents.map((ct) => ({
              n: ct.name,
              d: `${formLabel(ct.form)} · ${fmt(ct.durationSeconds)}`,
              b: '训练',
              contentId: ct.id,
            })),
          })),
        }))
        this.setData({ cats, currentCat: cats[0] || null, activeCat: cats[0] ? cats[0].key : 'sport', loading: false })
      })
      .catch(() => {
        this.setData({ loading: false })
      })
  },
  fetchStats() {
    getTrainingStats()
      .then((stats) => {
        this.setData({ statDays: stats.days, statCount: stats.count, statStreak: stats.streak })
      })
      .catch(() => {})
  },
  switchTab(e: any) {
    this.setData({ tab: e.currentTarget.dataset.tab as string })
  },
  switchCat(e: any) {
    const key = e.currentTarget.dataset.key as string
    const currentCat = this.data.cats.find((c) => c.key === key)
    this.setData({ activeCat: key, currentCat: currentCat || this.data.cats[0] })
  },
  toggleGroup(e: any) {
    const idx = e.currentTarget.dataset.idx as number
    const currentCat = this.data.currentCat
    if (!currentCat) return
    currentCat.groups[idx].open = !currentCat.groups[idx].open
    this.setData({ currentCat })
  },
  onItemTap(e: any) {
    const { n, contentid } = e.currentTarget.dataset
    wx.navigateTo({ url: `/pages/training-content/training-content?name=${encodeURIComponent(n)}&contentId=${contentid || ''}` })
  },
  buildCalendar(year: number, month: number) {
    const first = new Date(year, month - 1, 1)
    const startWeekday = first.getDay() === 0 ? 6 : first.getDay() - 1 // 周一为一周开始
    const daysInMonth = new Date(year, month, 0).getDate()
    const calDays: DayCell[] = []
    for (let i = 0; i < startWeekday; i++) calDays.push({ day: 0, key: `pad${i}`, on: false, checked: false })
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      calDays.push({ day: d, key, on: key === this.data.selectedDate, checked: this.data.checkedDates.indexOf(key) >= 0 })
    }
    this.setData({ calDays, calTitle: `${year}年${month}月`, calYear: year, calMonth: month })
    // 刷新该月打卡日期标记
    getTrainingCheckinDates(year, month)
      .then((dates) => {
        const cal = this.data.calDays.map((c) => ({ ...c, checked: dates.indexOf(c.key) >= 0 }))
        this.setData({ calDays: cal, checkedDates: dates })
      })
      .catch(() => {})
  },
  calNav(e: any) {
    const dir = e.currentTarget.dataset.dir as number
    let { calYear, calMonth } = this.data
    calMonth += dir
    if (calMonth < 1) { calMonth = 12; calYear-- }
    if (calMonth > 12) { calMonth = 1; calYear++ }
    this.buildCalendar(calYear, calMonth)
    this.fetchStats()
  },
  onPickDay(e: any) {
    const key = e.currentTarget.dataset.key as string
    if (!key || key.indexOf('pad') === 0) return
    const calDays = this.data.calDays.map((c) => ({ ...c, on: c.key === key }))
    this.setData({
      calDays,
      selectedDate: key,
      dayTitle: `${key} 打卡记录`,
      dayEmpty: false,
    })
    getTrainingCheckins(key)
      .then((rows) => {
        this.setData({
          dayRows: rows.map((r) => ({ n: r.title, s: `${r.time} · ${r.form}` })),
          dayEmpty: rows.length === 0,
        })
      })
      .catch(() => {})
  },
})
