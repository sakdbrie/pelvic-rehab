// 原型图：22 医生工作台（医生端）
// 行为依据：功能文档 22（七个功能入口 + 消息未读数量角标）
import { getWorkbenchSummary } from '../../utils/api'

Page({
  data: {
    unread: 0,
    doctorName: '',
    doctorDept: '',
  },
  onLoad() {
    this.loadSummary()
  },
  onShow() {
    this.loadSummary()
  },
  loadSummary() {
    getWorkbenchSummary()
      .then((resp) => {
        this.setData({
          doctorName: resp.doctorName || '医生',
          doctorDept: resp.department || '',
          unread: resp.unread || 0,
        })
      })
      .catch(() => {}) // 未登录态静默失败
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
