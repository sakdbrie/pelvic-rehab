// 原型图：31 预约管理详情页面（医生端）
// mode=edit 回显项目数据（api.getAppointmentItemDetail）；mode=new 为空（categoryId 由参数带入）
import { deleteAppointmentItem, getAppointmentItemDetail, getAppointmentItemCategories, saveAppointmentItem, updateAppointmentItem } from '../../utils/api'

Page({
  data: {
    mode: 'edit' as string,
    itemId: 0,
    editable: true,
    item: { categoryId: 0, categoryName: '', name: '', duration: '', desc: '', reservationType: '单独预约', capacity: 1 } as any,
    categoryOptions: [] as { id: number; name: string }[],
    categoryDdOpen: false,
    reservationTypeOptions: ['单独预约', '可并行'],
    reservationDdOpen: false,
    delModalVisible: false,
    saving: false,
  },
  onLoad(query: Record<string, string>) {
    const mode = query.mode === 'new' ? 'new' : 'edit'
    this.setData({ mode, itemId: Number(query.itemId) || 0 })
    this.loadCategoryOptions()
    if (mode === 'edit' && this.data.itemId) {
      getAppointmentItemDetail(this.data.itemId)
        .then((detail) => {
          this.setData({
            item: {
              categoryId: detail.categoryId,
              categoryName: detail.categoryName,
              name: detail.name,
              duration: String(detail.durationMinutes || ''),
              desc: detail.description || '',
              reservationType: detail.reservationType || '单独预约',
              capacity: detail.capacity || 1,
            },
          })
        })
        .catch(() => {})
    } else if (mode === 'new' && query.categoryId) {
      this.setData({ 'item.categoryId': Number(query.categoryId) })
    }
  },
  loadCategoryOptions() {
    getAppointmentItemCategories()
      .then((cats) => {
        const options = cats.map((c) => ({ id: c.categoryId, name: c.name }))
        this.setData({ categoryOptions: options })
        if (!this.data.item.categoryId && options.length) {
          this.setData({ 'item.categoryId': options[0].id, 'item.categoryName': options[0].name })
        }
      })
      .catch(() => {})
  },
  onBack() {
    wx.navigateBack()
  },
  toggleEditable() {
    this.setData({ editable: !this.data.editable })
  },
  toggleCategoryDd() {
    this.setData({ categoryDdOpen: !this.data.categoryDdOpen, reservationDdOpen: false })
  },
  toggleReservationDd() {
    this.setData({ reservationDdOpen: !this.data.reservationDdOpen, categoryDdOpen: false })
  },
  pickCategory(e: any) {
    const { id, name } = e.currentTarget.dataset
    this.setData({ 'item.categoryId': Number(id), 'item.categoryName': name, categoryDdOpen: false })
  },
  pickReservation(e: any) {
    this.setData({ 'item.reservationType': e.currentTarget.dataset.val, reservationDdOpen: false })
  },
  onInput(e: any) {
    const key = e.currentTarget.dataset.key
    this.setData({ [`item.${key}`]: e.detail.value })
  },
  saveItem() {
    const { item, mode, itemId, saving } = this.data
    if (saving) return
    if (!item.name || !String(item.name).trim()) {
      wx.showToast({ title: '请输入项目名称', icon: 'none' })
      return
    }
    const duration = Number(item.duration)
    if (!duration || duration < 1) {
      wx.showToast({ title: '请输入治疗时长', icon: 'none' })
      return
    }
    const payload = {
      categoryId: item.categoryId,
      name: String(item.name).trim(),
      durationMinutes: duration,
      description: item.desc,
      reservationType: item.reservationType,
      capacity: item.reservationType === '可并行' ? Number(item.capacity) || 1 : 1,
    }
    this.setData({ saving: true })
    const action = mode === 'edit' && itemId
      ? updateAppointmentItem(itemId, payload)
      : saveAppointmentItem(payload).then(() => undefined)
    action
      .then(() => {
        // 功能文档 31：保存后数据库新建/修改，页面变不可编辑态
        this.setData({ editable: false })
        wx.showToast({ title: '保存成功', icon: 'success' })
      })
      .catch(() => {})
      .finally(() => this.setData({ saving: false }))
  },
  openDelModal() {
    this.setData({ delModalVisible: true })
  },
  closeDelModal() {
    this.setData({ delModalVisible: false })
  },
  confirmDelModal() {
    if (!this.data.itemId) return
    deleteAppointmentItem(this.data.itemId)
      .then(() => {
        this.setData({ delModalVisible: false })
        wx.showToast({ title: '已删除', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 700)
      })
      .catch(() => this.setData({ delModalVisible: false }))
  },
  noop() {},
})
