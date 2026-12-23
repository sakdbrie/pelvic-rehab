// 原型图：33 物品交接页面（医生端）
// 原型 6 个入口均标注"该页面待设计"；当前仅入口占位
// TODO: 联调后端接口 utils/api.ts getInventoryHandovers / createInventoryHandover（module-inventory，开发方案 3.10）
// TODO: 待设计页面：成员管理 / 科室文档 / 物品清单 / 出入库记录 / 交接表 / 库存预警
// icon 为原型 33 页 svg 图标类名（app.wxss SVG 图标表）
interface EntryRow { icon: string; name: string; desc: string }
const MOCK_ENTRIES: EntryRow[] = [
  { icon: 'svg-users', name: '成员管理', desc: '交接人员、权限与分组维护' },
  { icon: 'svg-doc', name: '科室文档', desc: '制度、流程与培训资料' },
  { icon: 'svg-box', name: '物品清单', desc: '物品台账、数量与有效期' },
  { icon: 'svg-archive', name: '出入库记录', desc: '入库、领用与归还流水' },
  { icon: 'svg-clipcheck', name: '交接表', desc: '班次交接、签字与确认' },
  { icon: 'svg-warning', name: '库存预警', desc: '低库存、到期提醒' },
]

Page({
  data: {
    entries: MOCK_ENTRIES as EntryRow[],
  },
  onBack() {
    wx.navigateBack()
  },
  onEntryTap() {
    // 原型：各入口标注"该页面待设计"
    wx.showToast({ title: '该页面待设计', icon: 'none' })
  },
})
