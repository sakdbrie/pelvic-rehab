// 原型图：20 草稿箱（患者端）
// 行为依据：功能文档 20（展示"未完成"状态的量表；继续填写→08 并回填；返回→16 个人中心）
import { getMySubmissions } from '../../utils/api'

interface DraftRow { id: number; title: string; sub: string; scaleId: number }

Page({
  data: {
    drafts: [] as DraftRow[],
    loading: true,
  },
  onLoad() {
    this.fetch()
  },
  onShow() {
    // 从 08 返回（保存成新草稿）后刷新
    if (!this.data.loading) this.fetch()
  },
  fetch() {
    this.setData({ loading: true })
    getMySubmissions({ status: '未完成' })
      .then((rows) => {
        const drafts: DraftRow[] = rows.map((r) => ({
          id: r.id,
          title: `${(r.time || '').slice(0, 10)} ${r.scaleName}`,
          sub: `${r.scaleName} · 已完成 ${r.answeredCount}/${r.questionCount}`,
          scaleId: r.scaleId,
        }))
        this.setData({ drafts, loading: false })
      })
      .catch(() => {
        this.setData({ loading: false })
      })
  },
  onContinue(e: any) {
    const { scaleid, id } = e.currentTarget.dataset
    // 进入 08 并回填该草稿填写记录（功能文档 20）
    wx.navigateTo({ url: `/pages/assessment-fill/assessment-fill?scaleId=${scaleid}&submissionId=${id}&draft=1&from=draft-box` })
  },
  onBack() {
    wx.navigateBack()
  },
})
