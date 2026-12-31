// 原型图：12 预约页面（患者端）
// 行为依据：功能文档 12（预约项目/我的预约两个面板；预约→13；核销→14；筛选；右滑取消预约）
import { cancelAppointment, getAppointmentItems, getMyAppointments, MyAppointmentRow, PatientItemGroup } from '../../utils/api'

interface ItemRow { id: number; name: string; s: string }
interface ApptRow { id: number; itemId: number; itemName: string; date: string; type: string; title: string; sub: string; status: string; offset: number }

Page({
  data: {
    tab: 'new', // new=预约项目 history=我的预约
    activeCat: '',
    cats: [] as { key: string; name: string; rows: ItemRow[] }[],
    currentRows: [] as ItemRow[],
    // 我的预约：筛选
    dateFilter: '全部时间',
    dateFilterOpen: false,
    dateOptions: ['全部时间'] as string[],
    typeFilter: '全部类型',
    typeFilterOpen: false,
    typeOptions: ['全部类型'] as string[],
    appts: [] as ApptRow[],
    apptFiltered: [] as ApptRow[],
    apptEmpty: false,
    // 右滑取消
    touchStartX: 0,
    // 取消确认弹窗
    cancelModal: false,
    cancelTargetId: 0,
    loading: true,
  },
  onLoad(query: Record<string, string | undefined>) {
    if (query.tab === 'mine') this.setData({ tab: 'history' })
    this.fetchItems()
    this.fetchAppointments()
  },
  onShow() {
    // 从 13 预约成功返回（tab=mine）时刷新
    if (this.data.tab === 'history' && !this.data.loading) this.fetchAppointments()
  },
  fetchItems() {
    getAppointmentItems()
      .then((groups: PatientItemGroup[]) => {
        const cats = groups.map((g) => ({
          key: String(g.categoryId ?? 'other'),
          name: g.name,
          rows: g.rows.map((r) => ({
            id: r.id,
            name: r.name,
            s: `${r.durationMinutes}分钟 | 预约过 ${r.bookedCount} 次`,
          })),
        }))
        this.setData({
          cats,
          activeCat: cats.length ? cats[0].key : '',
          currentRows: cats.length ? cats[0].rows : [],
          loading: false,
        })
      })
      .catch(() => {
        this.setData({ loading: false })
      })
  },
  fetchAppointments() {
    getMyAppointments({})
      .then((rows: MyAppointmentRow[]) => {
        const appts: ApptRow[] = rows.map((r) => ({
          id: r.id,
          itemId: r.itemId,
          itemName: r.itemName,
          date: r.date,
          type: r.type,
          title: `${r.date} ${r.slotTime} ${r.itemName}`,
          sub: `${r.type} | ${r.area}`,
          status: r.status,
          offset: 0,
        }))
        const dates = Array.from(new Set(appts.map((r) => r.date))).sort().reverse()
        const types = Array.from(new Set(appts.map((r) => r.type)))
        this.setData({
          appts,
          dateOptions: ['全部时间'].concat(dates),
          typeOptions: ['全部类型'].concat(types),
        }, () => this.applyFilter())
      })
      .catch(() => {})
  },
  switchTab(e: any) {
    this.setData({ tab: e.currentTarget.dataset.tab as string })
  },
  switchCat(e: any) {
    const key = e.currentTarget.dataset.key as string
    const cat = this.data.cats.find((c) => c.key === key)
    this.setData({ activeCat: key, currentRows: (cat && cat.rows) || [] })
  },
  toggleDropdown(e: any) {
    const key = e.currentTarget.dataset.key as string
    // 互斥下拉：翻转目标下拉，同时关闭其他已打开的下拉
    const dd = this.data as any
    const patch: any = { [key as string]: !dd[key] }
    Object.keys(dd).forEach((k) => { if (k.endsWith('Open') && k !== key) patch[k] = false })
    this.setData(patch)
  },
  pickFilter(e: any) {
    const { key, val } = e.currentTarget.dataset
    this.setData({ [key as string]: val, [`${key}Open`]: false } as any, () => this.applyFilter())
  },
  applyFilter() {
    const { dateFilter, typeFilter, appts } = this.data
    const filtered = appts
      .filter((r) =>
        (dateFilter === '全部时间' || r.date === dateFilter) &&
        (typeFilter === '全部类型' || r.type === typeFilter))
      .map((r) => ({ ...r, offset: 0 }))
    this.setData({ apptFiltered: filtered, apptEmpty: filtered.length === 0 })
  },
  onBookItem(e: any) {
    const { id, name, sub } = e.currentTarget.dataset
    wx.navigateTo({ url: `/pages/appointment-detail/appointment-detail?itemId=${id}&name=${encodeURIComponent(name)}&sub=${encodeURIComponent(sub || '')}` })
  },
  onApptTap(e: any) {
    // 点击记录本身：进入 13 详情页（带 itemId 才能拉项目分类/说明与时段）
    const { itemid, itemname, sub } = e.currentTarget.dataset
    wx.navigateTo({ url: `/pages/appointment-detail/appointment-detail?itemId=${itemid || ''}&name=${encodeURIComponent(itemname || '')}&sub=${encodeURIComponent(sub || '')}` })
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
    cancelAppointment(id)
      .then(() => {
        wx.showToast({ title: '已取消预约', icon: 'none' })
        this.fetchAppointments()
      })
      .catch(() => {
        // 错误已由 request 层统一提示
      })
  },
})
