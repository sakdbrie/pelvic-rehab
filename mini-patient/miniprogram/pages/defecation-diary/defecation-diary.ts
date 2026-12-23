// 原型图：04-2 数据日记页面（患者端，title=2 排便日记）
// 行为依据：功能文档 04 title=2（提交→新增记录→跳转 06 历史记录详情；返回→03 首页）
import { submitDefecationRecord } from '../../utils/api'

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
    // 排便时间（年/月/日/时/分 五个下拉）
    year: '2026', yearOpen: false, years: YEARS,
    month: '10', monthOpen: false, months: MONTHS,
    day: '01', dayOpen: false, days: [] as string[],
    hour: '08', hourOpen: false, hours: HOURS,
    minute: '30', minuteOpen: false, minutes: MINUTES,
    // 单选组（大便类型 / 排便速度 / 排便量）——必填，无默认选中，用户必须主动选择
    stoolType: '',
    stoolTypeOptions: ['成型', '稀便', '水样便'],
    speed: '',
    speedOptions: ['慢', '正常', '快'],
    amount: '',
    amountOptions: ['少', '正常', '多'],
    remark: '', // 其他描述
    submitting: false,
  },
  onLoad() {
    this.setNowTime()
    this.rebuildDays()
  },
  setNowTime() {
    // 新建记录：时间默认取当下最新时间，用户仍可通过下拉修改
    const now = new Date()
    const pad = (n: number) => (n < 10 ? '0' + n : String(n))
    this.setData({
      year: String(now.getFullYear()),
      month: pad(now.getMonth() + 1),
      day: pad(now.getDate()),
      hour: pad(now.getHours()),
      minute: pad(now.getMinutes()),
    })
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
    // 互斥下拉：翻转目标下拉，同时关闭其他已打开的下拉
    const dd = this.data as any
    const patch: any = { [key as string]: !dd[key] }
    Object.keys(dd).forEach((k) => { if (k.endsWith('Open') && k !== key) patch[k] = false })
    this.setData(patch)
  },
  pickOption(e: any) {
    const { key, val } = e.currentTarget.dataset
    this.setData({ [key as string]: val, [`${key}Open`]: false } as any)
    if (key === 'year' || key === 'month') this.rebuildDays()
  },
  pickOpt(e: any) {
    const { group, val } = e.currentTarget.dataset
    this.setData({ [group as string]: val } as any)
  },
  onInput(e: any) {
    const key = e.currentTarget.dataset.key as string
    this.setData({ [key]: e.detail.value } as any)
  },
  onSubmit() {
    const { year, month, day, hour, minute, stoolType, speed, amount, remark } = this.data
    // 必填校验：除其他描述外全部必填（时间已自动带出；大便类型/排便速度/排便量任一项未选即拦截）
    if ([stoolType, speed, amount].some((v) => String(v).trim() === '')) {
      wx.showToast({ title: '请先填写完毕！', icon: 'none' })
      return
    }
    // 04-03 提交确认弹窗
    wx.showModal({
      title: '提示',
      content: '确认提交该条排便记录？',
      success: (res) => {
        if (!res.confirm) return
        this.doSubmit({ year, month, day, hour, minute, stoolType, speed, amount, remark })
      },
    })
  },
  doSubmit(payload: { year: string; month: string; day: string; hour: string; minute: string;
      stoolType: string; speed: string; amount: string; remark: string }) {
    const { year, month, day, hour, minute, stoolType, speed, amount, remark } = payload
    this.setData({ submitting: true })
    submitDefecationRecord({
      time: `${year}-${month}-${day} ${hour}:${minute}`,
      stoolType,
      speed,
      amount,
      remark,
    })
      .then((recordId) => {
        wx.redirectTo({ url: `/pages/history-detail/history-detail?id=${recordId}&type=stool` })
      })
      .catch(() => {
        // 错误已由 request 层统一提示
      })
      .finally(() => {
        this.setData({ submitting: false })
      })
  },
  onBack() {
    wx.redirectTo({ url: '/pages/home/home' })
  },
})
