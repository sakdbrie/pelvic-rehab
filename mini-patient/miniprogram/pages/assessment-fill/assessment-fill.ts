// 原型图：08 量表填写页面（患者端，示例：GAD-7）
// 行为依据：功能文档 08（保存=未完成/提交=已完成；有题未选则提示"未完成"；提交时计算总分；保存/提交→09）
import { getScaleDetail, getSubmissionDetail, saveSubmission, submitSubmission } from '../../utils/api'

interface Option { id: number; text: string; score: number }
interface Question { id: number; text: string; options: Option[]; answer: number | null; answerText: string; open: boolean }

Page({
  data: {
    scaleId: 0,
    scaleName: '',
    description: '',
    questions: [] as Question[],
    submissionId: 0, // 保存草稿后返回
    saving: false,
  },
  onLoad(query: Record<string, string | undefined>) {
    const scaleId = Number(query.scaleId)
    this.setData({ scaleId, scaleName: query.scaleName ? decodeURIComponent(query.scaleName) : '' })
    // 从草稿箱进入（draft=1）：回填上次填写内容
    const submissionId = Number(query.submissionId)
    if (query.draft === '1' && submissionId > 0) {
      this.setData({ submissionId })
      getSubmissionDetail(submissionId)
        .then((detail) => {
          this.loadScale((q) => {
            // 详情 lines：label=题目内容，value=所选选项文字 → 按文字匹配回填
            const line = detail.lines.find((l) => l.label === q.text)
            if (line) {
              const opt = q.options.find((o) => o.text === line.value)
              return opt ? opt.id : null
            }
            return null
          })
        })
        .catch(() => {})
      return
    }
    this.loadScale()
  },
  /** 拉取量表题目与选项；prefill 函数按题目返回已选选项ID（草稿回填用） */
  loadScale(prefill?: (q: Question) => number | null) {
    getScaleDetail(this.data.scaleId)
      .then((detail) => {
        const questions: Question[] = detail.questions.map((q) => {
          const answer = prefill ? prefill({ id: q.id, text: q.text, options: q.options, answer: null, answerText: '', open: false }) : null
          const selected = answer != null ? q.options.find((o) => o.id === answer) : null
          return {
            id: q.id,
            text: q.text,
            options: q.options,
            answer,
            answerText: selected ? selected.text : '',
            open: false,
          }
        })
        this.setData({ questions, description: detail.description || '', scaleName: this.data.scaleName || detail.name })
      })
      .catch(() => {
        // 错误已由 request 层统一提示
      })
  },
  toggleQuestion(e: any) {
    const id = e.currentTarget.dataset.id as number
    const questions = this.data.questions.map((q) => (q.id === id ? { ...q, open: !q.open } : q))
    this.setData({ questions })
  },
  pickAnswer(e: any) {
    const { id, val } = e.currentTarget.dataset
    const questions = this.data.questions.map((q) => {
      if (q.id !== id) return q
      const selected = q.options.find((o) => o.id === Number(val))
      return { ...q, answer: Number(val), answerText: selected ? selected.text : '', open: false }
    })
    this.setData({ questions })
  },
  checkIncomplete(): boolean {
    return this.data.questions.some((q) => q.answer == null)
  },
  buildAnswers() {
    return this.data.questions
      .filter((q) => q.answer != null)
      .map((q) => ({ questionId: q.id, optionIds: [q.answer as number], textValue: null }))
  },
  onSave() {
    if (this.checkIncomplete()) {
      wx.showToast({ title: '未完成', icon: 'none' })
      return
    }
    this.setData({ saving: true })
    saveSubmission({ scaleId: this.data.scaleId, answers: this.buildAnswers() })
      .then((resp) => {
        this.setData({ submissionId: resp.submissionId })
        wx.redirectTo({ url: `/pages/assessment-view/assessment-view?id=${resp.submissionId}&from=save` })
      })
      .catch(() => {})
      .finally(() => this.setData({ saving: false }))
  },
  onSubmit() {
    if (this.checkIncomplete()) {
      wx.showToast({ title: '未完成', icon: 'none' })
      return
    }
    const submissionId = this.data.submissionId
    if (!submissionId) {
      // 未保存过：先保存草稿再提交
      this.setData({ saving: true })
      saveSubmission({ scaleId: this.data.scaleId, answers: this.buildAnswers() })
        .then((resp) => {
          this.setData({ submissionId: resp.submissionId })
          return submitSubmission(resp.submissionId, { answers: this.buildAnswers() })
        })
        .then(() => {
          wx.redirectTo({ url: `/pages/assessment-view/assessment-view?id=${this.data.submissionId}&from=submit` })
        })
        .catch(() => {})
        .finally(() => this.setData({ saving: false }))
      return
    }
    this.setData({ saving: true })
    submitSubmission(submissionId, { answers: this.buildAnswers() })
      .then(() => {
        wx.redirectTo({ url: `/pages/assessment-view/assessment-view?id=${submissionId}&from=submit` })
      })
      .catch(() => {})
      .finally(() => this.setData({ saving: false }))
  },
  onBack() {
    // 返回 07 自评表"新建记录"
    wx.redirectTo({ url: '/pages/assessment-list/assessment-list' })
  },
})
