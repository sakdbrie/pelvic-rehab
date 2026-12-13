// 原型图：13 预约项目详情页面（患者端）
// 行为依据：功能文档 13（选择院区/日期/时段；已占用时段不可选；预约→12 我的预约）
const YEARS: string[] = []
for (let y = 2026; y >= 1926; y--) YEARS.push(String(y))
const MONTHS: string[] = []
for (let m = 1; m <= 12; m++) MONTHS.push(String(m))

// TODO: 替换为接口数据 utils/api.ts getAvailableSlots（时段占用与"单独项目"冲突规则待后端实现，开发方案 3.10 第 6 批）
interface Slot { time: string; dis: boolean }

const MOCK_SLOTS: Slot[] = [
  { time: '09:00-09:40', dis: true },
  { time: '09:40-10:20', dis: false },
  { time: '10:20-11:00', dis: false },
  { time: '11:00-11:40', dis: false },
  { time: '14:00-14:40', dis: false },
  { time: '14:40-15:20', dis: true },
  { time: '15:20-16:00', dis: false },
  { time: '16:00-16:40', dis: false },
  { time: '16:40-17:20', dis: false },
  { time: '17:20-18:00', dis: false },
]

Page({
  data: {
    itemCat: '盆底治疗',
    itemName: '盆底肌筋膜手法',
    itemDur: '20分钟',
    area: '东津院区',
    areas: ['东津院区', '北院区'],
    year: '2026', yearOpen: false, years: YEARS,
    month: '10', monthOpen: false, months: MONTHS,
    day: '05', dayOpen: false, days: [] as string[],
    slots: MOCK_SLOTS,
    selectedSlot: '09:40-10:20',
    desc: '主要针对产后盆底肌高张、疼痛及盆腔器官脱垂等问题，通过专业手法松解盆底肌筋膜、改善局部血液循环、缓解肌肉高张状态，从而恢复盆底肌正常张力与功能，适用于产后盆底康复、慢性盆腔疼痛等盆底功能障碍人群。',
  },
  onLoad(query: Record<string, string | undefined>) {
    if (query.name) this.setData({ itemName: decodeURIComponent(query.name) })
    this.rebuildDays()
  },
  rebuildDays() {
    const max = new Date(Number(this.data.year), Number(this.data.month), 0).getDate()
    const days: string[] = []
    for (let d = 1; d <= max; d++) days.push(String(d))
    let day = this.data.day
    if (Number(day) > max) day = days[days.length - 1]
    this.setData({ days, day })
  },
  pickArea(e: any) {
    this.setData({ area: e.currentTarget.dataset.val as string })
  },
  toggleDropdown(e: any) {
    const key = e.currentTarget.dataset.key as string
    this.setData({ [`${key}Open`]: !(this.data as any)[`${key}Open`] } as any)
  },
  pickOption(e: any) {
    const { key, val } = e.currentTarget.dataset
    this.setData({ [key as string]: val, [`${key}Open`]: false } as any)
    if (key === 'year' || key === 'month') this.rebuildDays()
  },
  pickSlot(e: any) {
    const { time, dis } = e.currentTarget.dataset
    if (dis) return
    this.setData({ selectedSlot: time as string })
  },
  onBook() {
    const { itemName, area, year, month, day, selectedSlot, itemDur } = this.data
    // TODO: 联调后端接口 utils/api.ts createAppointment（新建预约记录）
    console.log('create appointment', { itemName, area, date: `${year}-${month}-${day}`, slot: selectedSlot, dur: itemDur })
    wx.showToast({ title: '预约成功', icon: 'success' })
    wx.redirectTo({ url: '/pages/appointment/appointment?tab=mine' })
  },
  onBack() {
    wx.redirectTo({ url: '/pages/appointment/appointment' })
  },
})
