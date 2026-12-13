// 原型图：04-1 数据日记页面（患者端，title=1 排尿日记）
// 行为依据：功能文档 04 title=1（提交→新增记录→跳转 06 历史记录详情；返回→03 首页）
const YEARS: string[] = []
for (let y = 2026; y >= 1926; y--) YEARS.push(String(y))
const MONTHS: string[] = []
for (let m = 1; m <= 12; m++) MONTHS.push(m < 10 ? '0' + m : String(m))
const HOURS: string[] = []
for (let h = 0; h < 24; h++) HOURS.push(h < 10 ? '0' + h : String(h))
const MINUTES: string[] = []
for (let m = 0; m < 60; m++) MINUTES.push(m < 10 ? '0' + m : String(m))

Page({
  data: {
    // 排尿时间（年/月/日/时/分 五个下拉）
    year: '2026', yearOpen: false, years: YEARS,
    month: '10', monthOpen: false, months: MONTHS,
    day: '01', dayOpen: false, days: [] as string[],
    hour: '08', hourOpen: false, hours: HOURS,
    minute: '30', minuteOpen: false, minutes: MINUTES,
    // 表单字段
    water: '250',      // 进水量(ml)
    leak: '0',         // 漏尿量(ml)
    urine: '300',      // 自排尿量(ml)
    catheter: '150',   // 导尿量(ml)
    remark: '',        // 其他描述
  },
  onLoad() {
    this.rebuildDays()
  },
  rebuildDays() {
    const max = new Date(Number(this.data.year), Number(this.data.month), 0).getDate()
    const days: string[] = []
    for (let d = 1; d <= max; d++) days.push(d < 10 ? '0' + d : String(d))
    let day = this.data.day
    if (Number(day) > max) day = days[days.length - 1]
    this.setData({ days, day })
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
  onInput(e: any) {
    const key = e.currentTarget.dataset.key as string
    this.setData({ [key]: e.detail.value } as any)
  },
  onSubmit() {
    const { year, month, day, hour, minute, water, leak, urine, catheter, remark } = this.data
    // TODO: 联调后端接口 utils/api.ts submitUrinationRecord（新增排尿记录；异常数据按 alert_rule 预警，开发方案 3.9）
    const record = {
      time: `${year}-${month}-${day} ${hour}:${minute}`,
      water: Number(water), leak: Number(leak), urine: Number(urine),
      catheter: Number(catheter), remark,
    }
    console.log('submit urination record', record)
    wx.navigateTo({ url: `/pages/history-detail/history-detail?type=urine&data=${encodeURIComponent(JSON.stringify(record))}` })
  },
  onBack() {
    wx.redirectTo({ url: '/pages/home/home' })
  },
})
