// 原型图：08 量表填写页面（患者端，示例：GAD-7）
// 行为依据：功能文档 08（保存=未完成/提交=已完成；有题选"无"则提示"未完成"；提交时计算总分；保存/提交→09）
// TODO: 替换为接口数据 utils/api.ts getScaleDetail（按量表ID获取题目与选项）；从草稿箱进入时回填上次填写内容
interface Question { id: number; text: string; answer: string }

const SCORE_MAP: Record<string, number> = { 完全没有: 0, 有几天: 1, 超过一半的日子: 2, 几乎每天: 3 }

const OPTIONS = ['无', '完全没有', '有几天', '超过一半的日子', '几乎每天']

const MOCK_QUESTIONS: Question[] = [
  { id: 1, text: '1. 感到紧张、焦虑或不安', answer: '无' },
  { id: 2, text: '2. 难以停止或控制担忧', answer: '无' },
  { id: 3, text: '3. 对很多事情感到过度担忧', answer: '无' },
  { id: 4, text: '4. 难以放松', answer: '无' },
  { id: 5, text: '5. 因不安而无法静坐', answer: '无' },
  { id: 6, text: '6. 变得容易烦躁', answer: '无' },
  { id: 7, text: '7. 感到害怕，好像会发生可怕的事情', answer: '无' },
]

Page({
  data: {
    scaleName: '广泛性焦虑障碍量表GAD7',
    questions: MOCK_QUESTIONS as (Question & { open: boolean })[],
    options: OPTIONS,
  },
  onLoad(query: Record<string, string | undefined>) {
    if (query.scale) this.setData({ scaleName: decodeURIComponent(query.scale) })
    // 其他量表为 TODO：仅 GAD-7 有示例题目，其余量表按后端返回渲染
  },
  toggleQuestion(e: any) {
    const id = e.currentTarget.dataset.id as number
    const questions = this.data.questions.map((q) => (q.id === id ? { ...q, open: !q.open } : q))
    this.setData({ questions })
  },
  pickAnswer(e: any) {
    const { id, val } = e.currentTarget.dataset
    const questions = this.data.questions.map((q) => (q.id === id ? { ...q, answer: val, open: false } : q))
    this.setData({ questions })
  },
  calcScore(): number {
    return this.data.questions.reduce((sum, q) => sum + (SCORE_MAP[q.answer] || 0), 0)
  },
  checkIncomplete(): boolean {
    return this.data.questions.some((q) => q.answer === '无')
  },
  onSave() {
    if (this.checkIncomplete()) {
      wx.showToast({ title: '未完成', icon: 'none' })
      return
    }
    // TODO: 联调后端接口 utils/api.ts saveSubmission（状态"未完成"，进入草稿箱）
    console.log('save submission (未完成)', this.data.questions, 'score', this.calcScore())
    wx.redirectTo({ url: '/pages/assessment-view/assessment-view?from=save' })
  },
  onSubmit() {
    if (this.checkIncomplete()) {
      wx.showToast({ title: '未完成', icon: 'none' })
      return
    }
    // TODO: 联调后端接口 utils/api.ts submitSubmission（状态"已完成"，保存总分）
    const score = this.calcScore()
    console.log('submit submission (已完成)', this.data.questions, 'score', score)
    wx.redirectTo({ url: `/pages/assessment-view/assessment-view?from=submit&score=${score}` })
  },
  onBack() {
    // 返回 07 自评表"新建记录"
    wx.redirectTo({ url: '/pages/assessment-list/assessment-list' })
  },
})
