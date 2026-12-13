// 原型图：18 病史（患者端）
// 行为依据：功能文档 18（病史采集表字段；保存→修改患者数据→返回 16 个人中心）
// TODO: 字段清单依据【女性/男性盆底信息采集表.doc】（未随仓库提供），本页按原型图可见字段实现，其余字段待确认补充
Page({
  data: {
    // 月经相关
    menopause: '否', menopauseOpen: false, menopauseOptions: ['否', '是'],
    cycle: '0',       // 月经周期
    duration: '0',    // 持续时间
    dysmenorrhea: '无', dysmenorrheaOpen: false, dysmenorrheaOptions: ['无', '有'],
    menopauseAge: '', // 绝经年龄
    lastPeriod: '',   // 末次月经
    // ICD-11 分类（字段选项待确认）
    icd11: '',
    // 二便与性生活
    stool: '正常', stoolOpen: false, stoolOptions: ['正常', '便秘', '大便失禁'],
    urine: '正常', urineOpen: false, urineOptions: ['正常', '尿痛', '尿失禁', '尿频尿急', '尿潴留'],
    sexFreq: '0', sexFreqUnit: '次', sexFreqUnitOpen: false, sexFreqUnitOptions: ['次', '月'],
    yeyou: '无', yeyouOpen: false, yeyouOptions: ['无', '有'], // 冶游史
    // 手术史
    surgery: '有', surgeryOpen: false, surgeryOptions: ['无', '有'],
    lapSurgery: '有', lapSurgeryOpen: false, lapSurgeryOptions: ['有', '无'],   // 腔镜手术
    pfdSurgery: '无', pfdSurgeryOpen: false, pfdSurgeryOptions: ['有', '无'],   // 盆底手术
    otherSurgery: '无', otherSurgeryOpen: false, otherSurgeryOptions: ['有', '无'], // 其他手术
    // 既往史
    history: '有', historyOpen: false, historyOptions: ['无', '有'],
  },
  toggleDropdown(e: any) {
    const key = e.currentTarget.dataset.key as string
    this.setData({ [`${key}Open`]: !(this.data as any)[`${key}Open`] } as any)
  },
  pickOption(e: any) {
    const { key, val } = e.currentTarget.dataset
    this.setData({ [key as string]: val, [`${key}Open`]: false } as any)
  },
  onInput(e: any) {
    const key = e.currentTarget.dataset.key as string
    this.setData({ [key]: e.detail.value } as any)
  },
  onSave() {
    // TODO: 联调后端接口 utils/api.ts saveMedicalHistory（修改患者数据）
    console.log('save medical history', this.data)
    wx.navigateBack()
  },
  onBack() {
    wx.navigateBack()
  },
})
