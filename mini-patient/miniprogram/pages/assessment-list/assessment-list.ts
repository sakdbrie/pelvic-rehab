// 原型图：07 自评表页面（患者端）
// 行为依据：功能文档 07（新建记录展示全部量表；历史记录展示填写历史并可筛选；开始评估→08；点击记录→09）
interface ScaleItem { id: number; name: string; last: string }
interface SubRow { id: number; date: string; scaleKey: string; title: string; sub: string; score: string }

// TODO: 替换为接口数据 utils/api.ts getScaleList / getMySubmissions
const MOCK_SCALES: ScaleItem[] = [
  { id: 1, name: '9个条目的患者健康问卷PHQ-9', last: '最近填写：2026-09-25' },
  { id: 2, name: 'FSFI 女性性功能指数', last: '最近填写：2026-09-20' },
  { id: 3, name: 'SAS、SDS焦虑抑郁自评量表', last: '最近填写：2026-09-18' },
  { id: 4, name: 'Wexner 便秘评分', last: '最近填写：2026-09-15' },
  { id: 5, name: 'Wexner大便失禁严重程度', last: '最近填写：2026-09-15' },
  { id: 6, name: '爱丁堡产后抑郁量表EPDS', last: '最近填写：2026-09-12' },
  { id: 7, name: '膀胱过度活动症评分 (OABSS) 问卷表', last: '最近填写：2026-09-10' },
  { id: 8, name: '广泛性焦虑障碍量表GAD7', last: '最近填写：2026-09-08' },
  { id: 9, name: '国际勃起功能指数（IIEF-5）调查问卷', last: '最近填写：—' },
  { id: 10, name: '国际尿失禁咨询委员会尿失禁问卷表简表ICIQ-SF', last: '最近填写：—' },
  { id: 11, name: '国际前列腺症状评分表（IPSS）', last: '最近填写：—' },
  { id: 12, name: '尿失禁生活质量问卷IQOL', last: '最近填写：—' },
  { id: 13, name: '盆底功能障碍问卷简表PFDI-20', last: '最近填写：—' },
  { id: 14, name: '盆底障碍影响简易问卷（PFIQ-7）', last: '最近填写：—' },
  { id: 15, name: '盆腔脏器脱垂、尿失禁性功能问卷(PISQ-12)', last: '最近填写：—' },
  { id: 16, name: '匹兹堡睡眠质量指数PSQI', last: '最近填写：—' },
]

const MOCK_SUBS: SubRow[] = [
  { id: 1, date: '2026-09-20', scaleKey: 'PHQ-9', title: '2026-09-20 9个条目的患者健康问卷', sub: 'PHQ-9', score: '12分' },
  { id: 2, date: '2026-09-18', scaleKey: 'GAD-7', title: '2026-09-18 广泛性焦虑障碍量表', sub: 'GAD-7', score: '8分' },
  { id: 3, date: '2026-09-15', scaleKey: 'FSFI', title: '2026-09-15 FSFI 女性性功能指数', sub: 'FSFI', score: '18分' },
  { id: 4, date: '2026-09-12', scaleKey: 'SAS、SDS', title: '2026-09-12 SAS、SDS焦虑抑郁自评量表', sub: 'SAS、SDS', score: '47分' },
  { id: 5, date: '2026-09-10', scaleKey: 'Wexner便秘', title: '2026-09-10 Wexner 便秘评分', sub: 'Wexner便秘', score: '6分' },
]

Page({
  data: {
    tab: 'new', // new=新建记录 history=历史记录
    scales: MOCK_SCALES,
    subRows: MOCK_SUBS,
    subFiltered: MOCK_SUBS,
    subEmpty: false,
    dateFilter: '全部时间',
    dateFilterOpen: false,
    dateOptions: ['全部时间'] as string[],
    typeFilter: '全部量表',
    typeFilterOpen: false,
    typeOptions: ['全部量表'] as string[],
  },
  onLoad() {
    const dates = Array.from(new Set(MOCK_SUBS.map((r) => r.date))).sort().reverse()
    const types = Array.from(new Set(MOCK_SUBS.map((r) => r.scaleKey)))
    this.setData({ dateOptions: ['全部时间'].concat(dates), typeOptions: ['全部量表'].concat(types) })
  },
  switchTab(e: any) {
    this.setData({ tab: e.currentTarget.dataset.tab as string })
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
    const { dateFilter, typeFilter, subRows } = this.data
    const filtered = subRows.filter((r) =>
      (dateFilter === '全部时间' || r.date === dateFilter) &&
      (typeFilter === '全部量表' || r.scaleKey === typeFilter))
    this.setData({ subFiltered: filtered, subEmpty: filtered.length === 0 })
  },
  onStartScale(e: any) {
    const name = e.currentTarget.dataset.name as string
    wx.navigateTo({ url: `/pages/assessment-fill/assessment-fill?scale=${encodeURIComponent(name)}` })
  },
  onSubTap(e: any) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/assessment-view/assessment-view?id=${id}` })
  },
})
