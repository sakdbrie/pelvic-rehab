// 原型图：17 基本信息（患者端）
// 行为依据：功能文档 17（信息采集表字段；保存→修改患者数据→返回 16 个人中心）
// TODO: 字段清单依据【女性/男性盆底信息采集表.doc】（未随仓库提供），本页按原型图可见字段实现，其余字段待确认补充
const YEARS: string[] = []
for (let y = 2026; y >= 1926; y--) YEARS.push(String(y))
const MONTHS: string[] = []
for (let m = 1; m <= 12; m++) MONTHS.push(String(m))

Page({
  data: {
    editMode: true, // 编辑 / 只读 切换
    name: '王丽',
    gender: '女',
    genderOpen: false,
    genderOptions: ['男', '女'],
    year: '1994', yearOpen: false, years: YEARS,
    month: '03', monthOpen: false, months: MONTHS,
    day: '15', dayOpen: false, days: [] as string[],
    age: '',          // 只读：出生年月日换算（原型未给值，占位）
    phone: '138****0000',
    height: '162',
    weight: '55',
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
    // 生活习惯（原型：横向数字卡片，单位/频次待确认）
    life: [
      { name: '久坐', value: '0', unit: 'h' },
      { name: '久站', value: '0', unit: 'h' },
      { name: '喝酒', value: '0', unit: '次' },
      { name: '抽烟', value: '0', unit: '支' },
      { name: '茶/咖啡', value: '0', unit: '杯' },
    ],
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
  toggleEdit() {
    this.setData({ editMode: !this.data.editMode })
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
  onLifeInput(e: any) {
    const idx = e.currentTarget.dataset.idx as number
    const life = this.data.life
    life[idx].value = e.detail.value
    this.setData({ life })
  },
  onSave() {
    // TODO: 联调后端接口 utils/api.ts saveBasicInfo（修改患者数据）
    console.log('save basic info', this.data)
    wx.navigateBack()
  },
  onBack() {
    wx.navigateBack()
  },
})
