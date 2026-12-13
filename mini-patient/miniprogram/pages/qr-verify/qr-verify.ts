// 原型图：14 二维码核销页面（患者端）
// 行为依据：功能文档 14（二维码实时生成，每隔5分钟刷新；返回→12 预约页面）
import { getMyAppointments, getMyProfile, getVerifyQrToken } from '../../utils/api'

Page({
  data: {
    appointmentId: 0,
    // TODO: 二维码图形为占位（后端返回令牌 token，真实二维码渲染待实现）
    token: '',
    patientName: '—',
    apptInfo: '—',
    apptSub: '—',
    remain: 300, // 二维码剩余有效秒数（5 分钟刷新）
  },
  _timer: null as number | null,
  onLoad(query: Record<string, string | undefined>) {
    this.setData({ appointmentId: Number(query.id) })
    this.fetchToken()
    this.fetchApptInfo()
    this.startCountdown()
  },
  onUnload() {
    if (this._timer) clearInterval(this._timer)
  },
  fetchToken() {
    getVerifyQrToken(this.data.appointmentId)
      .then((resp) => {
        this.setData({ token: resp.token })
      })
      .catch(() => {
        // 错误已由 request 层统一提示
      })
  },
  fetchApptInfo() {
    // 补充展示：患者姓名与预约信息
    getMyProfile()
      .then((profile) => this.setData({ patientName: profile.name || '—' }))
      .catch(() => {})
    getMyAppointments({})
      .then((rows) => {
        const row = rows.find((r) => r.id === this.data.appointmentId)
        if (row) {
          this.setData({
            apptInfo: `${row.itemName} · ${row.date} ${row.slotTime}`,
            apptSub: `${row.area}`,
          })
        }
      })
      .catch(() => {})
  },
  startCountdown() {
    if (this._timer) clearInterval(this._timer)
    this.setData({ remain: 300 })
    this._timer = setInterval(() => {
      const next = this.data.remain - 1
      if (next <= 0) {
        // 每 5 分钟刷新令牌（后端每次重新生成）
        this.fetchToken()
        this.setData({ remain: 300 })
        return
      }
      this.setData({ remain: next })
    }, 1000) as unknown as number
  },
  onBack() {
    wx.navigateBack()
  },
})
