// 原型图：02 个人信息页（患者端）
// 行为依据：功能文档 02（必填信息校验；保存→新增患者→跳转 03 首页）
const YEARS: string[] = []
for (let y = 2026; y >= 1926; y--) YEARS.push(String(y))
const MONTHS: string[] = []
for (let m = 1; m <= 12; m++) MONTHS.push(m < 10 ? '0' + m : String(m))

Page({
  data: {
    // TODO: 替换为接口数据（登录手机号等）
    name: '王丽',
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
    phoneMask: '138****0000', // 联系方式只读展示，不可修改
    height: '162',
    weight: '55',
    hospitalNo: '',
    exercise: '每周跑步 3 次，瑜伽 2 次（示例）',
    marriage: '已婚',
    marriageOpen: false,
    marriageOptions: ['已婚', '未婚', '离婚', '丧偶'],
    education: '大学',
    educationOpen: false,
    educationOptions: ['未接受教育', '小学', '初中', '高中', '大学', '研究生及以上学历'],
    job: '全职类工作',
    jobOpen: false,
    jobOptions: ['全职类工作', '兼职类工作', '待业', '退休', '因身体状况糟糕无法工作', '学生'],
  },
  onLoad() {
    this.rebuildDays()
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
  onSave() {
    const { name, gender, year, month, day } = this.data
    // 必填信息校验：姓名、性别、出生年月日（联系方式不可修改，默认已有）
    if (!name) { wx.showToast({ title: '请输入姓名', icon: 'none' }); return }
    // TODO: 联调后端接口 utils/api.ts savePersonalInfo（根据性别新增患者数据）
    console.log('save personal info', { name, gender, birthday: `${year}-${month}-${day}` })
    wx.reLaunch({ url: '/pages/home/home' })
  },
  onBack() {
    wx.redirectTo({ url: '/pages/login/login' })
  },
})
