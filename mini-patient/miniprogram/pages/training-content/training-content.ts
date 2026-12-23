// 原型图：11 训练内容（患者端）
// 行为依据：功能文档 11（视频完整播放完即视为打卡成功；返回→10 训练打卡）
// 决策：真实视频播放"先不执行"，保留 mock 播放器；播放完成调用打卡接口
import { reportVideoWatched } from '../../utils/api'

Page({
  data: {
    contentId: 0,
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
    if (query.contentId) this.setData({ contentId: Number(query.contentId) })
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
    // TODO: 真实视频播放（video 组件 + COS 视频地址，开发方案 3.7 ER 增量 #1）——决策"先不执行"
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
        // 完整播放即打卡成功（有真实内容ID时调后端；mock 播放器阶段跳过）
        if (this.data.contentId > 0) {
          reportVideoWatched(this.data.contentId)
            .then(() => wx.showToast({ title: '打卡成功', icon: 'success' }))
            .catch(() => {})
        } else {
          wx.showToast({ title: '打卡成功', icon: 'success' })
        }
      }
    }, 1000) as unknown as number
  },
  onBack() {
    wx.navigateBack()
  },
})
