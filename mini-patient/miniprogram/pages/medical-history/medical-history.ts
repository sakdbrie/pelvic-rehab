// 原型图：18 病史（患者端）
// 行为依据：功能文档 18（病史采集表字段；保存→修改患者数据→返回 16 个人中心）
// 决策：字段以数据库为准（月经史 + 健康档案二便/性生活 + 病史条目 patient_conditions + 手术史 surgery_history）
import { getMyProfile, saveMedicalHistory } from '../../utils/api'

const PAST_LABELS: string[] = [
  '糖尿病', '高血压', '肥胖（BMI≥）', '神经损伤（中枢/周围）', '腰椎疾病', '性病', '坐骨神经痛',
  '甲状腺（甲亢/甲减）', '呼吸系统疾病', '不孕症', '阴道炎', '卵巢囊肿', '子宫（肌瘤/腺瘤）',
  '乳腺（增生，结节，手术，其他）',
]
const ICD_LABELS: string[] = [
  '性欲减退', '性唤起障碍', '性高潮障碍', '性高潮缺失', '与盆腔器官脱垂的性功能障碍',
  '阴道或尿道外口松弛所引起的感觉减退', '性交梗阻', '性交痛-插入障碍', '有病因的性功能障碍和性交痛疾患',
]
const MALE_LABELS: string[] = ['性欲障碍', '勃起障碍', '插入障碍', '射精障碍']

function buildOptions(labels: string[]) {
  return labels.map((label) => ({ label, checked: false }))
}
function checkOptions(options: { label: string; checked: boolean }[], selected?: string[] | null) {
  const set = new Set(selected || [])
  return options.map((o) => ({ ...o, checked: set.has(o.label) }))
}

