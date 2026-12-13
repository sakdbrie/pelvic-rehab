// 原型图：09 量表查看页面（患者端）
// 行为依据：功能文档 09（展示填写内容；删除→确认→回 07 历史记录）
interface ViewLine { label: string; value: string }

// TODO: 替换为接口数据 utils/api.ts getSubmissionDetail（按填写记录ID获取）
const MOCK_LINES: ViewLine[] = [
  { label: '填写时间', value: '2026-09-25 10:30' },
  { label: '1. 感到紧张、焦虑或不安', value: '有几天' },
  { label: '2. 难以停止或控制担忧', value: '超过一半的日子' },
  { label: '3. 对很多事情感到过度担忧', value: '有几天' },
  { label: '4. 难以放松', value: '有几天' },
  { label: '5. 因不安而无法静坐', value: '完全没有' },
  { label: '6. 变得容易烦躁', value: '超过一半的日子' },
  { label: '7. 感到害怕，好像会发生可怕的事情', value: '完全没有' },
]

Page({
  data: {
    cap: '广泛性焦虑障碍量表GAD7',
    lines: MOCK_LINES,
    totalScore: '8 分',
    modalVisible: false,
  },
  onLoad(query: Record<string, string | undefined>) {
    if (query.score) this.setData({ totalScore: `${query.score} 分` })
  },
  onShowDeleteConfirm() {
    this.setData({ modalVisible: true })
  },
  onCancelDelete() {
    this.setData({ modalVisible: false })
  },
  onConfirmDelete() {
    this.setData({ modalVisible: false })
    // TODO: 联调后端接口 utils/api.ts deleteSubmission(submissionId)（删除量表填写记录）
    wx.showToast({ title: '已删除', icon: 'none' })
    wx.redirectTo({ url: '/pages/assessment-list/assessment-list?tab=history' })
  },
  onBack() {
    wx.navigateBack()
  },
})
