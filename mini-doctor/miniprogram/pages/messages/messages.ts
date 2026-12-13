// 原型图：32 消息提醒页面（医生端）
// TODO: 联调后端接口 utils/api.ts getDoctorMessages（消息：预约提醒/异常提醒/系统通知）
interface MsgRow {
  icon: string
  title: string
  content: string
  tag: string
  tagClass: string
  nav: boolean
}
// mock 数据（与原型 32 页一致）：
// TODO: 替换为接口数据
const MOCK_MESSAGES: MsgRow[] = [
  {
    icon: '📅',
    title: '预约提醒',
    content: '王丽预约了 10月5日 09:40 的「盆底肌筋膜手法」，请提前准备（东津院区）',
    tag: '到诊提醒',
    tagClass: '',
    nav: true,
  },
  {
    icon: '⚠️',
    title: '异常提醒',
    content: '李梅今日排尿次数偏少（3/6 次），请注意观察，必要时联系患者',
    tag: '异常提醒',
    tagClass: 'red',
    nav: true,
  },
  {
    icon: '🔔',
    title: '系统通知',
    content: '您的排班已更新，10月10日 已调整为工作日，请及时查看',
    tag: '系统通知',
    tagClass: 'gray',
    nav: false,
  },
]

Page({
  data: {
    messages: MOCK_MESSAGES as MsgRow[],
  },
  onBack() {
    wx.navigateBack()
  },
  onRowTap(e: any) {
    const msg = this.data.messages[e.currentTarget.dataset.index]
    if (!msg.nav) return
    // 原型 32：预约提醒/异常提醒跳转【28 患者详情页面（医生端）】
    // TODO: 按消息携带的患者信息跳转对应患者详情
    wx.navigateTo({ url: '/pages/patient-detail/patient-detail?name=王丽' })
  },
})
