// 原型图：26-1 量表编辑页面（医生端-编辑）/ 26-2 量表编辑页面（医生端-新建）
// mode=edit 回显数据（api.getScaleManageDetail）；mode=new 为空量表
// 决策："预设"按钮暂不实现（功能文档 26 待修改项）
import { deleteScale, getScaleManageDetail, saveScale, ScaleQuestion, updateScale } from '../../utils/api'

interface Opt {
  text: string
  score: string
}
interface Question {
  title: string
  options: Opt[]
}

const EMPTY_QUESTION: Question = { title: '', options: [{ text: '', score: '0' }, { text: '', score: '0' }] }

Page({
  data: {
    mode: 'edit' as string,
    scaleId: 0,
    editable: true,
    scaleName: '',
    questions: [] as Question[],
    letters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
    delScaleModalVisible: false,
    optModalVisible: false,
    optTargetQIndex: -1,
    newOptText: '',
    newOptScore: '0',
    saving: false,
  },
  onLoad(query: Record<string, string>) {
    if (query.mode === 'new') {
      this.setData({ mode: 'new', scaleId: 0, scaleName: '', questions: [JSON.parse(JSON.stringify(EMPTY_QUESTION))] })
      return
    }
    this.setData({ mode: 'edit', scaleId: Number(query.scaleId) || 0 })
    if (this.data.scaleId) {
      getScaleManageDetail(this.data.scaleId)
        .then((detail) => {
          const questions = (detail.questions || []).map((q) => ({
            title: q.title,
            options: (q.options || []).map((o) => ({ text: o.text, score: String(o.score ?? 0) })),
          }))
          this.setData({ scaleName: detail.name, questions })
        })
        .catch(() => {})
    }
  },
  onBack() {
    wx.navigateBack()
  },
  toggleEditable() {
    this.setData({ editable: !this.data.editable, optModalVisible: false, delScaleModalVisible: false })
  },
  onNameInput(e: any) {
    this.setData({ scaleName: e.detail.value })
  },
  onQTitleInput(e: any) {
    const i = e.currentTarget.dataset.qindex
    this.setData({ [`questions[${i}].title`]: e.detail.value })
  },
  onOptTextInput(e: any) {
    const { qindex, optindex } = e.currentTarget.dataset
    this.setData({ [`questions[${qindex}].options[${optindex}].text`]: e.detail.value })
  },
  onOptScoreInput(e: any) {
    const { qindex, optindex } = e.currentTarget.dataset
    this.setData({ [`questions[${qindex}].options[${optindex}].score`]: e.detail.value })
  },
  addQuestion() {
    this.setData({ questions: this.data.questions.concat([JSON.parse(JSON.stringify(EMPTY_QUESTION))]) })
  },
  delQuestion(e: any) {
    const i = e.currentTarget.dataset.qindex
    wx.showModal({
      title: '提示',
      content: '确认删除这道题目？',
      success: (res) => {
        if (res.confirm) {
          this.setData({ questions: this.data.questions.filter((_: Question, idx: number) => idx !== i) })
        }
      },
    })
  },
  openOptModal(e: any) {
    this.setData({ optModalVisible: true, optTargetQIndex: e.currentTarget.dataset.qindex, newOptText: '', newOptScore: '0' })
  },
  closeOptModal() {
    this.setData({ optModalVisible: false, optTargetQIndex: -1 })
  },
  onNewOptTextInput(e: any) {
    this.setData({ newOptText: e.detail.value })
  },
  onNewOptScoreInput(e: any) {
    this.setData({ newOptScore: e.detail.value })
  },
  confirmOptModal() {
    const text = this.data.newOptText.trim()
    if (!text) {
      wx.showToast({ title: '请输入选项', icon: 'none' })
      return
    }
    const i = this.data.optTargetQIndex
    const opt: Opt = { text, score: (this.data.newOptScore && this.data.newOptScore.trim()) || '0' }
    this.setData({
      [`questions[${i}].options`]: this.data.questions[i].options.concat([opt]),
      optModalVisible: false,
      optTargetQIndex: -1,
    })
  },
  delOption(e: any) {
    const { qindex, optindex } = e.currentTarget.dataset
    this.setData({ [`questions[${qindex}].options`]: this.data.questions[qindex].options.filter((_: Opt, idx: number) => idx !== optindex) })
  },
  saveScale() {
    const { scaleName, questions, mode, scaleId, saving } = this.data
    if (saving) return
    if (!scaleName.trim()) {
      wx.showToast({ title: '请输入量表名称', icon: 'none' })
      return
    }
    // TODO: "预设"按钮（功能文档 26 待修改项）暂不实现
    const payload = {
      name: scaleName.trim(),
      description: '',
      questions: questions
        .filter((q) => q.title.trim())
        .map((q) => ({
          title: q.title.trim(),
          options: q.options
            .filter((o) => o.text.trim())
            .map((o) => ({ text: o.text.trim(), score: Number(o.score) || 0 })),
        })) as ScaleQuestion[],
    }
    this.setData({ saving: true })
    const action = mode === 'edit' && scaleId ? updateScale(scaleId, payload) : saveScale(payload).then(() => undefined)
    action
      .then(() => {
        // 功能文档 26：保存后同步新增或修改，页面变不可编辑态
        this.setData({ editable: false })
        wx.showToast({ title: '保存成功', icon: 'success' })
      })
      .catch(() => {})
      .finally(() => this.setData({ saving: false }))
  },
  openDelScaleModal() {
    this.setData({ delScaleModalVisible: true })
  },
  closeDelScaleModal() {
    this.setData({ delScaleModalVisible: false })
  },
  confirmDelScale() {
    if (!this.data.scaleId) return
    deleteScale(this.data.scaleId)
      .then(() => {
        this.setData({ delScaleModalVisible: false })
        wx.showToast({ title: '已删除量表', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 700)
      })
      .catch(() => this.setData({ delScaleModalVisible: false }))
  },
  noop() {},
})
