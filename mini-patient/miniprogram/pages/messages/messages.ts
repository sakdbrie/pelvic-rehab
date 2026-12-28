// 原型图：15 消息提醒页面（患者端）
// 行为依据：功能文档 15（消息包括预约提醒、训练提醒和异常提醒；15-02 点击任意消息 → 16 消息提醒详情页面）
import { getMyMessages } from '../../utils/api'

interface ViewMsg { id: number; title: string; content: string; tag: string; tagType: string }

Page({
  data: {
    messages: [] as ViewMsg[],
    loading: true,
  },
  onLoad() {
    this.fetch()
  },
  fetch() {
    this.setData({ loading: true })
    getMyMessages()
      .then((messages) => {
        // 后端 type（预约提醒/异常提醒/系统通知）即展示标题
        const view: ViewMsg[] = messages.map((m) => ({ id: m.id, title: m.type, content: m.content, tag: m.tag, tagType: m.tagType }))
        this.setData({ messages: view, loading: false })
      })
      .catch(() => {
        this.setData({ loading: false })
      })
  },
  onRowTap(e: any) {
    // 功能文档 15-02：点击任意消息 → 16 消息提醒详情页面
    const id = Number(e.currentTarget.dataset.id) || 0
    if (!id) return
    wx.navigateTo({ url: `/pages/message-detail/message-detail?id=${id}` })
  },
})
