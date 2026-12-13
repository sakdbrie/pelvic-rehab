// 原型图：18 病史（患者端）
// 行为依据：功能文档 18（病史采集表字段；保存→修改患者数据→返回 16 个人中心）
// 决策：字段以数据库为准（月经史 + 健康档案二便/性生活/手术史状态；ICD-11 分类暂不落库）
import { saveMedicalHistory } from '../../utils/api'

Page({
  data: {
    // 月经相关
    menopause: '否', menopauseOpen: false, menopauseOptions: ['否', '是'],
    cycle: '',        // 月经周期（天）
    duration: '',     // 持续时间（天）
    dysmenorrhea: '无', dysmenorrheaOpen: false, dysmenorrheaOptions: ['无', '有'],
    menopauseAge: '', // 绝经年龄
    lastPeriod: '',   // 末次月经 YYYY-MM
    // ICD-11 分类（决策：暂不落库）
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
    saving: false,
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
    const { menopause, cycle, duration, dysmenorrhea, menopauseAge, lastPeriod, stool, urine, sexFreq, sexFreqUnit, yeyou, surgery, history } = this.data
    this.setData({ saving: true })
    saveMedicalHistory({
      menopause,
      cycleDays: cycle === '' ? null : Number(cycle),
      menstruationDays: duration === '' ? null : Number(duration),
      dysmenorrhea,
      menopauseAge: menopauseAge === '' ? null : Number(menopauseAge),
      lastMenstrualYearMonth: lastPeriod || null,
      stool,
      urine,
      sexFreq: sexFreq === '' ? null : Number(sexFreq),
      sexFreqUnit,
      promiscuity: yeyou,
      surgery,
      pastHistory: history,
      // TODO: 腔镜/盆底/其他手术分项与 ICD-11 分类待采集表确认后落库（surgery_history/patient_conditions）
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
