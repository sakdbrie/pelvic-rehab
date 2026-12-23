// 原型图：24 训练内容编辑（医生端）
// 行为依据：功能文档 24（编辑保存同步数据库；删除带确认；决策：动作要领与说明合并存入 description）
import { deleteTrainingContent, getTrainingCategories, getTrainingContent, saveTrainingContent, updateTrainingContent } from '../../utils/api'

/** 前端训练形式 ↔ 后端 内容形式(视频/音频/文本) 映射（原型 FORM_OPTIONS 细化，保存时归并） */
const FORM_TO_BACKEND: Record<string, string> = {
  动画视频: '视频', 语音视频: '视频', 互动视频: '视频', 语音引导: '音频', 图文讲解: '文本',
}
const BACKEND_TO_FORM: Record<string, string> = { 视频: '动画视频', 音频: '语音引导', 文本: '图文讲解' }
const FORM_OPTIONS = ['动画视频', '语音视频', '语音引导', '互动视频', '图文讲解']

function parseDuration(text: string): number {
  const parts = String(text || '0').split(':')
  const m = parseInt(parts[0], 10) || 0
  const s = parseInt(parts[1], 10) || 0
  return m * 60 + s
}
function fmtDuration(seconds?: number): string {
  const total = seconds || 0
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`
}

Page({
  data: {
    mode: 'edit' as string,
    contentId: 0,
    data: { title: '', moduleLabel: '', form: '', duration: '', desc: '' },
    edit: false,
    // 播放器 mock（决策：真实视频暂不实现）
    playing: false,
    cur: 0,
    total: 0,
    curTime: '00:00',
    totalTime: '00:00',
    progress: 0,
    original: null as any,
    moduleOptions: [] as { id: number; label: string }[],
    selectedCategoryId: 0,
    formOptions: FORM_OPTIONS,
    moduleDdOpen: false,
    formDdOpen: false,
    descInput: '',
    pointsInput: '',
    delModalVisible: false,
    saving: false,
  },
  timer: null as number | null,
  onLoad(query: Record<string, string | undefined>) {
    this.setData({ mode: query.mode === 'new' ? 'new' : 'edit', contentId: Number(query.contentId) || 0 })
    this.loadCategoryOptions()
    if (this.data.mode === 'edit' && this.data.contentId) {
      this.loadDetail()
    } else {
      // 新建：默认选中带入的分类（若有）
      this.setData({ selectedCategoryId: Number(query.categoryId) || 0, edit: true })
    }
  },
  onUnload() {
    this.pause()
  },
  onBack() {
    this.pause()
    wx.navigateBack()
  },
  loadCategoryOptions() {
    getTrainingCategories()
      .then((resp) => {
        const options: { id: number; label: string }[] = []
        ;(resp.modules || []).forEach((m) => {
          ;(m.categories || []).forEach((c) => options.push({ id: c.id, label: `${m.module}-${c.name}` }))
        })
        this.setData({ moduleOptions: options })
        if (!this.data.selectedCategoryId && options.length) {
          this.setData({ selectedCategoryId: options[0].id })
        }
      })
      .catch(() => {})
  },
  loadDetail() {
    getTrainingContent(this.data.contentId)
      .then((detail) => {
        const total = detail.durationSeconds || 0
        this.setData({
          data: {
            title: detail.name,
            moduleLabel: detail.categoryName,
            form: BACKEND_TO_FORM[detail.form] || detail.form,
            duration: fmtDuration(detail.durationSeconds),
            desc: detail.description || '',
          },
          selectedCategoryId: detail.categoryId,
          total,
          totalTime: fmtDuration(total),
          descInput: detail.description || '',
          pointsInput: '',
        })
        this.paint()
      })
      .catch(() => {})
  },
  paint() {
    const { cur, total } = this.data
    this.setData({ curTime: fmtDuration(cur), totalTime: fmtDuration(total), progress: total ? Math.round((cur / total) * 100) : 0 })
  },
  onTogglePlay() {
    this.data.playing ? this.pause() : this.play()
  },
  play() {
    if (this.data.playing) return
    this.setData({ playing: true })
    // TODO: 替换为真实视频组件 <video>（决策：真实视频暂不实现）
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
    // TODO: 真实场景触发选择本地视频/音频文件上传（wx.chooseMedia，决策：暂不实现）
    wx.showToast({ title: '重新上传视频 / 音频', icon: 'none' })
  },
  enterEdit() {
    this.setData({
      original: JSON.parse(JSON.stringify(this.data.data)),
      edit: true,
      descInput: this.data.data.desc,
      pointsInput: '',
    })
    this.pause()
  },
  cancelEdit() {
    const original = this.data.original
    this.setData({ data: original || this.data.data, original: null, edit: false })
    this.paint()
    wx.showToast({ title: '已取消编辑', icon: 'none' })
  },
  saveEdit() {
    const { data, descInput, pointsInput, selectedCategoryId, saving } = this.data
    if (saving) return
    if (!data.title.trim()) {
      wx.showToast({ title: '请输入训练名称', icon: 'none' })
      return
    }
    if (!selectedCategoryId) {
      wx.showToast({ title: '请选择所属模块', icon: 'none' })
      return
    }
    // 决策：动作要领与说明合并（后端仅存 description）
    const points = pointsInput.split('\n').map((s) => s.trim()).filter((s) => s)
    const description = [descInput.trim(), points.length ? '动作要领：' + points.join('；') : '']
      .filter((s) => s)
      .join('\n')
    const payload = {
      categoryId: selectedCategoryId,
      name: data.title.trim(),
      form: FORM_TO_BACKEND[data.form] || '视频',
      durationSeconds: parseDuration(data.duration),
      description,
    }
    this.setData({ saving: true })
    const action = this.data.mode === 'edit' && this.data.contentId
      ? updateTrainingContent(this.data.contentId, payload)
      : saveTrainingContent(payload)
    action
      .then(() => {
        this.setData({ data: { ...data, desc: description }, edit: false, original: null })
        this.paint()
        wx.showToast({ title: '保存成功', icon: 'success' })
      })
      .catch(() => {})
      .finally(() => this.setData({ saving: false }))
  },
  toggleModuleDd() {
    this.setData({ moduleDdOpen: !this.data.moduleDdOpen, formDdOpen: false })
  },
  toggleFormDd() {
    this.setData({ formDdOpen: !this.data.formDdOpen, moduleDdOpen: false })
  },
  pickModule(e: any) {
    const { id, label } = e.currentTarget.dataset
    this.setData({ selectedCategoryId: Number(id), 'data.moduleLabel': label, moduleDdOpen: false })
  },
  pickForm(e: any) {
    this.setData({ 'data.form': e.currentTarget.dataset.val, formDdOpen: false })
  },
  onTitleInput(e: any) {
    this.setData({ 'data.title': e.detail.value })
  },
  onDurationInput(e: any) {
    this.setData({ 'data.duration': e.detail.value })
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
    if (!this.data.contentId) return
    deleteTrainingContent(this.data.contentId)
      .then(() => {
        this.setData({ delModalVisible: false })
        wx.showToast({ title: '已删除：' + this.data.data.title, icon: 'none' })
        setTimeout(() => wx.navigateBack(), 700)
      })
      .catch(() => this.setData({ delModalVisible: false }))
  },
  noop() {},
})
