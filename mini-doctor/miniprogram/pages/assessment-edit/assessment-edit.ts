// 原型图：26-1 量表编辑页面（医生端-编辑）/ 26-2 量表编辑页面（医生端-新建）
// mode=edit 时回显数据（原型示例 GAD-7）；mode=new 时为空量表
// TODO: 联调后端接口 utils/api.ts getScaleManageDetail / saveScale / updateScale / deleteScale
// TODO: 功能文档 26【待修改】新增"预设"按钮：切换预设选项组，选中后按预设自动补充选项
interface Opt {
  text: string
  score: string
}
interface Question {
  title: string
  options: Opt[]
}
// mock 数据（GAD-7 示例，与原型 26-1 一致）：
// TODO: 替换为接口数据
const MOCK_GAD7: { name: string; questions: Question[] } = {
  name: '广泛性焦虑障碍量表GAD7',
  questions: [
    { title: '感到紧张、焦虑或不安', options: [
      { text: '完全没有', score: '0' }, { text: '有几天', score: '1' },
      { text: '超过一半的日子', score: '2' }, { text: '几乎每天', score: '3' },
    ]},
    { title: '难以停止或控制担忧', options: [
      { text: '完全没有', score: '0' }, { text: '有几天', score: '1' },
      { text: '超过一半的日子', score: '2' }, { text: '几乎每天', score: '3' },
    ]},
    { title: '对很多事情感到过度担忧', options: [
      { text: '完全没有', score: '0' }, { text: '有几天', score: '1' },
      { text: '超过一半的日子', score: '2' }, { text: '几乎每天', score: '3' },
    ]},
    { title: '难以放松', options: [
      { text: '完全没有', score: '0' }, { text: '有几天', score: '1' },
      { text: '超过一半的日子', score: '2' }, { text: '几乎每天', score: '3' },
    ]},
    { title: '因不安而无法静坐', options: [
      { text: '完全没有', score: '0' }, { text: '有几天', score: '1' },
      { text: '超过一半的日子', score: '2' }, { text: '几乎每天', score: '3' },
    ]},
    { title: '变得容易烦躁', options: [
      { text: '完全没有', score: '0' }, { text: '有几天', score: '1' },
      { text: '超过一半的日子', score: '2' }, { text: '几乎每天', score: '3' },
    ]},
    { title: '感到害怕，好像会发生可怕的事情', options: [
      { text: '完全没有', score: '0' }, { text: '有几天', score: '1' },
      { text: '超过一半的日子', score: '2' }, { text: '几乎每天', score: '3' },
    ]},
  ],
}

const EMPTY_QUESTION: Question = { title: '', options: [{ text: '', score: '0' }, { text: '', score: '0' }] }

Page({
  data: {
    mode: 'edit' as string,
    editable: true,
    scaleName: '',
    questions: [] as Question[],
    letters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
    delScaleModalVisible: false,
    optModalVisible: false,
    optTargetQIndex: -1,
    newOptText: '',
    newOptScore: '0',
  },
  onLoad(query: Record<string, string>) {
    // TODO: mode=edit 时联调 getScaleManageDetail 回显；当前用 GAD-7 mock
    if (query.mode === 'new') {
      this.setData({ mode: 'new', scaleName: '', questions: [JSON.parse(JSON.stringify(EMPTY_QUESTION))] })
    } else {
      this.setData({
        mode: 'edit',
        scaleName: query.name || MOCK_GAD7.name,
        questions: JSON.parse(JSON.stringify(MOCK_GAD7.questions)),
      })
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
    // TODO: 联调后端删除题目（updateScale）；原型为 confirm 确认删除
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
    // TODO: 联调 saveScale / updateScale（功能文档 26：保存后同步新增或修改，页面变不可编辑态）
    this.setData({ editable: false })
    wx.showToast({ title: '保存成功', icon: 'success' })
  },
  openDelScaleModal() {
    this.setData({ delScaleModalVisible: true })
  },
  closeDelScaleModal() {
    this.setData({ delScaleModalVisible: false })
  },
  confirmDelScale() {
    // TODO: 联调 deleteScale（功能文档 26：确认"是"→删除量表并跳转【25 量表管理页面】）
    this.setData({ delScaleModalVisible: false })
    wx.showToast({ title: '已删除量表', icon: 'none' })
    setTimeout(() => wx.navigateBack(), 700)
  },
  noop() {},
})
