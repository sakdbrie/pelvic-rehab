// 原型图：02 个人信息页（患者端）
// 行为依据：功能文档 02（必填信息校验；保存→新增患者→跳转 03 首页）；已建档则直接进首页
import { getMyProfile, savePersonalInfo } from '../../utils/api'

const YEARS: string[] = []
for (let y = 2026; y >= 1926; y--) YEARS.push(String(y))
const MONTHS: string[] = []
for (let m = 1; m <= 12; m++) MONTHS.push(m < 10 ? '0' + m : String(m))

Page({
  data: {
    name: '',
    gender: '女',
    genderOpen: false,
    genderOptions: ['男', '女'],
    year: '1994',
    yearOpen: false,
    years: YEARS,
    month: '03',
    monthOpen: false,
    months: MONTHS,
    day: '15',
    dayOpen: false,
    days: [] as string[],
    phoneMask: '—', // 联系方式只读展示，不可修改
    height: '',
    weight: '',
    hospitalNo: '',
    exercise: '',
    marriage: '已婚',
    marriageOpen: false,
    marriageOptions: ['已婚', '未婚', '离婚', '丧偶'],
    education: '大学',
    educationOpen: false,
    educationOptions: ['未接受教育', '小学', '初中', '高中', '大学', '研究生及以上学历'],
    job: '全职类工作',
    jobOpen: false,
    jobOptions: ['全职类工作', '兼职类工作', '待业', '退休', '因身体状况糟糕无法工作', '学生'],
    saving: false,
  },
  onLoad() {
    this.rebuildDays()
    // 已建档的患者直接进首页（功能文档 02：返回 01 无需重新登录）
    getMyProfile()
      .then((profile) => {
        this.setData({ phoneMask: profile.phoneMask || '—' })
      })
      .catch(() => {
        // 尚未建档：停留在本页填写（404 错误已由 request 层静默处理）
      })
  },
  rebuildDays() {
    const y = Number(this.data.year)
    const m = Number(this.data.month)
    const max = new Date(y, m, 0).getDate()
    const days: string[] = []
    for (let d = 1; d <= max; d++) days.push(d < 10 ? '0' + d : String(d))
    let day = this.data.day
    if (Number(day) > max) day = days[days.length - 1]
    this.setData({ days, day })
  },
  closeAllDropdowns() {
    this.setData({ genderOpen: false, yearOpen: false, monthOpen: false, dayOpen: false, marriageOpen: false, educationOpen: false, jobOpen: false })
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
  onInput(e: any) {
    const key = e.currentTarget.dataset.key as string
    this.setData({ [key]: e.detail.value } as any)
  },
  onSave() {
    const { name, gender, year, month, day, height, weight, hospitalNo, exercise, marriage, education, job } = this.data
    // 必填信息校验：姓名、性别、出生年月日（联系方式不可修改，默认已有）
    if (!name) { wx.showToast({ title: '请输入姓名', icon: 'none' }); return }
    this.setData({ saving: true })
    savePersonalInfo({
      name,
      gender,
      birthday: `${year}-${month}-${day}`,
      height: height === '' ? null : Number(height),
      weight: weight === '' ? null : Number(weight),
      hospitalNo,
      exercise,
      marriage,
      education,
      job,
    })
      .then(() => {
        wx.reLaunch({ url: '/pages/home/home' })
      })
      .catch(() => {
        // 错误已由 request 层统一提示
      })
      .finally(() => {
        this.setData({ saving: false })
      })
  },
  onBack() {
    wx.redirectTo({ url: '/pages/login/login' })
  },
})
