// 训练内容（患者端）
// 行为依据：功能文档 11-03（完整看完视频后【打卡】按钮才可点击，点击才新增打卡记录；今日已打卡则显示【已打卡】）
// 视频来源：GET /training/contents/{id} 返回 COS 媒体地址与 checkedToday
import { getTrainingContentDetail, reportVideoWatched, subscribeMessage, SUBSCRIBE_TEMPLATES } from '../../utils/api'

/** 秒 → mm:ss */
function fmt(seconds: number | null | undefined): string {
  const s = seconds || 0
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m < 10 ? '0' + m : m}:${sec < 10 ? '0' + sec : sec}`
}

/** 训练形式显示名 */
function formLabel(form: string): string {
  if (form === '视频') return '视频'
  if (form === '音频') return '语音'
  return '图文'
}

Page({
  data: {
    contentId: 0,
    mediaName: '训练名称',
    mediaSub: '',
    metaCat: '—',
    metaForm: '—',
    metaDur: '—',
    desc: '—',
    note: '请在专业指导下按动作要领完成训练',
    videoUrl: '',
    videoEnded: false,
    checkedToday: false,
    checking: false,
  },
  onLoad(query: Record<string, string | undefined>) {
    if (query.name) this.setData({ mediaName: decodeURIComponent(query.name) })
    const contentId = Number(query.contentId) || 0
    this.setData({ contentId })
    if (contentId > 0) {
      getTrainingContentDetail(contentId)
        .then((d) => {
          const form = formLabel(d.form)
          this.setData({
            mediaName: d.name,
            mediaSub: `${form} · 跟练模式`,
            metaCat: d.categoryName || '—',
            metaForm: form,
            metaDur: fmt(d.durationSeconds),
            desc: d.description || '—',
            videoUrl: d.url || '',
            checkedToday: !!d.checkedToday,
            videoEnded: false,
          })
        })
        .catch(() => {
          // 错误已由 request 层统一提示
        })
    }
  },
  /** 视频完整播放结束 → 解锁【打卡】按钮（不自动打卡，需用户点击按钮） */
  onVideoEnded() {
    if (this.data.checkedToday) return
    this.setData({ videoEnded: true })
    wx.showToast({ title: '视频已看完，可以打卡了', icon: 'none' })
  },
  /** 点击【打卡】：新增今日打卡记录，成功后按钮变为【已打卡】；同时请求训练提醒订阅授权（点击行为中同步调用） */
  onCheckin() {
    subscribeMessage(SUBSCRIBE_TEMPLATES.training)
    if (this.data.checking || this.data.checkedToday) return
    if (!this.data.videoEnded) {
      wx.showToast({ title: '请先完整观看视频', icon: 'none' })
      return
    }
    if (this.data.contentId <= 0) return
    this.setData({ checking: true })
    reportVideoWatched(this.data.contentId)
      .then(() => {
        this.setData({ checkedToday: true, checking: false })
        wx.showToast({ title: '打卡成功', icon: 'success' })
      })
      .catch(() => {
        this.setData({ checking: false })
      })
  },
  onVideoError() {
    wx.showToast({ title: '视频加载失败', icon: 'none' })
  },
  onBack() {
    wx.navigateBack()
  },
})
