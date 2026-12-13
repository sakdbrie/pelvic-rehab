// 原型图：06 历史记录详情页面（患者端）
// 行为依据：功能文档 06（展示记录详情；删除→确认弹窗→删除后回 05；不能修改）
import { deleteDiaryRecord, getDiaryRecordDetail } from '../../utils/api'

Page({
  data: {
    recordId: 0,
    type: 'urine',
    cap: '',
    lines: [] as { label: string; value: string }[],
    modalVisible: false,
    loading: true,
  },
  onLoad(query: Record<string, string>) {
    const recordId = Number(query.id)
    const type = query.type || 'urine'
    this.setData({ recordId, type })
    this.fetch()
  },
  fetch() {
    this.setData({ loading: true })
    getDiaryRecordDetail(this.data.recordId, this.data.type)
      .then((detail) => {
        this.setData({ cap: detail.cap, lines: detail.lines, loading: false })
      })
      .catch(() => {
        this.setData({ loading: false })
      })
  },
  onShowDeleteConfirm() {
    this.setData({ modalVisible: true })
  },
  onCancelDelete() {
    this.setData({ modalVisible: false })
  },
  onConfirmDelete() {
    this.setData({ modalVisible: false })
    deleteDiaryRecord(this.data.recordId, this.data.type)
      .then(() => {
        wx.showToast({ title: '已删除', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 400)
      })
      .catch(() => {
        // 错误已由 request 层统一提示
      })
  },
  onBack() {
    wx.navigateBack()
  },
})
