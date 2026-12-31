// 原型图：08 量表填写页面（患者端，示例：GAD-7）
// 行为依据：功能文档 08（保存=未完成/提交=已完成；有题未选则提示"未完成"；提交时计算总分；保存/提交→09）
// 题型：单选（下拉）/多选（多选项）/数值（数字输入）/文本（多行输入）/矩阵（行×列网格，逐格下拉）
import { getScaleDetail, getSubmissionDetail, saveSubmission, submitSubmission } from '../../utils/api'

interface Opt { id: number; text: string; score: number }
interface GridRow { id: number; text: string; cells: GridCell[] }
interface GridCell { colId: number; colText: string; key: string; val: number | null; valText: string; warn: boolean }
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
  cols: { id: number; text: string }[] // 矩阵题列（WXML 按 cols.length 区分单列/多列矩阵）
  grid: GridRow[]
  openCell: string // 展开选项面板的格子 key `row_col`
  openCellTitle: string // 展开格子标题（行文字｜列文字）
  openCellVal: number | null // 展开格子当前值
  warn: boolean // 提交校验未填时红色脉冲标记（单选/多选/数值/文本）
}

Page({
  data: {
    scaleId: 0,
    scaleName: '',
    description: '',
    questions: [] as Question[],
    submissionId: 0, // 保存草稿后返回
    fromPage: 'assessment-list', // 来源页：draft-box / assessment-list（返回图标按来源跳转）
    saving: false,
  },
  onLoad(query: Record<string, string | undefined>) {
    const scaleId = Number(query.scaleId)
    const fromPage = query.from === 'draft-box' ? 'draft-box' : 'assessment-list'
    this.setData({ scaleId, scaleName: query.scaleName ? decodeURIComponent(query.scaleName) : '', fromPage })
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
            cells: (q.cols || []).map((col) => ({ colId: col.id, colText: col.text, key: `${row.id}_${col.id}`, val: null, valText: '', warn: false })),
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
            cols: q.cols || [],
            grid,
            openCell: '',
            openCellTitle: '',
            openCellVal: null,
            warn: false,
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
  /** 校验全部题目是否已填（不区分是否必答）：标记未填项（红色脉冲），存在未填项返回 true */
  markIncomplete(): boolean {
    let hasMissing = false
    const questions = this.data.questions.map((q) => {
      if (q.type === '矩阵') {
        let questionMissing = false
        const grid = q.grid.map((g) => ({
          ...g,
          cells: g.cells.map((c) => {
            const missing = c.val == null
            if (missing) questionMissing = true
            return { ...c, warn: missing }
          }),
        }))
        if (questionMissing) hasMissing = true
        return { ...q, warn: false, grid }
      }
      const missing = q.type === '单选' || q.type === '多选'
        ? q.answer.length === 0
        : !q.answerText || q.answerText.trim() === ''
      if (missing) hasMissing = true
      return { ...q, warn: missing }
    })
    this.setData({ questions })
    return hasMissing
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
    if (this.data.saving) return
    // 保存草稿：不校验必填，未填项直接存草稿并跳转 09 查看页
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
    if (this.data.saving) return
    // 先清除上一次的脉冲标记，再重新标记未填必答项，保证连续点击时红色脉冲动画能重新播放
    const cleared = this.data.questions.map((q) => ({
      ...q,
      warn: false,
      grid: q.grid.map((g) => ({ ...g, cells: g.cells.map((c) => ({ ...c, warn: false })) })),
    }))
    this.setData({ questions: cleared }, () => {
      setTimeout(() => {
        if (this.markIncomplete()) {
          wx.showToast({ title: '请先完成填写', icon: 'none' })
          return
        }
        wx.showModal({
          title: '提示',
          content: '是否确认提交？',
          success: (res) => {
            if (res.confirm) this.doSubmit()
          },
        })
      }, 30)
    })
  },
  doSubmit() {
    if (this.data.saving) return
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
    if (this.data.fromPage === 'draft-box') {
      // 从草稿箱进入：返回草稿箱
      wx.navigateBack({ fail: () => wx.redirectTo({ url: '/pages/draft-box/draft-box' }) })
      return
    }
    // 从 07 自评表"新建记录"进入：返回自评表
    wx.navigateBack({ fail: () => wx.redirectTo({ url: '/pages/assessment-list/assessment-list' }) })
  },
})
