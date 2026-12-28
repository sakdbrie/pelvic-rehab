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
    submitting: false,
    deleting: false,
  },
  onShow() {
    // 从预约管理详情页（31）返回时重新拉取（新增/编辑/删除后列表同步）
    this.loadData()
  },
  loadData() {
    getAppointmentItemCategories()
      .then((cats) => {
        const list = cats || []
        // 刷新后尽量保留原来选中的分类，不存在则回到第一个
        const keep = list.find((c) => c.categoryId === this.data.sel) || list[0] || null
        this.setData({ cats: list, sel: keep ? keep.categoryId : -1, cur: keep, loading: false })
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
    if (!this.data.cur) {
      wx.showToast({ title: '暂无可删除的分类', icon: 'none' })
      return
    }
    this.setData({ delModalVisible: true })
  },
  closeDelModal() {
    this.setData({ delModalVisible: false })
  },
  confirmDelModal() {
    if (this.data.deleting) return
    if (!this.data.cur) return
    this.setData({ deleting: true })
    deleteAppointmentItemCategory(this.data.cur.categoryId)
      .then(() => {
        this.setData({ delModalVisible: false })
        wx.showToast({ title: '已删除', icon: 'none' })
        this.loadData()
      })
      .catch(() => this.setData({ delModalVisible: false }))
      .finally(() => this.setData({ deleting: false }))
  },
  closeAddModal() {
    this.setData({ addModalVisible: false })
  },
  onNewCatInput(e: any) {
    this.setData({ newCatName: e.detail.value })
  },
  confirmAddModal() {
    if (this.data.submitting) return
    const name = this.data.newCatName.trim()
    if (!name) {
      wx.showToast({ title: '请输入分类名称', icon: 'none' })
      return
    }
    this.setData({ submitting: true })
    createAppointmentItemCategory({ name })
      .then(() => {
        this.setData({ addModalVisible: false })
        wx.showToast({ title: '新增成功', icon: 'success' })
        this.loadData()
      })
      .catch(() => this.setData({ addModalVisible: false }))
      .finally(() => this.setData({ submitting: false }))
  },
  noop() {},
})
