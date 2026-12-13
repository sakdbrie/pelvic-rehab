// 原型图：03 首页（患者端）
import { getMyProfile } from '../../utils/api'

Page({
  data: {
    // 患者姓名（登录后从档案接口获取；未建档时用占位）
    patientName: '王女士',
  },
  onLoad() {
    getMyProfile()
      .then((profile) => {
        if (profile.name) {
          const genderText = profile.gender === '男' ? '先生' : '女士'
          this.setData({ patientName: profile.name.slice(0, 1) + genderText })
        }
      })
      .catch(() => {
        // 尚未建档：保留占位，引导去个人信息页（登录分流已保证建档后进入）
      })
  },
  goUrinationDiary() {
    wx.navigateTo({ url: '/pages/urination-diary/urination-diary' })
  },
  goDefecationDiary() {
    wx.navigateTo({ url: '/pages/defecation-diary/defecation-diary' })
  },
  goHistory() {
    wx.navigateTo({ url: '/pages/history-list/history-list' })
  },
})
