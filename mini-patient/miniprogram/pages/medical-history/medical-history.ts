// 原型图：18 病史（患者端）
// 行为依据：功能文档 18（病史采集表字段；保存→修改患者数据→返回 16 个人中心）
// 决策：字段以数据库为准（月经史 + 健康档案二便/性生活/手术史状态；ICD-11 分类暂不落库）
import { getMyProfile, saveMedicalHistory } from '../../utils/api'

Page({
  data: {
    editMode: false, // 编辑 / 只读 切换（决策：默认非编辑态）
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
  onLoad() {
    this.prefill()
  },
  prefill() {
    getMyProfile()
      .then((profile) => {
        const mh = profile.medicalHistory
        if (!mh) return
        const patch: Record<string, unknown> = {}
        if (mh.menopause) patch.menopause = mh.menopause
        if (mh.cycleDays != null) patch.cycle = String(mh.cycleDays)
        if (mh.menstruationDays != null) patch.duration = String(mh.menstruationDays)
        if (mh.dysmenorrhea) patch.dysmenorrhea = mh.dysmenorrhea
        if (mh.menopauseAge != null) patch.menopauseAge = String(mh.menopauseAge)
        if (mh.lastMenstrualYearMonth) patch.lastPeriod = mh.lastMenstrualYearMonth
        if (mh.stool) patch.stool = mh.stool
        if (mh.urine) patch.urine = mh.urine
        if (mh.sexFreq != null) patch.sexFreq = String(Number(mh.sexFreq))
        if (mh.sexFreqUnit) patch.sexFreqUnit = mh.sexFreqUnit
        if (mh.promiscuity) patch.yeyou = mh.promiscuity
        if (mh.surgery) patch.surgery = mh.surgery
        if (mh.pastHistory) patch.history = mh.pastHistory
        this.setData(patch as any)
      })
      .catch(() => {})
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
  },
  onInput(e: any) {
    if (!this.data.editMode) return
    const key = e.currentTarget.dataset.key as string
    this.setData({ [key]: e.detail.value } as any)
  },
  onSave() {
    const { menopause, cycle, duration, dysmenorrhea, menopauseAge, lastPeriod, stool, urine, sexFreq, sexFreqUnit, yeyou, surgery, history } = this.data
    // 18-03 信息校验：所有输入项已填才能弹出确认弹窗（功能文档 18-03）
    if (cycle === '' || duration === '' || menopauseAge === '' || lastPeriod === '') {
      wx.showToast({ title: '请填写完整病史信息', icon: 'none' })
      return
    }
    wx.showModal({
      title: '提示',
      content: '确认保存病史？',
      success: (res) => {
        if (!res.confirm) return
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
    })
  },
  toggleEdit() {
    this.setData({ editMode: !this.data.editMode })
  },
  onBack() {
    wx.navigateBack()
  },
})
