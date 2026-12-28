// 原型图：22 医生工作台（医生端）
// 行为依据：功能文档 22（七个功能入口 + 消息未读数量角标）
import { getWorkbenchSummary } from '../../utils/api'
import { isMockMode } from '../../utils/config'

Page({
  data: {
    unread: 0,
    doctorName: '',
    doctorDept: '',
    mockMode: false,
    mockReason: '',
  },
  onShow() {
    // 每次回到工作台都刷新未读角标与医生信息
    this.setData({ mockMode: isMockMode(), mockReason: wx.getStorageSync('mockReason') || '' })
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
      .catch(() => {
        // 接口不可用时回退到登录时缓存的医生信息，避免问候语空白
        const info = wx.getStorageSync('doctorLoginInfo') || {}
        this.setData({ doctorName: info.name || '医生', doctorDept: info.department || '' })
      })
  },
  exitMockMode() {
    // 退出离线演示模式：清除演示标记与占位 token，回到登录页重新走真实接口
    wx.removeStorageSync('mockMode')
    wx.removeStorageSync('token')
    wx.removeStorageSync('mockReason')
    wx.showToast({ title: '已退出离线演示模式', icon: 'none' })
    wx.reLaunch({ url: '/pages/login/login' })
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
