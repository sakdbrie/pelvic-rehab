// 原型图：24 训练内容编辑（医生端）
// 行为依据：功能文档 24（编辑保存同步数据库；删除带确认；决策：动作要领与说明合并存入 description）
// 上传训练内容（2026-12-26，暂定视频形式）：编辑态「上传/重新上传视频」→ wx.chooseMedia 选本地视频 → wx.uploadFile 上传到后端
// 本地存储（/training/upload/video）→ 保存内容时提交 url；有视频地址且训练形式为视频时用真实 <video> 播放，否则保留演示播放器。
import {
  deleteTrainingContent,
  deleteTrainingVideo,
  getTrainingCategories,
  getTrainingContent,
  resolveCreatedId,
  saveTrainingContent,
  updateTrainingContent,
  uploadTrainingVideo,
} from '../../utils/api'
import { isMockMode, resolveFileUrl } from '../../utils/config'

/** 前端训练形式 ↔ 后端 内容形式(视频/音频/文本) 映射（原型 FORM_OPTIONS 细化，保存时归并） */
const FORM_TO_BACKEND: Record<string, string> = {
  动画视频: '视频', 语音视频: '视频', 互动视频: '视频', 语音引导: '音频', 图文讲解: '文本',
}
const BACKEND_TO_FORM: Record<string, string> = { 视频: '动画视频', 音频: '语音引导', 文本: '图文讲解' }
const FORM_OPTIONS = ['动画视频', '语音视频', '语音引导', '互动视频', '图文讲解']
/** 后端仅存 description 一列：动作要领以该前缀拼接在说明末尾（保存时拼接，回显时拆分） */
const POINTS_PREFIX = '动作要领：'
/** 视频大小上限（MB），与后端 pelvic.upload.video-max-mb 保持一致 */
const MAX_VIDEO_MB = 200

function isVideoForm(formLabel: string): boolean {
  return FORM_TO_BACKEND[formLabel] === '视频'
}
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
/** 把后端合并存储的 description 拆回「训练说明」与「动作要领（每行一条）」 */
function splitDescription(description: string): { desc: string; points: string } {
  const descLines: string[] = []
  const pointLines: string[] = []
  String(description || '').split('\n').forEach((raw) => {
    const line = raw.trim()
    if (!line) return
    if (line.indexOf(POINTS_PREFIX) === 0) {
      line.slice(POINTS_PREFIX.length).split(/[；;]/).forEach((p) => {
        const item = p.trim()
        if (item) pointLines.push(item)
      })
    } else {
      descLines.push(line)
    }
  })
  return { desc: descLines.join('\n'), points: pointLines.join('\n') }
}

