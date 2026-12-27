// 原型图：25 量表管理页面（医生端）
// 行为依据：功能文档 25（展示全部量表；新增量表→26 新建；编辑→26 编辑并传递数据）
import { getScaleManageList, ScaleManageRow } from '../../utils/api'

Page({
  data: {
    scales: [] as ScaleManageRow[],
    loading: true,
  },
  onShow() {
    // 从量表编辑页（26）返回时重新拉取（新增/编辑/删除后列表同步）
    this.loadScales()
  },
  loadScales() {
    getScaleManageList()
      .then((scales) => this.setData({ scales: scales || [], loading: false }))
      .catch(() => this.setData({ loading: false }))
  },
  onBack() {
    wx.navigateBack()
  },
  goNew() {
    // 功能文档 25：点击"新增量表"跳转【26 量表编辑页面（新建）】
    wx.navigateTo({ url: '/pages/assessment-edit/assessment-edit?mode=new' })
  },
  goEdit(e: any) {
    // 功能文档 25：从"编辑"进入把量表数据传递过去
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/assessment-edit/assessment-edit?mode=edit&scaleId=${id}` })
  },
})
