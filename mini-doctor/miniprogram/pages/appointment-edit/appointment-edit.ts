// 原型图：31 预约管理详情页面（医生端）
// mode=edit 回显项目数据；mode=new 为空（从 30 页"上传"进入，category 由参数带入）
// TODO: 联调后端接口 utils/api.ts getAppointmentItemDetail / saveAppointmentItem / updateAppointmentItem / deleteAppointmentItem
interface ApItemDetail {
  category: string
  name: string
  duration: string
  desc: string
}
// mock 数据（与原型 31 页"盆底肌筋膜手法"一致）：
// TODO: 替换为接口数据
const MOCK_ITEM: ApItemDetail = {
  category: '盆底治疗',
  name: '盆底肌筋膜手法',
  duration: '20',
  desc: '主要针对产后盆底肌高张、疼痛及盆腔器官脱垂等问题，通过专业手法松解盆底肌筋膜、改善局部血液循环、缓解肌肉高张状态，从而恢复盆底肌正常张力与功能，适用于产后盆底康复、慢性盆腔疼痛等盆底功能障碍人群。',
}

Page({
  data: {
    editable: true,
    item: MOCK_ITEM as ApItemDetail,
    delModalVisible: false,
  },
  onLoad(query: Record<string, string>) {
    // TODO: mode=edit 时联调 getAppointmentItemDetail 回显；当前用 mock
    if (query.mode === 'new') {
      this.setData({ item: { category: query.category || '', name: '', duration: '', desc: '' } })
    } else if (query.name) {
      this.setData({ item: { ...MOCK_ITEM, name: query.name } })
    }
  },
  onBack() {
    wx.navigateBack()
  },
  toggleEditable() {
    this.setData({ editable: !this.data.editable })
  },
  onInput(e: any) {
    const key = e.currentTarget.dataset.key
    this.setData({ [`item.${key}`]: e.detail.value })
  },
  saveItem() {
    // TODO: 联调 saveAppointmentItem / updateAppointmentItem（功能文档 31：保存后数据库新建/修改，页面变不可编辑态）
    this.setData({ editable: false })
    wx.showToast({ title: '保存成功', icon: 'success' })
  },
  openDelModal() {
    this.setData({ delModalVisible: true })
  },
  closeDelModal() {
    this.setData({ delModalVisible: false })
  },
  confirmDelModal() {
    // TODO: 联调 deleteAppointmentItem（功能文档 31：确认"是"→删除当前项目并跳转【30 预约管理页面】）
    this.setData({ delModalVisible: false })
    wx.showToast({ title: '已删除', icon: 'none' })
    setTimeout(() => wx.navigateBack(), 700)
  },
  noop() {},
})
