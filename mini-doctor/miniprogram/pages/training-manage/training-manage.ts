// 原型图：23 训练内容管理页面（医生端）
// 行为依据：功能文档 23（展示训练计划；编辑/上传→24；新增/删除分类带确认弹窗）
import { TrainingContentBrief, createTrainingCategory, deleteTrainingCategory, getTrainingCategories, TrainingCategoryGroup } from '../../utils/api'

const FORM_LABELS: Record<string, string> = { 视频: '视频', 音频: '语音', 文本: '图文' }

function fmtDuration(seconds?: number): string {
  const total = seconds || 0
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`
}

interface TrainItem {
  id: number
  name: string
  sub: string
}

Page({
  data: {
    tab: 'sport' as string,
    sel: { sport: -1, pelvic: -1 } as Record<string, number>,
    selId: -1,
    catsByKey: {} as Record<string, TrainingCategoryGroup[]>,
    cats: [] as TrainingCategoryGroup[],
    cur: { id: -1, name: '', items: [] as TrainItem[] },
    loading: true,
    addModalVisible: false,
    delModalVisible: false,
    newCatName: '',
    submitting: false,
    deleting: false,
  },
  onShow() {
    // 从训练内容编辑页（24）返回时重新拉取，保证新增/编辑/删除后列表同步
    this.loadData()
  },
  onBack() {
    wx.navigateBack()
  },
  loadData() {
    const prevSel = this.data.sel || {}
    getTrainingCategories()
      .then((resp) => {
        const modules = resp.modules || []
        const byKey: Record<string, TrainingCategoryGroup[]> = { sport: [], pelvic: [] }
        modules.forEach((m) => {
          const key = m.module === '盆底训练' ? 'pelvic' : 'sport'
          byKey[key] = m.categories || []
        })
        const sel: Record<string, number> = {}
        Object.keys(byKey).forEach((k) => {
          // 刷新后尽量保留原来选中的分类，不存在则回到第一个
          const keep = byKey[k].some((c) => c.id === prevSel[k])
          sel[k] = keep ? prevSel[k] : (byKey[k].length ? byKey[k][0].id : -1)
        })
        this.setData({ catsByKey: byKey, sel, loading: false })
        this.render()
      })
      .catch(() => this.setData({ loading: false }))
  },
  render() {
    const { tab, sel } = this.data
    const cats = ((this.data as any).catsByKey || {})[tab] || []
    const cur = cats.find((c: TrainingCategoryGroup) => c.id === sel[tab]) || cats[0] || null
    this.setData({
      cats,
      selId: cur ? cur.id : -1,
      cur: cur
        ? {
            id: cur.id,
            name: cur.name,
            items: (cur.contents || []).map((c: TrainingContentBrief) => ({
              id: c.id,
              name: c.name,
              sub: `${FORM_LABELS[c.form] || c.form} · ${fmtDuration(c.durationSeconds)}`,
            })),
          }
        : { id: -1, name: '', items: [] },
    })
  },
  switchTab(e: any) {
    this.setData({ tab: e.currentTarget.dataset.key as string })
    this.render()
  },
  switchCat(e: any) {
    this.setData({ [`sel.${this.data.tab}`]: Number(e.currentTarget.dataset.id) })
    this.render()
  },
  goEdit(e: any) {
    // 功能文档 23：编辑/上传均跳转【24 训练内容编辑】，编辑带内容ID
    const id = e.currentTarget.dataset.id
    const url = id ? `/pages/training-edit/training-edit?mode=edit&contentId=${id}` : '/pages/training-edit/training-edit?mode=new'
    wx.navigateTo({ url })
  },
  goUpload() {
    const cur = this.data.cur as { id: number }
    const categoryId = cur.id
    const url = categoryId && categoryId > 0
      ? `/pages/training-edit/training-edit?mode=new&categoryId=${categoryId}`
      : '/pages/training-edit/training-edit?mode=new'
    wx.navigateTo({ url })
  },
  openAddModal() {
    this.setData({ addModalVisible: true, newCatName: '' })
  },
  closeAddModalByMask() {
    this.setData({ addModalVisible: false })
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
    const module = this.data.tab === 'pelvic' ? '盆底训练' : '运动训练'
    this.setData({ submitting: true })
    createTrainingCategory({ name, module })
      .then(() => {
        this.setData({ addModalVisible: false })
        wx.showToast({ title: '新增成功', icon: 'success' })
        this.loadData()
      })
      .catch(() => this.setData({ addModalVisible: false }))
      .finally(() => this.setData({ submitting: false }))
  },
  openDelModal() {
    const curId = this.data.sel[this.data.tab]
    if (!curId || curId < 0) {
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
    const id = this.data.sel[this.data.tab]
    if (!id || id < 0) return
    this.setData({ deleting: true })
    deleteTrainingCategory(id)
      .then(() => {
        this.setData({ delModalVisible: false })
        wx.showToast({ title: '已删除', icon: 'none' })
        this.loadData()
      })
      .catch(() => this.setData({ delModalVisible: false }))
      .finally(() => this.setData({ deleting: false }))
  },
  noop() {},
})
