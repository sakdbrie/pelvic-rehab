// 原型图：30 预约管理页面（医生端）
// 行为依据：功能文档 30（分类+项目展示；新增/删除分类；编辑/上传→31；决策：统一弹窗样式）
import { createAppointmentItemCategory, deleteAppointmentItemCategory, DoctorApptCategory, getAppointmentItemCategories } from '../../utils/api'

Page({
  data: {
    cats: [] as DoctorApptCategory[],
    sel: -1,
    cur: null as DoctorApptCategory | null,
    loading: true,
    addModalVisible: false,
    delModalVisible: false,
    newCatName: '',
  },
  onLoad() {
    this.loadData()
  },
  loadData() {
    getAppointmentItemCategories()
      .then((cats) => {
        const sel = cats.length ? cats[0].categoryId : -1
        const cur = cats.length ? cats[0] : null
        this.setData({ cats, sel, cur, loading: false })
      })
      .catch(() => this.setData({ loading: false }))
  },
  onBack() {
    wx.navigateBack()
  },
  switchCat(e: any) {
    const id = Number(e.currentTarget.dataset.id)
    if (id < 0) {
      this.setData({ addModalVisible: true, newCatName: '' })
      return
    }
    const cur = this.data.cats.find((c) => c.categoryId === id) || this.data.cats[0]
    this.setData({ sel: id, cur })
  },
  goEdit(e: any) {
    // 功能文档 30：点击"编辑"跳转【31 预约管理详情页面】，带项目数据
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/appointment-edit/appointment-edit?mode=edit&itemId=${id}` })
  },
  goNew() {
    // 功能文档 30：点击"上传"在该分类下新增具体项目 →【31 预约管理详情页面】
    const cur = this.data.cur
    const url = cur ? `/pages/appointment-edit/appointment-edit?mode=new&categoryId=${cur.categoryId}` : '/pages/appointment-edit/appointment-edit?mode=new'
    wx.navigateTo({ url })
  },
  openDelModal() {
    this.setData({ delModalVisible: true })
  },
  closeDelModal() {
    this.setData({ delModalVisible: false })
  },
  confirmDelModal() {
    if (!this.data.cur) return
    deleteAppointmentItemCategory(this.data.cur.categoryId)
      .then(() => {
        this.setData({ delModalVisible: false })
        wx.showToast({ title: '已删除', icon: 'none' })
        this.loadData()
      })
      .catch(() => this.setData({ delModalVisible: false }))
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
    createAppointmentItemCategory({ name })
      .then(() => {
        this.setData({ addModalVisible: false })
        wx.showToast({ title: '新增成功', icon: 'success' })
        this.loadData()
      })
      .catch(() => this.setData({ addModalVisible: false }))
  },
  noop() {},
})
