// 原型图：16 个人中心页面（患者端）
// 行为依据：功能文档 16（基本信息/病史/孕产情况/草稿箱入口 + 16-03 退出登录；男性不展示孕产情况入口）
import { getMyProfile, logout } from '../../utils/api'

Page({
  data: {
    name: '—',
    phoneMask: '—',
    gender: '女', // 男性时隐藏"孕产情况"入口
  },
  onLoad() {
    getMyProfile()
      .then((profile) => {
        this.setData({
          name: profile.name || '—',
          phoneMask: profile.phoneMask || '—',
          gender: profile.gender || '女',
        })
      })
      .catch(() => {
        // 错误已由 request 层统一提示
      })
  },
  goBasicInfo() {
    wx.navigateTo({ url: '/pages/basic-info/basic-info' })
  },
  goMedicalHistory() {
    wx.navigateTo({ url: '/pages/medical-history/medical-history' })
  },
  goPregnancy() {
    wx.navigateTo({ url: '/pages/pregnancy/pregnancy' })
  },
  goDraftBox() {
    wx.navigateTo({ url: '/pages/draft-box/draft-box' })
  },
  // 功能文档 16-03：退出登录 → 撤销服务端会话 → 清空本地登录信息 → 回登录页
  onLogout() {
    wx.showModal({
      title: '提示',
      content: '是否确认退出登录？',
      success: (res) => {
        if (!res.confirm) return
        logout()
          .catch(() => {
            // 后端会话撤销失败（如已过期）不阻塞退出
          })
          .then(() => {
            wx.removeStorageSync('token')
            wx.reLaunch({ url: '/pages/login/login' })
          })
      },
    })
  },
})
