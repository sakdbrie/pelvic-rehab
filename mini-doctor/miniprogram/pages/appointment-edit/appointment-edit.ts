// 原型图：31 预约管理详情页面（医生端）
// mode=edit 回显项目数据（api.getAppointmentItemDetail）；mode=new 为空（categoryId 由参数带入）
import { deleteAppointmentItem, getAppointmentItemDetail, getAppointmentItemCategories, resolveCreatedId, saveAppointmentItem, updateAppointmentItem } from '../../utils/api'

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
    deleting: false,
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
        const options = (cats || []).map((c) => ({ id: c.categoryId, name: c.name }))
        this.setData({ categoryOptions: options })
        const curId = this.data.item.categoryId
        if (!curId && options.length) {
          // 未带入分类：默认第一个
          this.setData({ 'item.categoryId': options[0].id, 'item.categoryName': options[0].name })
          return
        }
        // 已带入/已回显分类ID：补全分类名称（新建从 30 页带 categoryId 进入时 categoryName 为空）
        if (curId && !this.data.item.categoryName) {
          const hit = options.find((o) => o.id === curId)
          if (hit) this.setData({ 'item.categoryName': hit.name })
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
    const val = e.currentTarget.dataset.val
    const patch: any = { 'item.reservationType': val, reservationDdOpen: false }
    // 单独预约人数上限固定为 1（与后端校验一致）
    if (val === '单独预约') patch['item.capacity'] = 1
    this.setData(patch)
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
    if (!Number.isInteger(duration) || duration < 1) {
      wx.showToast({ title: '请输入治疗时长（正整数分钟）', icon: 'none' })
      return
    }
    // 单独预约人数上限固定 1；可并行取前端输入（至少 1 的整数）
    const capacity = item.reservationType === '可并行' ? Math.max(1, Math.floor(Number(item.capacity) || 1)) : 1
    const payload = {
      categoryId: item.categoryId,
      name: String(item.name).trim(),
      durationMinutes: duration,
      description: item.desc,
      reservationType: item.reservationType,
      capacity,
    }
    const isCreate = !(mode === 'edit' && itemId)
    this.setData({ saving: true })
    const action: Promise<number | void> = isCreate
      ? saveAppointmentItem(payload)
      : updateAppointmentItem(itemId, payload)
    action
      .then((res) => {
        // 功能文档 31：保存后数据库新建/修改，页面变不可编辑态
        const patch: any = {
          editable: false,
          item: { ...item, name: payload.name, duration: String(payload.durationMinutes), capacity: payload.capacity },
        }
        // 新建成功后记下后端返回的项目ID并切到编辑模式，后续再保存走修改、删除可用，避免重复新建
        const newId = isCreate ? resolveCreatedId(res, 'itemId') : 0
        if (newId) {
          patch.itemId = newId
          patch.mode = 'edit'
        }
        this.setData(patch)
        wx.showToast({ title: '保存成功', icon: 'success' })
        // 新建但后端未返回项目ID：返回管理页刷新列表，避免停留在无ID状态再次保存造成重复新建
        if (isCreate && !newId) {
          setTimeout(() => wx.navigateBack(), 700)
        }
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
    if (this.data.deleting) return
    if (!this.data.itemId) {
      this.setData({ delModalVisible: false })
      wx.navigateBack()
      return
    }
    this.setData({ deleting: true })
    deleteAppointmentItem(this.data.itemId)
      .then(() => {
        this.setData({ delModalVisible: false })
        wx.showToast({ title: '已删除', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 700)
      })
      .catch(() => this.setData({ delModalVisible: false }))
      .finally(() => this.setData({ deleting: false }))
  },
  noop() {},
})
