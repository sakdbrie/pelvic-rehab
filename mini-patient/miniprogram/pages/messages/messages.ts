// 原型图：15 消息提醒页面（患者端）
// 行为依据：功能文档 15（消息包括预约提醒、训练提醒和异常提醒）；决策：跳转行为保持现状，仅替换数据源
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
    const title = e.currentTarget.dataset.title as string
    if (title === '预约提醒') {
      wx.redirectTo({ url: '/pages/appointment/appointment?tab=mine' })
    } else if (title === '训练提醒') {
      wx.redirectTo({ url: '/pages/training-checkin/training-checkin' })
    }
    // 异常提醒/系统通知：仅展示，无跳转（功能文档未定义跳转）
  },
})
