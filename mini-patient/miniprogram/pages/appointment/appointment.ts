// 原型图：12 预约页面（患者端）
// 行为依据：功能文档 12（预约项目/我的预约两个面板；预约→13；核销→14；筛选；右滑取消预约）
interface ItemRow { id: number; name: string; s: string }
interface ApptRow { id: number; date: string; type: string; title: string; sub: string; status: '待就诊' | '已核销' }

// TODO: 替换为接口数据 utils/api.ts getAppointmentItems / getMyAppointments
const MOCK_ITEMS: { key: string; name: string; rows: ItemRow[] }[] = [
  { key: 'c1', name: '盆底治疗', rows: [
    { id: 1, name: '盆底肌筋膜手法', s: '20分钟 | 预约过 6 次' },
    { id: 2, name: '盆底生物反馈治疗', s: '20分钟 | 预约过 3 次' },
    { id: 3, name: '盆底磁刺激治疗', s: '20分钟 | 预约过 2 次' },
  ] },
  { key: 'c2', name: '运动康复', rows: [
    { id: 4, name: '产后运动康复', s: '40分钟 | 预约过 8 次' },
    { id: 5, name: '体态调整运动康复', s: '40分钟 | 预约过 4 次' },
    { id: 6, name: '运动康复团课', s: '40分钟 | 预约过 1 次' },
  ] },
  { key: 'c3', name: '理疗项目', rows: [
    { id: 7, name: '中频电疗', s: '20分钟 | 预约过 5 次' },
    { id: 8, name: '针灸治疗', s: '25分钟 | 预约过 3 次' },
    { id: 9, name: '超声治疗', s: '10分钟 | 预约过 2 次' },
    { id: 10, name: '中药熏洗', s: '20分钟 | 预约过 4 次' },
    { id: 11, name: '超短波', s: '20分钟 | 预约过 1 次' },
  ] },
  { key: 'c4', name: '评估项目', rows: [
    { id: 12, name: '盆底功能评估（手测）', s: '15分钟 | 预约过 2 次' },
    { id: 13, name: '盆底表面肌电评估', s: '20分钟 | 预约过 6 次' },
  ] },
]

const MOCK_APPTS: ApptRow[] = [
  { id: 1, date: '2026-10-05', type: '盆底治疗', title: '2026-10-05 09:40 盆底肌筋膜手法', sub: '盆底治疗 | 20分钟 | 东津院区', status: '待就诊' },
  { id: 2, date: '2026-10-07', type: '运动康复', title: '2026-10-07 14:00 产后运动康复', sub: '运动康复 | 40分钟 | 北院区', status: '待就诊' },
  { id: 3, date: '2026-09-28', type: '盆底治疗', title: '2026-09-28 10:20 盆底生物反馈治疗', sub: '盆底治疗 | 20分钟 | 东津院区', status: '已核销' },
  { id: 4, date: '2026-09-24', type: '理疗项目', title: '2026-09-24 15:00 中频电疗', sub: '理疗项目 | 20分钟 | 东津院区', status: '已核销' },
  { id: 5, date: '2026-09-20', type: '评估项目', title: '2026-09-20 09:00 盆底表面肌电评估', sub: '评估项目 | 20分钟 | 东津院区', status: '已核销' },
]

