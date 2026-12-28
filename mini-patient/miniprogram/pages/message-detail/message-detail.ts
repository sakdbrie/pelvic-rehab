// 原型图：16 消息提醒详情页面（患者端）
// 行为依据：功能文档 16（01 页面加载时自动加载该条消息详情；02 点击返回图标 → 15 消息提醒页面）
import { getMessageDetail } from '../../utils/api'

Page({
  data: {
    id: 0,
    type: '消息提醒',
    tag: '',
    tagType: '',
    content: '',
    time: '',
    loading: true,
  },
  onLoad(query: Record<string, string | undefined>) {
    const id = Number(query.id) || 0
    this.setData({ id })
    if (id > 0) {
      this.fetch()
    } else {
      this.setData({ loading: false })
    }
  },
  fetch() {
    this.setData({ loading: true })
    getMessageDetail(this.data.id)
      .then((d) => {
        this.setData({
          type: d.type || '消息提醒',
          tag: d.tag || '',
          tagType: d.tagType || '',
          content: d.content || '',
          time: d.time || '',
          loading: false,
        })
      })
      .catch(() => {
        // 错误已由 request 层统一提示
        this.setData({ loading: false })
      })
  },
  onBack() {
    // 页面 16-02：点击返回图标 → 15 消息提醒页面
    if (getCurrentPages().length > 1) {
      wx.navigateBack()
    } else {
      wx.redirectTo({ url: '/pages/messages/messages' })
    }
  },
})