Page({
  data: {
    mode: 'edit' as string,
    contentId: 0,
    data: { title: '', moduleLabel: '', form: '', duration: '', desc: '', points: '' },
    edit: false,
    // 演示播放器（无视频地址 / 非视频形式时展示；有视频地址时改用真实 <video>）
    playing: false,
    cur: 0,
    total: 0,
    curTime: '00:00',
    totalTime: '00:00',
    progress: 0,
    // 视频地址：videoUrl=当前内容地址（站内相对路径 /files/... 或 http 绝对地址）；savedUrl=已保存到数据库的地址；videoSrc=可直接播放的绝对地址
    videoUrl: '',
    savedUrl: '',
    videoSrc: '',
    uploading: false,
    uploadPercent: 0,
    maxVideoMb: MAX_VIDEO_MB,
    original: null as any,
    moduleOptions: [] as { id: number; label: string }[],
    selectedCategoryId: 0,
    formOptions: FORM_OPTIONS,
    videoForm: true,
    moduleDdOpen: false,
    formDdOpen: false,
    descInput: '',
    pointsInput: '',
    delModalVisible: false,
    saving: false,
    deleting: false,
  },
  timer: null as number | null,
  onLoad(query: Record<string, string | undefined>) {
    const mode = query.mode === 'new' ? 'new' : 'edit'
    this.setData({ mode, contentId: Number(query.contentId) || 0 })
    this.loadCategoryOptions()
    if (mode === 'edit' && this.data.contentId) {
      this.loadDetail()
    } else {
      // 新建：默认选中带入的分类（若有），训练形式给一个默认值（动画视频 → 后端"视频"，需上传视频）
      const defaultForm = FORM_OPTIONS[0]
      this.setData({
        selectedCategoryId: Number(query.categoryId) || 0,
        edit: true,
        'data.form': defaultForm,
        videoForm: isVideoForm(defaultForm),
      })
    }
  },
  onUnload() {
    // 页面销毁时只清理计时器（不 setData，避免卸载后更新告警）
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
    // 兜底：未保存的新上传视频（如系统返回手势直接离开页面）通知后端清理，避免残留文件
    const { videoUrl, savedUrl } = this.data
    if (videoUrl && videoUrl !== savedUrl) {
      deleteTrainingVideo(videoUrl).catch(() => {})
    }
  },
  onBack() {
    if (this.data.uploading || this.data.saving) {
      wx.showToast({ title: this.data.uploading ? '视频上传中，请稍候' : '正在保存，请稍候', icon: 'none' })
      return
    }
    this.pause()
    this.discardUnsavedVideo()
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
        const curId = this.data.selectedCategoryId
        if (!curId && options.length) {
          // 新建未指定分类：默认第一个，并同步下拉显示文本
          this.setData({ selectedCategoryId: options[0].id, 'data.moduleLabel': options[0].label })
        } else if (curId && !this.data.data.moduleLabel) {
          // 已带入分类ID（如从 23 页上传进入）：补全下拉显示文本
          const hit = options.find((o) => o.id === curId)
          if (hit) this.setData({ 'data.moduleLabel': hit.label })
        }
      })
      .catch(() => {})
  },
  loadDetail() {
    getTrainingContent(this.data.contentId)
      .then((detail) => {
        const total = detail.durationSeconds || 0
        // 后端 description = 训练说明 + "动作要领：a；b；c"，回显时拆成两个展示区
        const parsed = splitDescription(detail.description || '')
        const formLabel = BACKEND_TO_FORM[detail.form] || detail.form
        const url = detail.url || ''
        this.setData({
          data: {
            title: detail.name,
            moduleLabel: detail.categoryName,
            form: formLabel,
            duration: fmtDuration(detail.durationSeconds),
            desc: parsed.desc,
            points: parsed.points,
          },
          selectedCategoryId: detail.categoryId,
          total,
          totalTime: fmtDuration(total),
          descInput: parsed.desc,
          pointsInput: parsed.points,
          videoForm: isVideoForm(formLabel),
          videoUrl: url,
          savedUrl: url,
          videoSrc: resolveFileUrl(url),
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
    if (!this.data.videoSrc && !this.data.total) {
      wx.showToast({ title: '请先上传训练视频', icon: 'none' })
      return
    }
    this.data.playing ? this.pause() : this.play()
  },
  play() {
    if (this.data.playing) return
    if (this.data.videoSrc) {
      // 有真实视频地址时由 <video> 原生控件播放，不走演示计时器
      return
    }
    this.setData({ playing: true })
    // 演示播放器（无视频地址的旧内容 / 离线演示数据）：按建议时长模拟进度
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
    // 真实视频暂停（进入编辑态、返回、重新上传时调用）
    if (this.data.videoSrc) {
      wx.createVideoContext('teVideo', this).pause()
    }
    if (this.data.playing) {
      this.setData({ playing: false })
    }
  },
  /** 丢弃本次会话上传但尚未保存的视频：通知后端删除文件并让地址回退到已保存值 */
  discardUnsavedVideo() {
    const { videoUrl, savedUrl } = this.data
    if (!videoUrl || videoUrl === savedUrl) return
    this.setData({ videoUrl: savedUrl, videoSrc: resolveFileUrl(savedUrl) })
    deleteTrainingVideo(videoUrl).catch(() => {})
  },
  onReupload() {
    if (this.data.uploading) return
    if (isMockMode()) {
      wx.showToast({ title: '离线演示模式：写操作需连接后端服务', icon: 'none' })
      return
    }
    wx.chooseMedia({
      count: 1,
      mediaType: ['video'],
      sourceType: ['album', 'camera'],
      maxDuration: 60,
      camera: 'back',
      success: (res) => {
        const file = res.tempFiles && res.tempFiles[0]
        if (!file) return
        const size = Number(file.size) || 0
        if (size > MAX_VIDEO_MB * 1024 * 1024) {
          wx.showToast({ title: `单个视频不能超过 ${MAX_VIDEO_MB}MB`, icon: 'none' })
          return
        }
        // 自动回填建议时长（选择本地视频时系统会返回视频时长，单位秒）
        const seconds = Math.round(Number(file.duration) || 0)
        if (seconds > 0) {
          this.setData({ 'data.duration': fmtDuration(seconds) })
        }
        this.uploadVideo(file.tempFilePath)
      },
      fail: (err: any) => {
        // 用户主动取消选择不提示
        if (err && /cancel/i.test(err.errMsg || '')) return
        wx.showToast({ title: '选择视频失败，请重试', icon: 'none' })
      },
    })
  },
  uploadVideo(filePath: string) {
    if (this.data.uploading) return
    this.pause()
    this.setData({ uploading: true, uploadPercent: 0 })
    uploadTrainingVideo(filePath, (percent) => {
      if (percent !== this.data.uploadPercent) {
        this.setData({ uploadPercent: percent })
      }
    })
      .then((res) => {
        const url = (res && res.url) || ''
        if (!url) {
          wx.showToast({ title: '上传失败：未返回视频地址', icon: 'none' })
          return
        }
        const prev = this.data.videoUrl
        // 本次编辑中替换掉的未保存上传文件：顺手清理，避免服务器残留（已保存的旧视频由后端在保存时清理）
        if (prev && prev !== this.data.savedUrl && prev !== url) {
          deleteTrainingVideo(prev).catch(() => {})
        }
        this.setData({ videoUrl: url, videoSrc: resolveFileUrl(url) })
        wx.showToast({ title: '视频上传成功', icon: 'success' })
      })
      .catch(() => {})
      .finally(() => this.setData({ uploading: false, uploadPercent: 0 }))
  },
  enterEdit() {
    this.setData({
      original: JSON.parse(JSON.stringify(this.data.data)),
      edit: true,
      descInput: this.data.data.desc,
      pointsInput: this.data.data.points,
    })
    this.pause()
  },
  cancelEdit() {
    if (this.data.uploading) {
      wx.showToast({ title: '视频上传中，请稍候', icon: 'none' })
      return
    }
    if (!this.data.contentId) {
      // 新建未保存：丢弃本次上传的视频后直接返回管理页
      this.discardUnsavedVideo()
      wx.navigateBack()
      return
    }
    // 已保存内容取消编辑：本次新上传的视频作废，地址回退到已保存值
    this.discardUnsavedVideo()
    const original = this.data.original
    this.setData({ data: original || this.data.data, original: null, edit: false })
    this.paint()
    wx.showToast({ title: '已取消编辑', icon: 'none' })
  },
  saveEdit() {
    const { data, descInput, pointsInput, selectedCategoryId, saving, uploading, videoUrl } = this.data
    if (saving) return
    if (uploading) {
      wx.showToast({ title: '视频上传中，请稍候', icon: 'none' })
      return
    }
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
    const description = [descInput.trim(), points.length ? POINTS_PREFIX + points.join('；') : '']
      .filter((s) => s)
      .join('\n')
    const form = FORM_TO_BACKEND[data.form] || '视频'
    const isCreate = !(this.data.mode === 'edit' && this.data.contentId)
    // 上传训练内容（暂定视频形式）：新建视频类内容必须先上传视频；非视频形式不提交视频地址
    if (isCreate && form === '视频' && !videoUrl) {
      wx.showToast({ title: '请上传训练视频', icon: 'none' })
      return
    }
    const prevSaved = this.data.savedUrl
    const submitUrl = form === '视频' ? videoUrl : ''
    const payload = {
      categoryId: selectedCategoryId,
      name: data.title.trim(),
      form,
      durationSeconds: parseDuration(data.duration),
      description,
      url: submitUrl,
    }
    this.setData({ saving: true })
    const action: Promise<number | void> = isCreate
      ? saveTrainingContent(payload)
      : updateTrainingContent(this.data.contentId, payload)
    action
      .then((res) => {
        const patch: any = {
          data: { ...data, title: payload.name, desc: descInput.trim(), points: points.join('\n') },
          edit: false,
          original: null,
          // 保存成功后的已持久化视频地址：提交了地址即为新地址；未提交（空串）时后端保持原地址不变
          savedUrl: submitUrl || prevSaved,
        }
        // 非视频形式不提交视频地址：本次新上传但未保存的视频作废并清理，界面回退到已保存地址
        if (submitUrl !== videoUrl) {
          patch.videoUrl = prevSaved
          patch.videoSrc = resolveFileUrl(prevSaved)
          if (videoUrl && videoUrl !== prevSaved) {
            deleteTrainingVideo(videoUrl).catch(() => {})
          }
        }
        // 新建成功后记下后端返回的内容ID，后续再编辑/删除走同一内容，避免重复新增
        const newId = isCreate ? resolveCreatedId(res, 'contentId') : 0
        if (newId) {
          patch.contentId = newId
          patch.mode = 'edit'
        }
        this.setData(patch)
        this.paint()
        wx.showToast({ title: '保存成功', icon: 'success' })
        // 新建但后端未返回内容ID：保存后返回管理页刷新列表，避免停留在无ID状态再次保存造成重复新增
        if (isCreate && !newId) {
          setTimeout(() => wx.navigateBack(), 700)
        }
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
    const val = e.currentTarget.dataset.val as string
    this.setData({ 'data.form': val, videoForm: isVideoForm(val), formDdOpen: false })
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
    if (this.data.deleting) return
    if (!this.data.contentId) {
      this.setData({ delModalVisible: false })
      wx.navigateBack()
      return
    }
    this.setData({ deleting: true })
    deleteTrainingContent(this.data.contentId)
      .then(() => {
        this.setData({ delModalVisible: false })
        wx.showToast({ title: '已删除：' + this.data.data.title, icon: 'none' })
        setTimeout(() => wx.navigateBack(), 700)
      })
      .catch(() => this.setData({ delModalVisible: false }))
      .finally(() => this.setData({ deleting: false }))
  },
  noop() {},
})
