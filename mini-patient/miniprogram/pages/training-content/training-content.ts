// 原型图：11 训练内容（患者端）
// 行为依据：功能文档 11（视频完整播放完即视为打卡成功，不需要上传照片；返回→10 训练打卡）
Page({
  data: {
    // TODO: 替换为接口数据 utils/api.ts getTrainingDayContents / reportVideoWatched
    // 当前 mock 由 10 训练打卡页点击的训练项传入（原型标注"该页面待设计"）
    mediaName: '训练名称',
    mediaSub: '语音视频 · 跟练模式',
    metaCat: '—',
    metaForm: '—',
    metaDur: '—',
    desc: '—',
    note: '—',
    // 播放器状态（mock 计时）
    playing: false,
    cur: '00:00',
    total: '03:00',
    progress: 0, // 0-100
  },
  _timer: null as number | null,
  onLoad(query: Record<string, string | undefined>) {
    if (query.name) this.setData({ mediaName: decodeURIComponent(query.name) })
    if (query.desc) this.setData({ desc: decodeURIComponent(query.desc), note: '请在专业指导下按动作要领完成训练' })
  },
  onUnload() {
    this.stopTimer()
  },
  stopTimer() {
    if (this._timer) { clearInterval(this._timer); this._timer = null }
  },
  onTogglePlay() {
    if (this.data.playing) {
      this.stopTimer()
      this.setData({ playing: false })
      return
    }
    // TODO: 真实视频播放（video 组件 + COS 视频地址）；完整播放完调用 reportVideoWatched 记为打卡成功
    this.setData({ playing: true })
    let seconds = 0
    this._timer = setInterval(() => {
      seconds++
      const m = Math.floor(seconds / 60)
      const s = seconds % 60
      this.setData({ cur: `${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`, progress: Math.min((seconds / 180) * 100, 100) })
      if (seconds >= 180) {
        this.stopTimer()
        this.setData({ playing: false, progress: 100 })
        // TODO: 联调后端接口 utils/api.ts reportVideoWatched(contentId)（完整播放即打卡成功）
        wx.showToast({ title: '打卡成功', icon: 'success' })
      }
    }, 1000) as unknown as number
  },
  onBack() {
    wx.navigateBack()
  },
})
