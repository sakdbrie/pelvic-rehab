// 原型图：14 二维码核销页面（患者端）
// 行为依据：功能文档 14（二维码实时生成，每隔5分钟刷新；返回→12 预约页面）
Page({
  data: {
    // TODO: 替换为接口数据 utils/api.ts getVerifyQrToken（后端生成二维码令牌，5 分钟有效）
    patientName: '王丽',
    apptInfo: '盆底肌筋膜手法 · 2026-10-05 09:40',
    apptSub: '东津院区 · 20分钟',
    remain: 300, // 二维码剩余有效秒数（5 分钟刷新）
  },
  _timer: null as number | null,
  onLoad() {
    this.startCountdown()
  },
  onUnload() {
    if (this._timer) clearInterval(this._timer)
  },
  startCountdown() {
    if (this._timer) clearInterval(this._timer)
    this.setData({ remain: 300 })
    this._timer = setInterval(() => {
      const next = this.data.remain - 1
      if (next <= 0) {
        // TODO: 联调后端接口重新获取二维码令牌（每 5 分钟刷新）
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
