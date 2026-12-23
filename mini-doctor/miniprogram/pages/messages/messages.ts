// 原型图：32 消息提醒页面（医生端）
// 行为依据：功能文档 32（预约提醒/异常提醒/系统通知；点击预约/异常提醒跳转患者详情）
import { DoctorMessageRow, getDoctorMessages } from '../../utils/api'

Page({
  data: {
    messages: [] as DoctorMessageRow[],
    loading: true,
  },
  onLoad() {
    this.loadMessages()
  },
  loadMessages() {
    getDoctorMessages()
      .then((rows) => {
        // 按 type 映射图标（原型 32 页 svg，类名见 app.wxss SVG 图标表）：预约提醒 calendar / 异常提醒 alert / 系统通知 bell
        const messages = rows.map((r) => ({ ...r, icon: r.type === '预约提醒' ? 'svg-calendar' : r.type === '异常提醒' ? 'svg-alert' : 'svg-bell', nav: r.type !== '系统通知' }))
        this.setData({ messages, loading: false })
      })
      .catch(() => this.setData({ loading: false }))
  },
  onBack() {
    wx.navigateBack()
  },
  onRowTap(e: any) {
    const msg = this.data.messages[e.currentTarget.dataset.index]
    if (!msg || !(msg as any).nav) return
    // 原型 32：预约提醒/异常提醒跳转【28 患者详情页面（医生端）】
    // TODO: 后端消息未携带患者ID，跳转患者待后端消息接口补充 patientId 后实现
    wx.navigateTo({ url: '/pages/patient-detail/patient-detail?name=王丽' })
  },
})
