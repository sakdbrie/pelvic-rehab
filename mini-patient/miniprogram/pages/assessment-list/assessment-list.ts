// 原型图：07 自评表页面（患者端）
// 行为依据：功能文档 07（新建记录展示全部量表；历史记录展示填写历史并可筛选；开始评估→08；点击记录→09）
import { getMySubmissions, getScaleList } from '../../utils/api'

interface ScaleItem { id: number; name: string; last: string }
interface SubRow { id: number; date: string; scaleName: string; title: string; sub: string; score: string }

Page({
  data: {
    tab: 'new', // new=新建记录 history=历史记录
    scales: [] as ScaleItem[],
    subRows: [] as SubRow[],
    subFiltered: [] as SubRow[],
    subEmpty: false,
    dateFilter: '全部时间',
    dateFilterOpen: false,
    dateOptions: ['全部时间'] as string[],
    typeFilter: '全部量表',
    typeFilterOpen: false,
    typeOptions: ['全部量表'] as string[],
    loading: true,
  },
  onLoad() {
    this.fetchAll()
  },
  onShow() {
    // 从 09 删除返回时刷新历史记录；从 08 返回时刷新量表列表（修复：首次进入不展示量表）
    if (this.data.loading) return // onLoad 已拉取，避免重复
    if (this.data.tab === 'history') {
      this.fetchSubmissions()
    } else {
      getScaleList().then((scales) => this.setData({ scales })).catch(() => {})
    }
  },
  fetchAll() {
    this.setData({ loading: true })
    // 修复：原写法 Promise.all([getScaleList(), ...]) 丢弃了量表列表结果，导致首次进入"新建记录"面板不展示量表
    Promise.all([
      getScaleList().then((scales) => this.setData({ scales })),
      this.fetchSubmissions(),
    ])
      .catch(() => {})
      .finally(() => this.setData({ loading: false }))
  },
  fetchSubmissions(): Promise<void> {
    return getMySubmissions({})
      .then((rows) => {
        const subRows: SubRow[] = rows.map((r) => ({
          id: r.id,
          date: (r.time || '').slice(0, 10),
          scaleName: r.scaleName,
          title: `${(r.time || '').slice(0, 10)} ${r.scaleName}`,
          sub: r.scaleName,
          score: r.totalScore != null ? `${r.totalScore}分` : '—',
        }))
        const dates = Array.from(new Set(subRows.map((r) => r.date))).sort().reverse()
        const types = Array.from(new Set(subRows.map((r) => r.scaleName)))
        this.setData({
          subRows,
          dateOptions: ['全部时间'].concat(dates),
          typeOptions: ['全部量表'].concat(types),
        }, () => this.applyFilter())
      })
      .then(() => {})
  },
  switchTab(e: any) {
    const tab = e.currentTarget.dataset.tab as string
    this.setData({ tab })
    if (tab === 'new') {
      getScaleList().then((scales) => this.setData({ scales })).catch(() => {})
    } else {
      this.fetchSubmissions()
    }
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
    const { dateFilter, typeFilter, subRows } = this.data
    const filtered = subRows.filter((r) =>
      (dateFilter === '全部时间' || r.date === dateFilter) &&
      (typeFilter === '全部量表' || r.scaleName === typeFilter))
    this.setData({ subFiltered: filtered, subEmpty: filtered.length === 0 })
  },
  onStartScale(e: any) {
    const { id, name } = e.currentTarget.dataset
    wx.navigateTo({ url: `/pages/assessment-fill/assessment-fill?scaleId=${id}&scaleName=${encodeURIComponent(name)}&from=assessment-list` })
  },
  onSubTap(e: any) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/assessment-view/assessment-view?id=${id}` })
  },
})
