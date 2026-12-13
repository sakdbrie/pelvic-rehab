// 原型图：25 量表管理页面（医生端）
// TODO: 联调后端接口 utils/api.ts getScaleManageList
// mock 数据（与原型 25 页列表一致）：
// TODO: 替换为接口数据
const MOCK_SCALES = [
  '9个条目的患者健康问卷PHQ-9',
  'FSFI 女性性功能指数',
  'SAS、SDS焦虑抑郁自评量表',
  'Wexner 便秘评分',
  'Wexner大便失禁严重程度',
  '爱丁堡产后抑郁量表EPDS',
  '膀胱过度活动症评分 (OABSS) 问卷表',
  '广泛性焦虑障碍量表GAD7',
  '国际勃起功能指数（IIEF-5）调查问卷',
  '国际尿失禁咨询委员会尿失禁问卷表简表ICIQ-SF',
  '国际前列腺症状评分表（IPSS）',
  '尿失禁生活质量问卷IQOL',
  '盆底功能障碍问卷简表PFDI-20',
  '盆底障碍影响简易问卷（PFIQ-7）',
  '盆腔脏器脱垂、尿失禁性功能问卷(PISQ-12)',
  '匹兹堡睡眠质量指数PSQI',
]

Page({
  data: {
    scales: MOCK_SCALES.map((name) => ({ name })),
  },
  onBack() {
    wx.navigateBack()
  },
  goNew() {
    // 功能文档 25：点击"新增量表"跳转【26 量表编辑页面（新建）】
    wx.navigateTo({ url: '/pages/assessment-edit/assessment-edit?mode=new' })
  },
  goEdit(e: any) {
    // 功能文档 25：从"编辑"进入把量表数据传递过去
    const index = e.currentTarget.dataset.index
    const name = this.data.scales[index].name
    // TODO: 联调 getScaleManageDetail 回显量表数据
    wx.navigateTo({ url: `/pages/assessment-edit/assessment-edit?mode=edit&name=${encodeURIComponent(name)}` })
  },
})
