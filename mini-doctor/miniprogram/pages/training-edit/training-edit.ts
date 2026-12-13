// 原型图：24 训练内容编辑（医生端）
// TODO: 联调后端接口 utils/api.ts getTrainingContent / saveTrainingContent / deleteTrainingContent
// 所属模块可选值（与 23 页分类对齐）；训练形式可选值：
const MODULE_OPTIONS = [
  '运动训练-产后便秘',
  '运动训练-腹直肌分离',
  '运动训练-压力性尿失禁',
  '运动训练-盆底肌高张/盆底疼痛',
  '运动训练-盆腔脏器脱垂',
  '盆底康复-盆底肌感知训练',
  '盆底康复-视频跟练',
]
const FORM_OPTIONS = ['动画视频', '语音视频', '语音引导', '互动视频', '图文讲解']

interface TrainContent {
  title: string
  module: string
  form: string
  duration: string
  desc: string
  points: string[]
}
// mock 数据（与原型脚本 TC24.data 一致）：
// TODO: 替换为接口数据
const MOCK_DATA: TrainContent = {
  title: '三维腹式呼吸训练',
  module: '盆底康复-视频跟练',
  form: '动画视频',
  duration: '02:30',
  desc: '跟随动画引导建立三维呼吸模式：吸气时腹部、侧腰、后腰同步扩张；呼气时缓慢内收并轻提盆底。',
  points: [
    '鼻吸气 4 秒，腹部自然隆起，肩膀放松不耸起',
    '嘴呼气 6 秒，缓慢收紧下腹，感受盆底向上轻提',
    '侧腰与后腰同步扩张，形成“三维”扩张感',
    '全程节奏平稳，不要憋气',
  ],
}

function pad2(n: number): string {
  return n < 10 ? '0' + n : '' + n
}
function fmt(sec: number): string {
  return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60)
}

Page({
  data: {
    data: MOCK_DATA as TrainContent,
    edit: false,
    playing: false,
    cur: 0,
    total: 150, // 秒（02:30）
    curTime: '00:00',
    totalTime: '02:30',
    progress: 0,
    original: null as TrainContent | null,
    moduleOptions: MODULE_OPTIONS,
    formOptions: FORM_OPTIONS,
    moduleDdOpen: false,
    formDdOpen: false,
    descInput: '',
    pointsInput: '',
    delModalVisible: false,
  },
  timer: null as number | null,
  onLoad() {
    this.paint()
  },
  onUnload() {
    this.pause()
  },
  onBack() {
    this.pause()
    // TODO: 编辑态返回先取消编辑（原型 tc24Back）；跳转【23 训练内容管理】
    wx.navigateBack()
  },
  paint() {
    const { cur, total } = this.data
    this.setData({ curTime: fmt(cur), totalTime: fmt(total), progress: total ? Math.round((cur / total) * 100) : 0 })
  },
  onTogglePlay() {
    this.data.playing ? this.pause() : this.play()
  },
  play() {
    if (this.data.playing) return
    this.setData({ playing: true })
    // TODO: 替换为真实视频组件 <video>（当前为模拟播放进度，原型即模拟）
    this.timer = setInterval(() => {
      let cur = this.data.cur + 1
      if (cur >= this.data.total) {
        cur = this.data.total
        this.setData({ cur })
        this.paint()
        this.pause()
        return
      }
      this.setData({ cur })
      this.paint()
    }, 1000) as unknown as number
  },
  pause() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
    this.setData({ playing: false })
  },
  onReupload() {
    // TODO: 真实场景触发选择本地视频/音频文件上传（wx.chooseMedia）
    wx.showToast({ title: '重新上传视频 / 音频', icon: 'none' })
  },
  enterEdit() {
    this.setData({ original: JSON.parse(JSON.stringify(this.data.data)), edit: true, descInput: this.data.data.desc, pointsInput: this.data.data.points.join('\n') })
    this.pause()
  },
  cancelEdit() {
    const original = this.data.original
    this.setData({ data: original || MOCK_DATA, original: null, edit: false })
    this.paint()
    wx.showToast({ title: '已取消编辑', icon: 'none' })
  },
  saveEdit() {
    // TODO: 联调 saveTrainingContent（功能文档 24：编辑保存同步数据库）
    const { data, descInput, pointsInput } = this.data
    const points = pointsInput.split('\n').map((s) => s.trim()).filter((s) => s)
    this.setData({ data: { ...data, desc: descInput.trim(), points }, edit: false, original: null })
    this.paint()
    wx.showToast({ title: '保存成功', icon: 'success' })
  },
  toggleModuleDd() {
    this.setData({ moduleDdOpen: !this.data.moduleDdOpen, formDdOpen: false })
  },
  toggleFormDd() {
    this.setData({ formDdOpen: !this.data.formDdOpen, moduleDdOpen: false })
  },
  pickModule(e: any) {
    this.setData({ 'data.module': e.currentTarget.dataset.val, moduleDdOpen: false })
  },
  pickForm(e: any) {
    this.setData({ 'data.form': e.currentTarget.dataset.val, formDdOpen: false })
  },
  onDescInput(e: any) {
    this.setData({ descInput: e.detail.value })
  },
  onPointsInput(e: any) {
    this.setData({ pointsInput: e.detail.value })
  },
  openDelModal() {
    this.setData({ delModalVisible: true })
  },
  closeDelModal() {
    this.setData({ delModalVisible: false })
  },
  confirmDel() {
    // TODO: 联调 deleteTrainingContent（功能文档 24：确认删除后从数据库删除）
    this.setData({ delModalVisible: false })
    wx.showToast({ title: '已删除：' + this.data.data.title, icon: 'none' })
    setTimeout(() => wx.navigateBack(), 700)
  },
  noop() {},
})
