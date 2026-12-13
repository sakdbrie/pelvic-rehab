// 原型图：09 量表查看页面（患者端）
// 行为依据：功能文档 09（展示填写内容；删除→确认→回 07 历史记录）
import { deleteSubmission, getSubmissionDetail } from '../../utils/api'

Page({
  data: {
    submissionId: 0,
    cap: '',
    lines: [] as { label: string; value: string }[],
    totalScore: '',
    modalVisible: false,
    loading: true,
  },
  onLoad(query: Record<string, string | undefined>) {
    const submissionId = Number(query.id)
    this.setData({ submissionId })
    this.fetch()
  },
  fetch() {
    this.setData({ loading: true })
    getSubmissionDetail(this.data.submissionId)
      .then((detail) => {
        this.setData({
          cap: detail.cap,
          lines: detail.lines,
          totalScore: detail.totalScore != null ? `${detail.totalScore} 分` : '—',
          loading: false,
        })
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
    deleteSubmission(this.data.submissionId)
      .then(() => {
        wx.showToast({ title: '已删除', icon: 'none' })
        wx.redirectTo({ url: '/pages/assessment-list/assessment-list?tab=history' })
      })
      .catch(() => {
        // 错误已由 request 层统一提示
      })
  },
  onBack() {
    wx.navigateBack()
  },
})
