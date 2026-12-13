// 原型图：19 孕产情况（患者端）
// 行为依据：功能文档 19（孕产情况采集表字段；保存→修改患者数据→返回 16 个人中心；仅女性可见入口）
// TODO: 字段清单依据【女性/男性盆底信息采集表.doc】（未随仓库提供），本页按原型图可见字段实现，其余字段待确认补充
const YEARS: string[] = []
for (let y = 2026; y >= 1926; y--) YEARS.push(String(y))
const MONTHS: string[] = []
for (let m = 1; m <= 12; m++) MONTHS.push(String(m))

Page({
  data: {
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
    birthWeight: '0', // 胎儿出生体重
    midwifery: '无', midwiferyOpen: false, midwiferyOptions: ['无', '有'],   // 助产方式
    midwifery2: '产钳', midwifery2Open: false, midwifery2Options: ['产钳', '胎头吸引'],
    // 孕期情况
    preWeight: '0',   // 孕前
    preBirthWeight: '0', // 产前
    gainWeight: '0',  // 增重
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
  },
  onLoad() {
    this.rebuildDays()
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
    const key = e.currentTarget.dataset.key as string
    this.setData({ [`${key}Open`]: !(this.data as any)[`${key}Open`] } as any)
  },
  pickOption(e: any) {
    const { key, val } = e.currentTarget.dataset
    this.setData({ [key as string]: val, [`${key}Open`]: false } as any)
    if (key === 'birthYear' || key === 'birthMonth') this.rebuildDays()
  },
  onInput(e: any) {
    const key = e.currentTarget.dataset.key as string
    this.setData({ [key]: e.detail.value } as any)
  },
  onSave() {
    // TODO: 联调后端接口 utils/api.ts savePregnancy（修改患者数据）
    console.log('save pregnancy', this.data)
    wx.navigateBack()
  },
  onBack() {
    wx.navigateBack()
  },
})
