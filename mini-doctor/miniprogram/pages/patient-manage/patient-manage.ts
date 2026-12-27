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
  // 请求序号：输入搜索时只采纳最后一次请求的结果，避免慢响应覆盖新结果
  searchSeq: 0 as number,
  onShow() {
    // 首次进入与从患者详情返回时都按当前关键字刷新列表
    this.loadPatients(this.data.keyword.trim() || undefined)
  },
  loadPatients(keyword?: string) {
    const seq = ++this.searchSeq
    searchPatients(keyword)
      .then((rows) => {
        if (seq !== this.searchSeq) return
        const list = rows || []
        this.setData({ patients: list, filtered: list, loading: false })
      })
      .catch(() => {
        if (seq === this.searchSeq) this.setData({ loading: false })
      })
  },
  onBack() {
    wx.navigateBack()
  },
  onSearchInput(e: any) {
    const value = e.detail.value || ''
    const kw = value.trim()
    this.setData({ keyword: value })
    // 功能文档 27：查询对应的患者（按姓名）
    const seq = ++this.searchSeq
    searchPatients(kw || undefined)
      .then((rows) => {
        if (seq !== this.searchSeq) return
        this.setData({ filtered: rows || [] })
      })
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
