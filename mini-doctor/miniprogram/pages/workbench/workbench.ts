// 原型图：22 医生工作台（医生端）
// TODO: 联调后端接口 utils/api.ts getWorkbenchSummary（医生信息、未读消息数量）
// mock 数据：
// TODO: 替换为接口数据
const MOCK_UNREAD = 3

Page({
  data: {
    unread: MOCK_UNREAD,
  },
  goTrainingManage() {
    wx.navigateTo({ url: '/pages/training-manage/training-manage' })
  },
  goAssessmentManage() {
    wx.navigateTo({ url: '/pages/assessment-manage/assessment-manage' })
  },
  goPatientManage() {
    wx.navigateTo({ url: '/pages/patient-manage/patient-manage' })
  },
  goScheduleManage() {
    wx.navigateTo({ url: '/pages/schedule-manage/schedule-manage' })
  },
  goAppointmentManage() {
    wx.navigateTo({ url: '/pages/appointment-manage/appointment-manage' })
  },
  goMessages() {
    wx.navigateTo({ url: '/pages/messages/messages' })
  },
  goInventory() {
    wx.navigateTo({ url: '/pages/inventory-handover/inventory-handover' })
  },
})
