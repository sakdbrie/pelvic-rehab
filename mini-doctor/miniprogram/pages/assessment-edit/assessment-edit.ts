// 原型图：26-1 量表编辑页面（医生端-编辑）/ 26-2 量表编辑页面（医生端-新建）
// mode=edit 回显数据（api.getScaleManageDetail）；mode=new 为空量表
// 决策："预设"按钮暂不实现（功能文档 26 待修改项）
import { deleteScale, getScaleManageDetail, resolveCreatedId, saveScale, ScaleQuestion, updateScale } from '../../utils/api'

interface Opt {
  text: string
  score: string
}
interface Question {
  title: string
  /** 题型/是否必答：编辑回显时保留后端原值，保存时原样带回（新题默认单选、必答） */
  type: string
  required: boolean
  options: Opt[]
}

const EMPTY_QUESTION: Question = {
  title: '',
  type: '单选',
  required: true,
  options: [{ text: '', score: '0' }, { text: '', score: '0' }],
}

Page({
  data: {
    mode: 'edit' as string,
    scaleId: 0,
    editable: true,
    scaleName: '',
    /** 量表说明：页面不展示但编辑保存时原样带回，避免保存后清空后端已有说明 */
    scaleDesc: '',
    questions: [] as Question[],
    letters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
    delScaleModalVisible: false,
    optModalVisible: false,
    optTargetQIndex: -1,
    newOptText: '',
    newOptScore: '0',
    saving: false,
    deleting: false,
  },
  onLoad(query: Record<string, string>) {
    if (query.mode === 'new') {
      this.setData({ mode: 'new', scaleId: 0, scaleName: '', scaleDesc: '', questions: [JSON.parse(JSON.stringify(EMPTY_QUESTION))] })
      return
    }
    this.setData({ mode: 'edit', scaleId: Number(query.scaleId) || 0 })
    if (this.data.scaleId) {
      getScaleManageDetail(this.data.scaleId)
        .then((detail) => {
          const questions: Question[] = (detail.questions || []).map((q) => ({
            title: q.title,
            type: q.type || '单选',
            required: q.required !== false,
            options: (q.options || []).map((o) => ({ text: o.text, score: String(o.score ?? 0) })),
          }))
          this.setData({ scaleName: detail.name, scaleDesc: detail.description || '', questions })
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
    const { scaleName, scaleDesc, questions, mode, scaleId, saving } = this.data
    if (saving) return
    if (!scaleName.trim()) {
      wx.showToast({ title: '请输入量表名称', icon: 'none' })
      return
    }
    // TODO: "预设"按钮（功能文档 26 待修改项）暂不实现
    const payload = {
      name: scaleName.trim(),
      description: scaleDesc,
      questions: questions
        .filter((q) => q.title.trim())
        .map((q) => ({
          title: q.title.trim(),
          type: q.type || '单选',
          required: q.required !== false,
          options: q.options
            .filter((o) => o.text.trim())
            .map((o) => ({ text: o.text.trim(), score: Number(o.score) || 0 })),
        })) as ScaleQuestion[],
    }
    const isCreate = !(mode === 'edit' && scaleId)
    this.setData({ saving: true })
    const action: Promise<{ scaleId?: number; id?: number } | void> = isCreate
      ? saveScale(payload)
      : updateScale(scaleId, payload)
    action
      .then((res) => {
        // 功能文档 26：保存后同步新增或修改，页面变不可编辑态
        const patch: any = { editable: false }
        // 新建成功后记下后端返回的量表ID并切到编辑模式，后续再保存走修改、删除可用，避免重复新建
        const newId = isCreate ? resolveCreatedId(res, 'scaleId') : 0
        if (newId) {
          patch.scaleId = newId
          patch.mode = 'edit'
        }
        this.setData(patch)
        wx.showToast({ title: '保存成功', icon: 'success' })
        // 新建但后端未返回量表ID：返回管理页刷新列表，避免停留在无ID状态再次保存造成重复新建
        if (isCreate && !newId) {
          setTimeout(() => wx.navigateBack(), 700)
        }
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
    if (this.data.deleting) return
    if (!this.data.scaleId) return
    this.setData({ deleting: true })
    deleteScale(this.data.scaleId)
      .then(() => {
        this.setData({ delScaleModalVisible: false })
        wx.showToast({ title: '已删除量表', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 700)
      })
      .catch(() => this.setData({ delScaleModalVisible: false }))
      .finally(() => this.setData({ deleting: false }))
  },
  noop() {},
})
