// 原型图：27 患者管理页面（医生端）
// TODO: 联调后端接口 utils/api.ts searchPatients（患者列表/按姓名查询）
interface PatientRow {
  name: string
  sub: string
}
// mock 数据（与原型 27 页列表一致）：
// TODO: 替换为接口数据
const MOCK_PATIENTS: PatientRow[] = [
  { name: '王丽', sub: '已连续打卡 5 天 · 今日打卡已完成' },
  { name: '李梅', sub: '已连续打卡 2 天 · 今日打卡未完成' },
  { name: '张伟', sub: '已连续打卡 12 天 · 今日打卡已完成' },
  { name: '陈静', sub: '已连续打卡 8 天 · 今日打卡已完成' },
  { name: '赵强', sub: '已连续打卡 1 天 · 今日打卡未完成' },
]

Page({
  data: {
    patients: MOCK_PATIENTS as PatientRow[],
    filtered: MOCK_PATIENTS as PatientRow[],
    keyword: '',
  },
  onBack() {
    wx.navigateBack()
  },
  onSearchInput(e: any) {
    const kw = (e.detail.value || '').trim().toLowerCase()
    const filtered = this.data.patients.filter((p) => p.name.toLowerCase().indexOf(kw) > -1)
    this.setData({ keyword: e.detail.value, filtered })
  },
  goDetail(e: any) {
    // 功能文档 27：点击任意患者跳转【28 患者详情页面（医生端）】
    const index = e.currentTarget.dataset.index
    const p = this.data.filtered[index]
    wx.navigateTo({ url: `/pages/patient-detail/patient-detail?name=${encodeURIComponent(p.name)}` })
  },
})
