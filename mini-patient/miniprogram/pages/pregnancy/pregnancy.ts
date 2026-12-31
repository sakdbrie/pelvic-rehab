// 原型图：19 孕产情况（患者端）
// 行为依据：功能文档 19（孕产情况采集表字段；保存→修改患者数据→返回 16 个人中心；仅女性可见入口）
// 决策：字段以数据库为准（孕产史摘要 + 妊娠记录序号1；VAS 精确值待采集表确认，按"有=5/无=0"）
import { getMyProfile, savePregnancy } from '../../utils/api'

const YEARS: string[] = []
for (let y = 2026; y >= 1926; y--) YEARS.push(String(y))
const MONTHS: string[] = []
for (let m = 1; m <= 12; m++) MONTHS.push(m < 10 ? '0' + m : String(m))

Page({
  data: {
    editMode: false, // 编辑 / 只读 切换（决策：默认非编辑态）
    // 产科史
    birthYear: '2020', birthYearOpen: false, years: YEARS,
    birthMonth: '06', birthMonthOpen: false, months: MONTHS,
    birthDay: '15', birthDayOpen: false, days: [] as string[],
    pregnant: '0',   // 怀孕
    delivery: '1',   // 分娩
    abort: '0',      // 流产
    deliveryMode: '剖宫产', deliveryModeOpen: false, deliveryModeOptions: ['顺产', '剖宫产'],
    naturalType: '会阴侧切术', naturalTypeOpen: false, naturalTypeOptions: ['会阴侧切术', '会阴撕裂', '无损伤'], // 顺产情况
    painless: '否', painlessOpen: false, painlessOptions: ['否', '是'],       // 无痛分娩
    headDelivery: '否', headDeliveryOpen: false, headDeliveryOptions: ['否', '是'], // 头位正常分娩
    birthWeight: '', // 胎儿出生体重
    midwifery: '无', midwiferyOpen: false, midwiferyOptions: ['无', '产钳', '胎头吸引'],
    // 孕期情况
    preWeight: '',   // 孕前
    preBirthWeight: '', // 产前
    gainWeight: '',  // 增重
    sleep: '左侧', sleepOpen: false, sleepOptions: ['左侧', '右侧', '仰卧'], // 睡觉体位
    incontinence: '无', incontinenceOpen: false, incontinenceOptions: ['无', '有'], // 尿失禁
    stool: '正常', stoolOpen: false, stoolOptions: ['正常', '失禁', '便秘'], // 大便
    bp: '正常', bpOpen: false, bpOptions: ['高', '低', '正常'],   // 血压
    bg: '正常', bgOpen: false, bgOptions: ['高', '低', '正常'],   // 血糖
    thyroid: '甲减', thyroidOpen: false, thyroidOptions: ['甲减', '甲亢'], // 甲状腺功能
    lowBack: '无', lowBackOpen: false, lowBackOptions: ['无', '有'],   // 腰背痛
    pubis: '无', pubisOpen: false, pubisOptions: ['无', '有'],        // 耻骨疼痛
    leg: '无', legOpen: false, legOptions: ['无', '有'],              // 下肢疼痛
    morning: '轻微', morningOpen: false, morningOptions: ['无', '轻微', '强烈'], // 妊娠反应
    itch: '无', itchOpen: false, itchOptions: ['无', '有'],           // 会阴瘙痒
    diet: '正常', dietOpen: false, dietOptions: ['正常', '食欲下降'], // 饮食情况
    sex: '无', sexOpen: false, sexOptions: ['有', '无'],              // 性生活
    saving: false,
  },
  onLoad() {
    this.rebuildDays()
    this.prefill()
  },
  prefill() {
    getMyProfile()
      .then((profile) => {
        const p = profile.pregnancy
        if (!p) return
        const patch: Record<string, unknown> = {}
        if (p.pregnant != null) patch.pregnant = String(p.pregnant)
        if (p.delivery != null) patch.delivery = String(p.delivery)
        if (p.abort != null) patch.abort = String(p.abort)
        if (p.deliveryDate) {
          const parts = p.deliveryDate.split('-')
          if (parts[0]) patch.birthYear = parts[0]
          if (parts[1]) patch.birthMonth = parts[1]
          if (parts[2]) patch.birthDay = parts[2]
        }
        if (p.deliveryMode) patch.deliveryMode = p.deliveryMode
        if (p.naturalType) patch.naturalType = p.naturalType
        if (p.painless) patch.painless = p.painless
        if (p.headDelivery) patch.headDelivery = p.headDelivery
        if (p.birthWeight != null) patch.birthWeight = String(Number(p.birthWeight))
        if (p.midwifery) patch.midwifery = p.midwifery
        if (p.preWeight != null) patch.preWeight = String(Number(p.preWeight))
        if (p.preBirthWeight != null) patch.preBirthWeight = String(Number(p.preBirthWeight))
        if (p.gainWeight != null) patch.gainWeight = String(Number(p.gainWeight))
        if (p.sleep) patch.sleep = p.sleep
        if (p.incontinence) patch.incontinence = p.incontinence
        if (p.stool) patch.stool = p.stool
        if (p.bp) patch.bp = p.bp
        if (p.bg) patch.bg = p.bg
        if (p.thyroid) patch.thyroid = p.thyroid
        if (p.lowBack) patch.lowBack = p.lowBack
        if (p.pubis) patch.pubis = p.pubis
        if (p.leg) patch.leg = p.leg
        if (p.morning) patch.morning = p.morning
        if (p.itch) patch.itch = p.itch
        if (p.diet) patch.diet = p.diet
        if (p.sex) patch.sex = p.sex
        this.setData(patch as any)
        this.rebuildDays()
      })
      .catch(() => {})
  },
  rebuildDays() {
    const max = new Date(Number(this.data.birthYear), Number(this.data.birthMonth), 0).getDate()
    const days: string[] = []
    for (let d = 1; d <= max; d++) days.push(d < 10 ? '0' + d : String(d))
    let day = this.data.birthDay
    if (Number(day) > max) day = days[days.length - 1]
    this.setData({ days, day })
  },
  toggleDropdown(e: any) {
    if (!this.data.editMode) return
    const key = e.currentTarget.dataset.key as string
    // 互斥下拉：翻转目标下拉，同时关闭其他已打开的下拉
    const dd = this.data as any
    const patch: any = { [key as string]: !dd[key] }
    Object.keys(dd).forEach((k) => { if (k.endsWith('Open') && k !== key) patch[k] = false })
    this.setData(patch)
  },
  pickOption(e: any) {
    if (!this.data.editMode) return
    const { key, val } = e.currentTarget.dataset
    this.setData({ [key as string]: val, [`${key}Open`]: false } as any)
    if (key === 'birthYear' || key === 'birthMonth') this.rebuildDays()
  },
  onInput(e: any) {
    if (!this.data.editMode) return
    const key = e.currentTarget.dataset.key as string
    this.setData({ [key]: e.detail.value } as any)
  },
  onSave() {
    const d = this.data
    const num = (v: string) => (v === '' ? null : Number(v))
    // 19-03 信息校验：所有输入项已填才能弹出确认弹窗（功能文档 19-03）
    if (d.birthWeight === '' || d.preWeight === '' || d.preBirthWeight === '' || d.gainWeight === '') {
      wx.showToast({ title: '请填写完整孕产信息', icon: 'none' })
      return
    }
    wx.showModal({
      title: '提示',
      content: '确认保存孕产情况？',
      success: (res) => {
        if (!res.confirm) return
        this.setData({ saving: true })

    savePregnancy({
      pregnant: num(d.pregnant),
      delivery: num(d.delivery),
      abort: num(d.abort),
      deliveryDate: `${d.birthYear}-${d.birthMonth}-${d.birthDay}`,
      deliveryMode: d.deliveryMode,
      naturalType: d.naturalType,
      painless: d.painless,
      headDelivery: d.headDelivery,
      birthWeight: num(d.birthWeight),
      midwifery: d.midwifery,
      preWeight: num(d.preWeight),
      preBirthWeight: num(d.preBirthWeight),
      gainWeight: num(d.gainWeight),
      sleep: d.sleep,
      incontinence: d.incontinence,
      stool: d.stool,
      bp: d.bp,
      bg: d.bg,
      thyroid: d.thyroid,
      lowBack: d.lowBack,
      pubis: d.pubis,
      leg: d.leg,
      morning: d.morning,
      itch: d.itch,
      diet: d.diet,
      sex: d.sex,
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
    })
  },
  toggleEdit() {
    this.setData({ editMode: !this.data.editMode })
  },
  onBack() {
    wx.navigateBack()
  },
})
