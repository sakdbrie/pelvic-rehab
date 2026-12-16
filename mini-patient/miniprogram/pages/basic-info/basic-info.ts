// 原型图：17 基本信息（患者端）
// 行为依据：功能文档 17（信息采集表字段；保存→修改患者数据→返回 16 个人中心）
// 决策：字段以数据库为准（患者表 + patient_health_profile 生活习惯）
import { getMyProfile, saveBasicInfo } from '../../utils/api'

const YEARS: string[] = []
for (let y = 2026; y >= 1926; y--) YEARS.push(String(y))
const MONTHS: string[] = []
for (let m = 1; m <= 12; m++) MONTHS.push(m < 10 ? '0' + m : String(m))

Page({
  data: {
    editMode: false, // 编辑 / 只读 切换（决策：默认非编辑态）
    name: '',
    gender: '女',
    genderOpen: false,
    genderOptions: ['男', '女'],
    year: '1994', yearOpen: false, years: YEARS,
    month: '03', monthOpen: false, months: MONTHS,
    day: '15', dayOpen: false, days: [] as string[],
    age: '',          // 只读：出生年月日换算（原型未给值，占位）
    phone: '—',
    height: '',
    weight: '',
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
    // 生活习惯（原型：横向数字卡片；单位以数据库为准：小时/支/次按数值存入，换算 TODO）
    life: [
      { name: '久坐', value: '0', unit: 'h' },
      { name: '久站', value: '0', unit: 'h' },
      { name: '喝酒', value: '0', unit: '次' },
      { name: '抽烟', value: '0', unit: '支' },
      { name: '茶/咖啡', value: '0', unit: '杯' },
    ],
    saving: false,
  },
  onLoad() {
    this.rebuildDays()
    this.prefill()
  },
  prefill() {
    getMyProfile()
      .then((profile) => {
        const birth = profile.birthYearMonth || '1994-03'
        const parts = birth.split('-')
        this.setData({
          name: profile.name || '',
          gender: profile.gender || '女',
          year: parts[0] || '1994',
          month: parts[1] || '03',
          phone: profile.phoneMask || '—',
          height: profile.heightCm != null ? String(profile.heightCm) : '',
          weight: profile.weightKg != null ? String(profile.weightKg) : '',
          exercise: profile.exerciseHistory || '',
          marriage: profile.marriage || '已婚',
          education: profile.education || '大学',
          job: profile.job || '全职类工作',
        })
        this.rebuildDays()
      })
      .catch(() => {})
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
  onLifeInput(e: any) {
    const idx = e.currentTarget.dataset.idx as number
    const life = this.data.life
    life[idx].value = e.detail.value
    this.setData({ life })
  },
  onSave() {
    const { name, gender, year, month, day, height, weight, exercise, marriage, education, job, life } = this.data
    // 17-03 信息校验：所有输入项已填才能弹出确认弹窗（功能文档 17-03）
    if (!name.trim()) {
      wx.showToast({ title: '请填写姓名', icon: 'none' })
      return
    }
    if (height === '' || weight === '') {
      wx.showToast({ title: '请填写身高体重', icon: 'none' })
      return
    }
    if (!exercise.trim()) {
      wx.showToast({ title: '请填写运动情况', icon: 'none' })
      return
    }
    const lifeVal = (n: string) => {
      const item = life.find((l) => l.name === n)
      const v = item ? Number(item.value) : 0
      return v
    }
    // 保存确认弹窗
    wx.showModal({
      title: '提示',
      content: '确认保存基本信息？',
      success: (res) => {
        if (!res.confirm) return
        this.doSave({ name, gender, year, month, day, height, weight, exercise, marriage, education, job, lifeVal })
      },
    })
  },
  doSave(p: { name: string; gender: string; year: string; month: string; day: string; height: string; weight: string;
      exercise: string; marriage: string; education: string; job: string; lifeVal: (n: string) => number }) {
    const { name, gender, year, month, day, height, weight, exercise, marriage, education, job, lifeVal } = p
    this.setData({ saving: true })
    saveBasicInfo({
      name,
      gender,
      birthday: `${year}-${month}-${day}`,
      height: height === '' ? null : Number(height),
      weight: weight === '' ? null : Number(weight),
      marriage,
      education,
      job,
      exercise,
      sitHours: lifeVal('久坐'),
      standHours: lifeVal('久站'),
      drinkCount: lifeVal('喝酒'),
      smokeCount: lifeVal('抽烟'),
      teaCoffeeCount: lifeVal('茶/咖啡'),
    })
      .then(() => {
        wx.showToast({ title: '保存成功', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 500)
      })
      .catch(() => {
        // 错误已由 request 层统一提示
      })
      .finally(() => this.setData({ saving: false }))
  },
  onBack() {
    wx.navigateBack()
  },
})