Page({
  data: {
    tab: 'new', // new=预约项目 history=我的预约
    activeCat: 'c1',
    cats: MOCK_ITEMS,
    currentRows: MOCK_ITEMS[0].rows as ItemRow[],
    // 我的预约：筛选
    dateFilter: '全部时间',
    dateFilterOpen: false,
    dateOptions: ['全部时间'] as string[],
    typeFilter: '全部类型',
    typeFilterOpen: false,
    typeOptions: ['全部类型'] as string[],
    appts: MOCK_APPTS,
    apptFiltered: MOCK_APPTS as (ApptRow & { offset: number })[],
    apptEmpty: false,
    // 右滑取消
    touchStartX: 0,
    // 取消确认弹窗
    cancelModal: false,
    cancelTargetId: 0,
  },
  onLoad(query: Record<string, string | undefined>) {
    if (query.tab === 'mine') this.setData({ tab: 'history' })
    const dates = Array.from(new Set(MOCK_APPTS.map((r) => r.date))).sort().reverse()
    const types = Array.from(new Set(MOCK_APPTS.map((r) => r.type)))
    this.setData({ dateOptions: ['全部时间'].concat(dates), typeOptions: ['全部类型'].concat(types) })
    this.applyFilter()
  },
  switchTab(e: any) {
    this.setData({ tab: e.currentTarget.dataset.tab as string })
  },
  switchCat(e: any) {
    const key = e.currentTarget.dataset.key as string
    const cat = MOCK_ITEMS.find((c) => c.key === key)
    this.setData({ activeCat: key, currentRows: (cat && cat.rows) || [] })
  },
  toggleDropdown(e: any) {
    const key = e.currentTarget.dataset.key as string
    this.setData({ [`${key}Open`]: !(this.data as any)[`${key}Open`] } as any)
  },
  pickFilter(e: any) {
    const { key, val } = e.currentTarget.dataset
    this.setData({ [key as string]: val, [`${key}Open`]: false } as any, () => this.applyFilter())
  },
  applyFilter() {
    const { dateFilter, typeFilter } = this.data
    const filtered = MOCK_APPTS.filter((r) =>
      (dateFilter === '全部时间' || r.date === dateFilter) &&
      (typeFilter === '全部类型' || r.type === typeFilter))
      .map((r) => ({ ...r, offset: 0 }))
    this.setData({ apptFiltered: filtered, apptEmpty: filtered.length === 0 })
  },
  onBookItem(e: any) {
    const { name, sub } = e.currentTarget.dataset
    wx.navigateTo({ url: `/pages/appointment-detail/appointment-detail?name=${encodeURIComponent(name)}&sub=${encodeURIComponent(sub)}` })
  },
  onApptTap(e: any) {
    // 点击记录本身：进入详情（原型 data-nav → 13 详情）
    const { name } = e.currentTarget.dataset
    const sub = this.data.appts.find((r) => r.id === e.currentTarget.dataset.id)
    wx.navigateTo({ url: `/pages/appointment-detail/appointment-detail?name=${encodeURIComponent(name)}&sub=${encodeURIComponent(sub ? sub.sub : '')}` })
  },
  onVerify(e: any) {
    const { id, status } = e.currentTarget.dataset
    if (status === '已核销') return
    wx.navigateTo({ url: `/pages/qr-verify/qr-verify?id=${id}` })
  },
  // 右滑露出"取消"按钮
  onTouchStart(e: any) {
    this.setData({ touchStartX: e.touches[0].clientX })
  },
  onTouchEnd(e: any) {
    const id = e.currentTarget.dataset.id as number
    const dx = this.data.touchStartX - e.changedTouches[0].clientX
    const offset = dx > 40 ? -150 : 0
    const apptFiltered = this.data.apptFiltered.map((r) => ({ ...r, offset: r.id === id ? offset : 0 }))
    this.setData({ apptFiltered })
  },
  onCancelTap(e: any) {
    const id = e.currentTarget.dataset.id as number
    this.setData({ cancelModal: true, cancelTargetId: id })
  },
  onCancelNo() {
    this.setData({ cancelModal: false, cancelTargetId: 0 })
    this.applyFilter()
  },
  onCancelYes() {
    const id = this.data.cancelTargetId
    this.setData({ cancelModal: false, cancelTargetId: 0 })
    // TODO: 联调后端接口 utils/api.ts cancelAppointment(id)（删除该条预约记录）
    wx.showToast({ title: '已取消预约', icon: 'none' })
    this.applyFilter()
  },
})
