// 原型图：06 历史记录详情页面（患者端）
// 行为依据：功能文档 06（展示记录详情；删除→确认弹窗→删除后回 05；不能修改）
interface DetailData {
  cap: string
  lines: { label: string; value: string }[]
}

// TODO: 替换为接口数据 utils/api.ts getDiaryRecordDetail（按记录ID获取）
const MOCK_DETAIL: DetailData = {
  cap: '排尿记录详情',
  lines: [
    { label: '排尿时间', value: '2026-10-01 08:30' },
    { label: '进水量', value: '250 ml' },
    { label: '漏尿量', value: '0 ml' },
    { label: '自排尿量', value: '300 ml' },
    { label: '导尿量', value: '150 ml' },
    { label: '其他描述', value: '—' },
  ],
}

Page({
  data: {
    cap: MOCK_DETAIL.cap,
    lines: MOCK_DETAIL.lines,
    modalVisible: false,
  },
  onShowDeleteConfirm() {
    this.setData({ modalVisible: true })
  },
  onCancelDelete() {
    this.setData({ modalVisible: false })
  },
  onConfirmDelete() {
    this.setData({ modalVisible: false })
    // TODO: 联调后端接口 utils/api.ts deleteDiaryRecord(recordId)（删除该条记录）
    wx.showToast({ title: '已删除', icon: 'none' })
    wx.navigateBack()
  },
  onBack() {
    wx.navigateBack()
  },
})
