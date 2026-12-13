// 原型图：30 预约管理页面（医生端）
// TODO: 联调后端接口 utils/api.ts getAppointmentItemCategories / createAppointmentItemCategory / deleteAppointmentItemCategory
interface ApItem { name: string; duration: string }
interface ApCat { id: string; name: string; items: ApItem[] }
// mock 数据（与原型 30 页一致）：
// TODO: 替换为接口数据
const MOCK_CATS: ApCat[] = [
  { id: 'c1', name: '盆底治疗', items: [
    { name: '盆底肌筋膜手法', duration: '20' },
    { name: '盆底生物反馈治疗', duration: '20' },
    { name: '盆底磁刺激治疗', duration: '20' },
  ]},
  { id: 'c2', name: '运动康复', items: [
    { name: '产后运动康复', duration: '40' },
    { name: '体态调整运动康复', duration: '40' },
    { name: '运动康复团课', duration: '40' },
  ]},
  { id: 'c3', name: '理疗项目', items: [
    { name: '中频电疗', duration: '20' },
    { name: '针灸治疗', duration: '25' },
    { name: '超声治疗', duration: '10' },
    { name: '中药熏洗', duration: '20' },
    { name: '超短波', duration: '20' },
  ]},
  { id: 'c4', name: '评估项目', items: [
    { name: '盆底功能评估（手测）', duration: '15' },
    { name: '盆底表面肌电评估', duration: '20' },
  ]},
]

Page({
  data: {
    cats: MOCK_CATS as ApCat[],
    sel: 'c1',
    cur: MOCK_CATS[0] as ApCat,
    addModalVisible: false,
    delModalVisible: false,
    newCatName: '',
  },
  onBack() {
    wx.navigateBack()
  },
  switchCat(e: any) {
    const id = e.currentTarget.dataset.id
    if (id === '__new__') {
      // TODO: 原型为占位面板；按功能文档 30"新增"新增项目大分类，弹窗样式沿用 23 页
      this.setData({ sel: id, addModalVisible: true, newCatName: '' })
      return
    }
    const cur = this.data.cats.find((c) => c.id === id) || this.data.cats[0]
    this.setData({ sel: id, cur })
  },
  goEdit(e: any) {
    // 功能文档 30：点击"编辑"跳转【31 预约管理详情页面（医生端）】，带项目数据
    const name = e.currentTarget.dataset.name
    wx.navigateTo({ url: `/pages/appointment-edit/appointment-edit?mode=edit&name=${encodeURIComponent(name)}` })
  },
  goNew() {
    // 功能文档 30：点击"上传"在该分类下新增具体项目 →【31 预约管理详情页面】
    wx.navigateTo({ url: `/pages/appointment-edit/appointment-edit?mode=new&category=${encodeURIComponent(this.data.cur.name)}` })
  },
  openDelModal() {
    this.setData({ delModalVisible: true })
  },
  closeDelModal() {
    this.setData({ delModalVisible: false })
  },
  confirmDelModal() {
    // TODO: 联调 deleteAppointmentItemCategory（功能文档 30：删除整个分类包括其下所有项目）
    const id = this.data.sel
    const cats = this.data.cats.filter((c) => c.id !== id)
    const cur = cats[0]
    this.setData({ cats, sel: cur ? cur.id : '__new__', cur, delModalVisible: false })
  },
  closeAddModal() {
    this.setData({ addModalVisible: false })
  },
  onNewCatInput(e: any) {
    this.setData({ newCatName: e.detail.value })
  },
  confirmAddModal() {
    const name = this.data.newCatName.trim()
    if (!name) {
      wx.showToast({ title: '请输入分类名称', icon: 'none' })
      return
    }
    // TODO: 联调 createAppointmentItemCategory
    const id = 'cat_' + Date.now()
    const cat: ApCat = { id, name, items: [] }
    this.setData({ cats: this.data.cats.concat([cat]), sel: id, cur: cat, addModalVisible: false })
  },
  noop() {},
})
