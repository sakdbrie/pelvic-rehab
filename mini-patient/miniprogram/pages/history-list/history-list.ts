// 原型图：05 历史记录页面（患者端）
// 行为依据：功能文档 05（筛选时间/类型；异常记录红色提示；点击记录→06 详情）
interface DiaryRow {
  id: number
  date: string   // 筛选键 YYYY-MM-DD
  type: 'urine' | 'stool'
  title: string
  sub: string
  tag: string
  abnormal?: boolean // 预警判断：超出预警指标范围红色提示
}

// TODO: 替换为接口数据 utils/api.ts getDiaryRecords（时间/类型筛选）
const MOCK_ROWS: DiaryRow[] = [
  { id: 1, date: '2026-10-01', type: 'urine', title: '10-01 08:30 排尿 300ml', sub: '进水量 250ml | 导尿量 150ml', tag: '排尿' },
  { id: 2, date: '2026-10-01', type: 'urine', title: '10-01 11:00 排尿 350ml', sub: '进水量 200ml | 导尿量 0ml', tag: '排尿' },
  { id: 3, date: '2026-09-30', type: 'stool', title: '09-30 16:40 排便 正常', sub: '大便类型：成型 | 速度：正常', tag: '排便' },
  { id: 4, date: '2026-09-28', type: 'urine', title: '09-28 09:15 排尿 120ml', sub: '进水量 150ml | 导尿量 0ml', tag: '排尿', abnormal: true },
]

Page({
  data: {
    dateFilter: '全部时间',
    dateFilterOpen: false,
    dateOptions: ['全部时间'] as string[],
    typeFilter: '全部类型',
    typeFilterOpen: false,
    typeOptions: ['全部类型', '排尿', '排便'],
    rows: MOCK_ROWS,
    filtered: MOCK_ROWS,
    empty: false,
  },
  onLoad() {
    // 根据记录自动生成"筛选时间"下拉项（去重倒序）
    const set: Record<string, boolean> = {}
    MOCK_ROWS.forEach((r) => { set[r.date] = true })
    const dates = Object.keys(set).sort().reverse()
    this.setData({ dateOptions: ['全部时间'].concat(dates) })
    this.applyFilter()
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
    const { dateFilter, typeFilter, rows } = this.data
    const dateKey = dateFilter === '全部时间' ? 'all' : dateFilter
    const typeMap: Record<string, string> = { 全部类型: 'all', 排尿: 'urine', 排便: 'stool' }
    const typeKey = typeMap[typeFilter] || 'all'
    const filtered = rows.filter((r) => (dateKey === 'all' || r.date === dateKey) && (typeKey === 'all' || r.type === typeKey))
    this.setData({ filtered, empty: filtered.length === 0 })
  },
  onRowTap(e: any) {
    const id = e.currentTarget.dataset.id
    const row = this.data.rows.find((r) => r.id === id)
    if (!row) return
    wx.navigateTo({ url: `/pages/history-detail/history-detail?id=${id}` })
  },
  onBack() {
    wx.redirectTo({ url: '/pages/home/home' })
  },
})
