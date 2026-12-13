// 原型图：20 草稿箱（患者端）
// 行为依据：功能文档 20（展示"未完成"状态的量表；继续填写→08 并回填；返回→16 个人中心）
interface DraftRow { id: number; title: string; sub: string; scale: string }

// TODO: 替换为接口数据 utils/api.ts getMySubmissions（status=未完成）
const MOCK_DRAFTS: DraftRow[] = [
  { id: 1, title: '2026-10-05 9个条目的患者健康问卷', sub: 'PHQ-9 · 已完成 4/9', scale: '9个条目的患者健康问卷PHQ-9' },
  { id: 2, title: '2026-10-04 广泛性焦虑障碍量表', sub: 'GAD-7 · 已完成 2/7', scale: '广泛性焦虑障碍量表GAD7' },
  { id: 3, title: '2026-10-03 FSFI 女性性功能指数', sub: 'FSFI · 已完成 5/19', scale: 'FSFI 女性性功能指数' },
  { id: 4, title: '2026-10-01 SAS、SDS焦虑抑郁自评量表', sub: 'SAS、SDS · 已完成 11/40', scale: 'SAS、SDS焦虑抑郁自评量表' },
  { id: 5, title: '2026-09-30 Wexner 便秘评分', sub: 'Wexner便秘 · 已完成 3/8', scale: 'Wexner 便秘评分' },
]

Page({
  data: {
    drafts: MOCK_DRAFTS,
  },
  onContinue(e: any) {
    const scale = e.currentTarget.dataset.scale as string
    // TODO: 进入 08 时从数据库读取该草稿填写记录并自动补充（功能文档 20）
    wx.navigateTo({ url: `/pages/assessment-fill/assessment-fill?scale=${encodeURIComponent(scale)}&draft=1` })
  },
  onBack() {
    wx.navigateBack()
  },
})
