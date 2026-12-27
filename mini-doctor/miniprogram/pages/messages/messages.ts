// 原型图：32 消息提醒页面（医生端）
// 行为依据：功能文档 32（预约提醒/异常提醒/系统通知；点击预约/异常提醒跳转患者详情）
import { DoctorMessageRow, getDoctorMessages } from '../../utils/api'

interface MsgRow extends DoctorMessageRow {
  icon: string
  nav: boolean
}

Page({
  data: {
    messages: [] as MsgRow[],
    loading: true,
  },
  onShow() {
    this.loadMessages()
  },
  loadMessages() {
    getDoctorMessages()
      .then((rows) => {
        // 按 type 映射图标（原型 32 页 svg，类名见 app.wxss SVG 图标表）：预约提醒 calendar / 异常提醒 alert / 系统通知 bell
        const messages: MsgRow[] = (rows || []).map((r) => ({
          ...r,
          icon: r.type === '预约提醒' ? 'svg-calendar' : r.type === '异常提醒' ? 'svg-alert' : 'svg-bell',
          nav: r.type !== '系统通知',
        }))
        this.setData({ messages, loading: false })
      })
      .catch(() => this.setData({ loading: false }))
  },
  onBack() {
    wx.navigateBack()
  },
  onRowTap(e: any) {
    const msg = this.data.messages[e.currentTarget.dataset.index]
    if (!msg || !msg.nav) return // 系统通知仅展示
    // 原型 32：预约提醒/异常提醒跳转【28 患者详情页面（医生端）】
    // 后端消息模型暂未携带关联患者（patientId），后端补充后即可按消息直达对应患者；缺省时给出提示
    if (!msg.patientId) {
      wx.showToast({ title: '该消息暂未关联患者信息', icon: 'none' })
      return
    }
    const name = msg.patientName ? `&name=${encodeURIComponent(msg.patientName)}` : ''
    wx.navigateTo({ url: `/pages/patient-detail/patient-detail?patientId=${msg.patientId}${name}` })
  },
})
