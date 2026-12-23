// 原型图：03 首页（患者端）
import { getMyProfile } from '../../utils/api'

// 问候语缓存：tab-bar 用 wx.reLaunch 切页会重建本页，onLoad 每次都会重新拉档案；
// 先用「当前 token 对应的上次问候语」兜底，避免短暂闪现占位名/别人名字（token 不匹配=换账号，留空等接口返回）
const GREETING_CACHE_KEY = 'homeGreeting'

function cachedGreeting(): string {
  const cached = wx.getStorageSync(GREETING_CACHE_KEY) as { token?: string; greeting?: string }
  if (cached && cached.greeting && cached.token && cached.token === wx.getStorageSync('token')) {
    return cached.greeting
  }
  return ''
}

Page({
  data: {
    // 患者姓名问候（优先当前 token 的缓存；未命中留空，不再用硬编码占位名）
    patientName: cachedGreeting(),
  },
  onLoad() {
    getMyProfile()
      .then((profile) => {
        if (profile.name) {
          const genderText = profile.gender === '男' ? '先生' : '女士'
          const patientName = profile.name.slice(0, 1) + genderText
          this.setData({ patientName })
          wx.setStorageSync(GREETING_CACHE_KEY, {
            token: wx.getStorageSync('token'),
            greeting: patientName,
          })
        }
      })
      .catch(() => {
        // 尚未建档：保持现状（缓存/留空），引导去个人信息页（登录分流已保证建档后进入）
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
