// 原型图：27 患者管理页面（医生端）
// 行为依据：功能文档 27（展示全部患者；按姓名查询；点击任意患者→28 患者详情）
import { PatientRow, searchPatients } from '../../utils/api'

Page({
  data: {
    patients: [] as PatientRow[],
    filtered: [] as PatientRow[],
    keyword: '',
    loading: true,
  },
  onLoad() {
    this.loadPatients()
  },
  loadPatients(keyword?: string) {
    searchPatients(keyword)
      .then((rows) => {
        this.setData({ patients: rows, filtered: rows, loading: false })
      })
      .catch(() => this.setData({ loading: false }))
  },
  onBack() {
    wx.navigateBack()
  },
  onSearchInput(e: any) {
    const kw = (e.detail.value || '').trim()
    this.setData({ keyword: e.detail.value })
    // 功能文档 27：查询对应的患者（按姓名）
    searchPatients(kw || undefined)
      .then((rows) => this.setData({ filtered: rows }))
      .catch(() => {})
  },
  goDetail(e: any) {
    // 功能文档 27：点击任意患者跳转【28 患者详情页面（医生端）】
    const index = e.currentTarget.dataset.index
    const p = this.data.filtered[index]
    if (!p) return
    wx.navigateTo({ url: `/pages/patient-detail/patient-detail?patientId=${p.id}&name=${encodeURIComponent(p.name)}` })
  },
})
