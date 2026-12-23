// 原型图：08 量表填写页面（患者端，示例：GAD-7）
// 行为依据：功能文档 08（保存=未完成/提交=已完成；有题未选则提示"未完成"；提交时计算总分；保存/提交→09）
// 题型：单选（下拉）/多选（多选项）/数值（数字输入）/文本（多行输入）/矩阵（行×列网格，逐格下拉）
import { getScaleDetail, getSubmissionDetail, saveSubmission, submitSubmission } from '../../utils/api'

interface Opt { id: number; text: string; score: number }
interface GridRow { id: number; text: string; cells: GridCell[] }
interface GridCell { colId: number; colText: string; key: string; val: number | null; valText: string }
interface Question {
  id: number
  no: string
  text: string
  type: string
  required: boolean
  options: Opt[]
  // 单选/多选：已选项ID；数值/文本：输入内容
  answer: number[]
  answerText: string
  sel: Record<number, boolean> // 多选选中态（WXML 不支持 indexOf，预计算）
  open: boolean
  // 矩阵
  grid: GridRow[]
  openCell: string // 展开选项面板的格子 key `row_col`
  openCellTitle: string // 展开格子标题（行文字｜列文字）
  openCellVal: number | null // 展开格子当前值
}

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
          this.loadScale(detail.lines)
        })
        .catch(() => {})
      return
    }
    this.loadScale()
  },
  /** 拉取量表题目与选项；lines 为草稿回填的答案行（label=题目/行（列）文字，value=所选文字） */
  loadScale(lines?: { label: string; value: string }[]) {
    getScaleDetail(this.data.scaleId)
      .then((detail) => {
        const questions: Question[] = detail.questions.map((q) => {
          const grid: GridRow[] = (q.rows || []).map((row) => ({
            id: row.id,
            text: row.text,
            cells: (q.cols || []).map((col) => ({ colId: col.id, colText: col.text, key: `${row.id}_${col.id}`, val: null, valText: '' })),
          }))
          const question: Question = {
            id: q.id,
            no: q.no || '',
            text: q.text,
            type: q.type,
            required: q.required,
            options: q.options,
            answer: [],
            answerText: '',
            sel: {},
            open: false,
            grid,
            openCell: '',
            openCellTitle: '',
            openCellVal: null,
          }
          // 草稿回填
          if (lines) {
            if (q.type === '矩阵') {
              const cols = q.cols || []
              const rowByText: Record<string, GridRow> = {}
              grid.forEach((g) => { rowByText[g.text] = g })
              lines.forEach((line) => {
                const idx = line.label.lastIndexOf('（')
                if (idx < 0) return
                const rowText = line.label.slice(0, idx)
                const colText = line.label.slice(idx + 1).replace(/）$/, '')
                const row = rowByText[rowText]
                if (!row) return
                const cell = row.cells.find((c) => {
                  if (c.val != null) return false
                  const col = cols.find((x) => x.id === c.colId)
                  return col ? col.text === colText : false
                })
                const opt = q.options.find((o) => o.text === line.value)
                if (cell && opt) {
                  cell.val = opt.id
                  cell.valText = opt.text
                }
              })
            } else {
              const label = (q.no ? q.no + '. ' : '') + q.text
              const line = lines.find((l) => l.label === label)
              if (line) {
                if (q.type === '单选') {
                  const opt = q.options.find((o) => o.text === line.value)
                  if (opt) {
                    question.answer = [opt.id]
                    question.answerText = opt.text
                  }
                } else if (q.type === '多选') {
                  line.value.split('、').forEach((v) => {
                    const opt = q.options.find((o) => o.text === v)
                    if (opt) {
                      question.answer.push(opt.id)
                      question.sel[opt.id] = true
                    }
                  })
                } else {
                  question.answerText = line.value
                }
              }
            }
          }
          return question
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
      return { ...q, answer: [Number(val)], answerText: selected ? selected.text : '', open: false }
    })
    this.setData({ questions })
  },
  toggleMulti(e: any) {
    const { id, val } = e.currentTarget.dataset
    const questions = this.data.questions.map((q) => {
      if (q.id !== id) return q
      const optId = Number(val)
      const answer = q.answer.includes(optId) ? q.answer.filter((x) => x !== optId) : q.answer.concat(optId)
      const sel = { ...q.sel, [optId]: !q.sel[optId] }
      return { ...q, answer, sel }
    })
    this.setData({ questions })
  },
  onInputText(e: any) {
    const id = e.currentTarget.dataset.id as number
    const questions = this.data.questions.map((q) => (q.id === id ? { ...q, answerText: e.detail.value } : q))
    this.setData({ questions })
  },
  /** 矩阵：点某格，在矩阵下方展开选项面板 */
  toggleCell(e: any) {
    const { id, key, title } = e.currentTarget.dataset
    const questions = this.data.questions.map((q) => {
      if (q.id !== id) return q
      if (q.openCell === key) {
        return { ...q, openCell: '', openCellTitle: '', openCellVal: null }
      }
      let current: number | null = null
      q.grid.forEach((row) => {
        row.cells.forEach((c) => {
          if (c.key === key) current = c.val
        })
      })
      return { ...q, openCell: key, openCellTitle: title || '', openCellVal: current }
    })
    this.setData({ questions })
  },
  /** 矩阵：为展开的格子选择选项 */
  pickOpenCell(e: any) {
    const { id, val } = e.currentTarget.dataset
    const questions = this.data.questions.map((q) => {
      if (q.id !== id || !q.openCell) return q
      const grid = q.grid.map((g) => ({
        ...g,
        cells: g.cells.map((c) => {
          if (c.key !== q.openCell) return c
          const opt = q.options.find((o) => o.id === Number(val))
          return { ...c, val: Number(val), valText: opt ? opt.text : '' }
        }),
      }))
      return { ...q, grid, openCell: '', openCellTitle: '', openCellVal: null }
    })
    this.setData({ questions })
  },
  checkIncomplete(): boolean {
    return this.data.questions.some((q) => {
      if (!q.required) return false
      if (q.type === '矩阵') {
        return q.grid.some((row) => row.cells.some((c) => c.val == null))
      }
      if (q.type === '单选' || q.type === '多选') return q.answer.length === 0
      return !q.answerText || q.answerText.trim() === ''
    })
  },
  buildAnswers() {
    const answers: { questionId: number; rowId?: number; colId?: number; optionIds: number[]; textValue: string | null }[] = []
    this.data.questions.forEach((q) => {
      if (q.type === '矩阵') {
        q.grid.forEach((row) => {
          row.cells.forEach((cell) => {
            if (cell.val != null) {
              answers.push({ questionId: q.id, rowId: row.id, colId: cell.colId, optionIds: [cell.val], textValue: null })
            }
          })
        })
        return
      }
      if (q.type === '单选' || q.type === '多选') {
        if (q.answer.length > 0) {
          answers.push({ questionId: q.id, optionIds: q.answer, textValue: null })
        }
        return
      }
      if (q.answerText && q.answerText.trim() !== '') {
        answers.push({ questionId: q.id, optionIds: [], textValue: q.answerText })
      }
    })
    return answers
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
