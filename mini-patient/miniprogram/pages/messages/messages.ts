// 原型图：15 消息提醒页面（患者端）
// 行为依据：功能文档 15（消息包括预约提醒、训练提醒和异常提醒）
interface MsgRow { id: number; title: string; content: string; tag: string; tagType: '' | 'gray' | 'red' }

// TODO: 替换为接口数据 utils/api.ts getMyMessages（预约提醒/训练提醒/异常提醒；订阅消息推送见开发方案 3.9）
const MOCK_MESSAGES: MsgRow[] = [
  { id: 1, title: '预约提醒', content: '您预约的「盆底肌筋膜手法」将于 10月3日 10:00 开始，请准时到院（东津院区）', tag: '到诊提醒', tagType: '' },
  { id: 2, title: '训练提醒', content: '今天的训练任务还未完成，记得打卡哦', tag: '系统通知', tagType: 'gray' },
  { id: 3, title: '异常提醒', content: '您今日排尿次数偏少（3/6 次），请注意观察，必要时联系医生', tag: '异常提醒', tagType: 'red' },
]

Page({
  data: {
    messages: MOCK_MESSAGES,
  },
  onRowTap(e: any) {
    const title = e.currentTarget.dataset.title as string
    if (title === '预约提醒') {
      wx.redirectTo({ url: '/pages/appointment/appointment?tab=mine' })
    } else if (title === '训练提醒') {
      wx.redirectTo({ url: '/pages/training-checkin/training-checkin' })
    }
    // 异常提醒：仅展示，无跳转（功能文档未定义跳转）
  },
})