Page({
  data: {
    editMode: false, // 编辑 / 只读 切换（决策：默认非编辑态）
    gender: '女', // 女：月经史 + ICD-11；男：男性性功能障碍 + 男性手术史
    // 月经相关
    menopause: '否', menopauseOpen: false, menopauseOptions: ['否', '是'],
    cycle: '',        // 月经周期（天）
    duration: '',     // 持续时间（天）
    dysmenorrhea: '无', dysmenorrheaOpen: false, dysmenorrheaOptions: ['无', '有'],
    menopauseAge: '', // 绝经年龄
    lastPeriod: '',   // 末次月经 YYYY-MM
    // 女性性功能障碍（ICD-11 分类多选 + 其他）
    icdOptions: buildOptions(ICD_LABELS),
    icdOtherOn: false,
    icdOther: '',
    icdDisplay: '',
    // 男性性功能障碍（多选 + 其他）
    maleOptions: buildOptions(MALE_LABELS),
    maleOtherOn: false,
    maleOther: '',
    maleDisplay: '',
    // 二便与性生活
    stool: '正常', stoolOpen: false, stoolOptions: ['正常', '便秘', '大便失禁'],
    urine: '正常', urineOpen: false, urineOptions: ['正常', '尿痛', '尿失禁', '尿频尿急', '尿潴留'],
    sexFreq: '0', sexFreqUnit: '次', sexFreqUnitOpen: false, sexFreqUnitOptions: ['次', '月'],
    yeyou: '无', yeyouOpen: false, yeyouOptions: ['无', '有'], // 冶游史
    // 手术明细：三项各自 无/有 + 手术年月（YYYY-MM）
    ynOptions: ['无', '有'],
    lapSurgery: '无', lapSurgeryOpen: false, lapSurgeryDate: '', lapSurgeryText: '无',
    pfdSurgery: '无', pfdSurgeryOpen: false, pfdSurgeryDate: '', pfdSurgeryText: '无',
    otherSurgery: '无', otherSurgeryOpen: false, otherSurgeryDate: '', otherSurgeryText: '无',
    prostateSurgery: '无', prostateSurgeryOpen: false, prostateSurgeryDate: '', prostateSurgeryText: '无',
    vasectomySurgery: '无', vasectomySurgeryOpen: false, vasectomySurgeryDate: '', vasectomySurgeryText: '无',
    rectalCancerSurgery: '无', rectalCancerSurgeryOpen: false, rectalCancerSurgeryDate: '', rectalCancerSurgeryText: '无',
    // 既往史多选 + 其他
    pastOptions: buildOptions(PAST_LABELS),
    pastOtherOn: false,
    pastOther: '',
    pastDisplay: '',
    saving: false,
  },
  onLoad() {
    this.prefill()
  },
  prefill() {
    getMyProfile()
      .then((profile) => {
        const patch: Record<string, unknown> = { gender: profile.gender || '女' }
        const mh = profile.medicalHistory
        if (!mh) { this.setData(patch as any); return }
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
        patch.icdOptions = checkOptions(this.data.icdOptions, mh.icd11Items)
        if (mh.icd11Other) { patch.icdOtherOn = true; patch.icdOther = mh.icd11Other }
        patch.maleOptions = checkOptions(this.data.maleOptions, mh.maleDysfunctionItems)
        if (mh.maleDysfunctionOther) { patch.maleOtherOn = true; patch.maleOther = mh.maleDysfunctionOther }
        patch.pastOptions = checkOptions(this.data.pastOptions, mh.pastHistoryItems)
        if (mh.pastHistoryOther) { patch.pastOtherOn = true; patch.pastOther = mh.pastHistoryOther }
        if (mh.lapSurgery) patch.lapSurgery = mh.lapSurgery
        if (mh.lapSurgeryDate) patch.lapSurgeryDate = mh.lapSurgeryDate
        if (mh.pfdSurgery) patch.pfdSurgery = mh.pfdSurgery
        if (mh.pfdSurgeryDate) patch.pfdSurgeryDate = mh.pfdSurgeryDate
        if (mh.otherSurgery) patch.otherSurgery = mh.otherSurgery
        if (mh.otherSurgeryDate) patch.otherSurgeryDate = mh.otherSurgeryDate
        if (mh.prostateSurgery) patch.prostateSurgery = mh.prostateSurgery
        if (mh.prostateSurgeryDate) patch.prostateSurgeryDate = mh.prostateSurgeryDate
        if (mh.vasectomySurgery) patch.vasectomySurgery = mh.vasectomySurgery
        if (mh.vasectomySurgeryDate) patch.vasectomySurgeryDate = mh.vasectomySurgeryDate
        if (mh.rectalCancerSurgery) patch.rectalCancerSurgery = mh.rectalCancerSurgery
        if (mh.rectalCancerSurgeryDate) patch.rectalCancerSurgeryDate = mh.rectalCancerSurgeryDate
        this.setData(patch as any, () => this.refreshDisplay())
      })
      .catch(() => {})
  },
  /** 刷新只读态展示文本 */
  refreshDisplay() {
    const d = this.data as any
    const icd = d.icdOptions.filter((o: any) => o.checked).map((o: any) => o.label)
    if (d.icdOtherOn) icd.push(d.icdOther ? '其他：' + d.icdOther : '其他')
    const male = d.maleOptions.filter((o: any) => o.checked).map((o: any) => o.label)
    if (d.maleOtherOn) male.push(d.maleOther ? '其他：' + d.maleOther : '其他')
    const past = d.pastOptions.filter((o: any) => o.checked).map((o: any) => o.label)
    if (d.pastOtherOn) past.push(d.pastOther ? '其他：' + d.pastOther : '其他')
    const surgeryText = (has: string, date: string) => (has === '有' ? '有' + (date ? '（' + date + '）' : '') : '无')
    this.setData({
      icdDisplay: icd.join('、'),
      maleDisplay: male.join('、'),
      pastDisplay: past.join('、'),
      lapSurgeryText: surgeryText(d.lapSurgery, d.lapSurgeryDate),
      pfdSurgeryText: surgeryText(d.pfdSurgery, d.pfdSurgeryDate),
      otherSurgeryText: surgeryText(d.otherSurgery, d.otherSurgeryDate),
      prostateSurgeryText: surgeryText(d.prostateSurgery, d.prostateSurgeryDate),
      vasectomySurgeryText: surgeryText(d.vasectomySurgery, d.vasectomySurgeryDate),
      rectalCancerSurgeryText: surgeryText(d.rectalCancerSurgery, d.rectalCancerSurgeryDate),
    })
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
    const patch: any = { [key as string]: val, [`${key}Open`]: false }
    if (key.endsWith('Surgery') && val === '无') {
      patch[`${key}Date`] = ''
    }
    this.setData(patch, () => this.refreshDisplay())
  },
  togglePast(e: any) {
    if (!this.data.editMode) return
    const idx = Number(e.currentTarget.dataset.idx)
    const options = this.data.pastOptions as { label: string; checked: boolean }[]
    this.setData({ [`pastOptions[${idx}].checked`]: !options[idx].checked } as any, () => this.refreshDisplay())
  },
  togglePastOther() {
    if (!this.data.editMode) return
    const on = !this.data.pastOtherOn
    this.setData({ pastOtherOn: on, ...(on ? {} : { pastOther: '' }) } as any, () => this.refreshDisplay())
  },
  toggleIcd(e: any) {
    if (!this.data.editMode) return
    const idx = Number(e.currentTarget.dataset.idx)
    const options = this.data.icdOptions as { label: string; checked: boolean }[]
    this.setData({ [`icdOptions[${idx}].checked`]: !options[idx].checked } as any, () => this.refreshDisplay())
  },
  toggleIcdOther() {
    if (!this.data.editMode) return
    const on = !this.data.icdOtherOn
    this.setData({ icdOtherOn: on, ...(on ? {} : { icdOther: '' }) } as any, () => this.refreshDisplay())
  },
  toggleMale(e: any) {
    if (!this.data.editMode) return
    const idx = Number(e.currentTarget.dataset.idx)
    const options = this.data.maleOptions as { label: string; checked: boolean }[]
    this.setData({ [`maleOptions[${idx}].checked`]: !options[idx].checked } as any, () => this.refreshDisplay())
  },
  toggleMaleOther() {
    if (!this.data.editMode) return
    const on = !this.data.maleOtherOn
    this.setData({ maleOtherOn: on, ...(on ? {} : { maleOther: '' }) } as any, () => this.refreshDisplay())
  },
  onInput(e: any) {
    if (!this.data.editMode) return
    const key = e.currentTarget.dataset.key as string
    this.setData({ [key]: e.detail.value } as any, () => this.refreshDisplay())
  },
  onDateChange(e: any) {
    if (!this.data.editMode) return
    const key = e.currentTarget.dataset.key as string
    this.setData({ [key]: e.detail.value } as any, () => this.refreshDisplay())
  },
  onSave() {
    const d = this.data as any
    const { gender, menopause, cycle, duration, dysmenorrhea, menopauseAge, lastPeriod, stool, urine, sexFreq, sexFreqUnit, yeyou,
      icdOptions, icdOtherOn, icdOther, maleOptions, maleOtherOn, maleOther, pastOptions, pastOtherOn, pastOther,
      lapSurgery, lapSurgeryDate, pfdSurgery, pfdSurgeryDate, otherSurgery, otherSurgeryDate,
      prostateSurgery, prostateSurgeryDate, vasectomySurgery, vasectomySurgeryDate,
      rectalCancerSurgery, rectalCancerSurgeryDate } = d
    // 18-03 信息校验：女性月经相关输入项已填才能弹出确认弹窗（功能文档 18-03）；男性无必填项
    if (gender === '女' && (cycle === '' || duration === '' || menopauseAge === '' || lastPeriod === '')) {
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
          icd11Items: gender === '女' ? icdOptions.filter((o: any) => o.checked).map((o: any) => o.label) : [],
          icd11Other: gender === '女' && icdOtherOn && icdOther ? icdOther.trim() : null,
          maleDysfunctionItems: gender === '男' ? maleOptions.filter((o: any) => o.checked).map((o: any) => o.label) : [],
          maleDysfunctionOther: gender === '男' && maleOtherOn && maleOther ? maleOther.trim() : null,
          pastHistoryItems: pastOptions.filter((o: any) => o.checked).map((o: any) => o.label),
          pastHistoryOther: pastOtherOn && pastOther ? pastOther.trim() : null,
          lapSurgery,
          lapSurgeryDate: lapSurgery === '有' ? (lapSurgeryDate || null) : null,
          pfdSurgery,
          pfdSurgeryDate: pfdSurgery === '有' ? (pfdSurgeryDate || null) : null,
          otherSurgery,
          otherSurgeryDate: otherSurgery === '有' ? (otherSurgeryDate || null) : null,
          prostateSurgery,
          prostateSurgeryDate: prostateSurgery === '有' ? (prostateSurgeryDate || null) : null,
          vasectomySurgery,
          vasectomySurgeryDate: vasectomySurgery === '有' ? (vasectomySurgeryDate || null) : null,
          rectalCancerSurgery,
          rectalCancerSurgeryDate: rectalCancerSurgery === '有' ? (rectalCancerSurgeryDate || null) : null,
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
