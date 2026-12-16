// 原型图：05 历史记录页面（患者端）
// 行为依据：功能文档 05（筛选时间/类型；异常记录红色提示；点击记录→06 详情）
import { DiaryRecordRow, getDiaryRecords } from '../../utils/api'

interface ViewRow {
  id: number
  date: string // 筛选键 YYYY-MM-DD
  type: 'urine' | 'stool'
  title: string
  sub: string
  tag: string
  abnormal: boolean
}

/** 组装行文案（与原型展示一致） */
function toViewRow(r: DiaryRecordRow): ViewRow {
  const md = r.time.slice(5, 10) // MM-DD
  const hm = r.time.slice(11, 16) // HH:mm
  if (r.type === 'stool') {
    return {
      id: r.recordId,
      date: r.time.slice(0, 10),
      type: 'stool',
      title: `${md} ${hm} 排便 ${r.stoolType || '—'}`,
      sub: `大便类型：${r.stoolType || '—'} | 速度：${r.speed || '—'}`,
      tag: '排便',
      abnormal: !!r.abnormal,
    }
  }
  return {
    id: r.recordId,
    date: r.time.slice(0, 10),
    type: 'urine',
    title: `${md} ${hm} 排尿 ${r.urine ?? 0}ml`,
    sub: `进水量 ${r.water ?? 0}ml | 导尿量 ${r.catheter ?? 0}ml`,
    tag: '排尿',
    abnormal: !!r.abnormal,
  }
}

Page({
  data: {
    dateFilter: '全部时间',
    dateFilterOpen: false,
    dateOptions: ['全部时间'] as string[],
    typeFilter: '全部类型',
    typeFilterOpen: false,
    typeOptions: ['全部类型', '排尿', '排便'],
    rows: [] as ViewRow[],
    filtered: [] as ViewRow[],
    empty: false,
    loading: true,
  },
  onLoad() {
    this.fetch()
  },
  onShow() {
    // 从详情页返回（删除记录后）刷新
    if (!this.data.loading) this.fetch()
  },
  fetch() {
    this.setData({ loading: true })
    // 类型筛选传给后端（排尿→urine、排便→stool），时间筛选本地完成
    const typeParam = this.data.typeFilter === '排尿' ? 'urine' : (this.data.typeFilter === '排便' ? 'stool' : undefined)
    getDiaryRecords({ type: typeParam })
      .then((records) => {
        const rows = records.map(toViewRow)
        const dates: string[] = []
        rows.forEach((r) => { if (dates.indexOf(r.date) < 0) dates.push(r.date) })
        this.setData({
          rows,
          dateOptions: ['全部时间'].concat(dates.sort().reverse()),
          loading: false,
        }, () => this.applyFilter())
      })
      .catch(() => {
        this.setData({ loading: false })
      })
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
    this.setData({ [key as string]: val, [`${key}Open`]: false } as any, () => {
      if (key === 'typeFilter') {
        this.fetch()
      } else {
        this.applyFilter()
      }
    })
  },
  applyFilter() {
    const { dateFilter, rows } = this.data
    const filtered = rows.filter((r) => dateFilter === '全部时间' || r.date === dateFilter)
    this.setData({ filtered, empty: filtered.length === 0 })
  },
  onRowTap(e: any) {
    const { id, type } = e.currentTarget.dataset
    wx.navigateTo({ url: `/pages/history-detail/history-detail?id=${id}&type=${type}` })
  },
  onBack() {
    wx.redirectTo({ url: '/pages/home/home' })
  },
})
