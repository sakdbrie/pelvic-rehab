// 原型图：23 训练内容管理页面（医生端）
// TODO: 联调后端接口 utils/api.ts getTrainingCategories / createTrainingCategory / deleteTrainingCategory
// mock 数据（与原型脚本 P16_DATA 一致）：
// TODO: 替换为接口数据
interface TrainItem {
  name: string
  sub: string
}
interface TrainCat {
  id: string
  name: string
  items: TrainItem[]
}
const MOCK_DATA: Record<string, TrainCat[]> = {
  sport: [
    { id: 's1', name: '产后便秘', items: [
      { name: '饮水计划', sub: '图文指导 · 02:00' },
      { name: '饮食指导', sub: '图文指导 · 03:00' },
      { name: '腹部按摩', sub: '语音引导 · 05:00' },
      { name: '腹式呼吸', sub: '语音引导 · 05:00' },
      { name: '排气操', sub: '语音引导 · 05:00' },
      { name: '骨盆活动', sub: '语音引导 · 05:00' },
      { name: '腰骶放松训练', sub: '语音引导 · 05:00' },
    ]},
    { id: 's2', name: '腹直肌分离', items: [
      { name: '腰部肌群松解', sub: '语音引导 · 05:00' },
      { name: '腹式呼吸', sub: '语音引导 · 05:00' },
      { name: '基础核心激活', sub: '语音引导 · 08:00' },
      { name: '进阶核心训练', sub: '语音引导 · 08:00' },
    ]},
    { id: 's3', name: '压力性尿失禁', items: [
      { name: '臀肌激活', sub: '语音引导 · 06:00' },
      { name: '大腿内收肌激活', sub: '语音引导 · 06:00' },
      { name: '盆腹膈肌协同训练', sub: '语音引导 · 05:00' },
      { name: '控尿咳嗽反射训练', sub: '语音引导 · 05:00' },
      { name: '站姿动态稳定训练', sub: '语音引导 · 05:00' },
    ]},
    { id: 's4', name: '盆底肌高张 · 盆底疼痛', items: [
      { name: '盆底肌肌筋膜放松', sub: '语音引导 · 06:00' },
      { name: '躯干筋膜放松', sub: '语音引导 · 06:00' },
      { name: '盆底及周围肌群拉伸', sub: '语音引导 · 06:00' },
      { name: '弹振放松训练', sub: '语音引导 · 05:00' },
      { name: '脱敏舒缓训练', sub: '语音引导 · 05:00' },
    ]},
    { id: 's5', name: '盆腔脏器脱垂', items: [
      { name: '轻柔腹式呼吸', sub: '语音引导 · 05:00' },
      { name: '臀高位训练', sub: '语音引导 · 05:00' },
      { name: '凯格尔训练', sub: '语音引导 · 05:00' },
      { name: '猫式', sub: '语音引导 · 04:00' },
      { name: '盆底支撑稳定训练', sub: '语音引导 · 05:00' },
    ]},
  ],
  pelvic: [
    { id: 'p1', name: '盆底肌感知训练', items: [
      { name: '盆底肌在哪里', sub: '图文讲解 · 解剖结构' },
      { name: '基础感知', sub: '图文讲解 · 想象中断排尿' },
      { name: '镜像感知', sub: '图文讲解 · 镜下观察' },
      { name: '手指感知', sub: '图文讲解 · 内部触觉确认' },
    ]},
    { id: 'p2', name: '视频跟练', items: [
      { name: '三维腹式呼吸训练', sub: '动画视频 · 02:30' },
      { name: '快肌训练', sub: '语音视频 · 03:00' },
      { name: '3s慢肌训练', sub: '语音视频 · 03:00' },
      { name: '5s慢肌训练', sub: '语音视频 · 04:00' },
      { name: '10s慢肌训练', sub: '语音视频 · 05:00' },
      { name: '快慢肌联合训练', sub: '语音视频 · 04:00' },
      { name: '高级训练', sub: '语音视频 · 06:00' },
      { name: '游戏训练', sub: '互动视频 · 05:00' },
      { name: '控尿训练', sub: '语音视频 · 03:00' },
    ]},
  ],
}

Page({
  data: {
    tab: 'sport' as string,
    sel: { sport: 's1', pelvic: 'p1' } as Record<string, string>,
    data: MOCK_DATA as Record<string, TrainCat[]>,
    cats: [] as TrainCat[],
    cur: { id: '', name: '', items: [] as TrainItem[] },
    addModalVisible: false,
    delModalVisible: false,
    newCatName: '',
  },
  onLoad() {
    this.render()
  },
  render() {
    const { tab, sel, data } = this.data
    let cats = data[tab] || []
    if (cats.length && !cats.some((c: TrainCat) => c.id === sel[tab])) {
      this.setData({ [`sel.${tab}`]: cats[0].id })
      cats = data[tab]
    }
    const selId = this.data.sel[tab]
    const cur = cats.find((c: TrainCat) => c.id === selId) || cats[0]
    this.setData({ cats, cur })
  },
  switchTab(e: any) {
    this.setData({ tab: e.currentTarget.dataset.key })
    this.render()
  },
  switchCat(e: any) {
    this.setData({ [`sel.${this.data.tab}`]: e.currentTarget.dataset.id })
    this.render()
  },
  goEdit() {
    // TODO: 编辑/上传均跳转【24 训练内容编辑】（功能文档 23），带分类与名称参数
    wx.navigateTo({ url: '/pages/training-edit/training-edit' })
  },
  openAddModal() {
    this.setData({ addModalVisible: true, newCatName: '' })
  },
  closeAddModalByMask() {
    this.setData({ addModalVisible: false })
  },
  closeAddModal() {
    this.setData({ addModalVisible: false })
  },
  onNewCatInput(e: any) {
    this.setData({ newCatName: e.detail.value })
  },
  confirmAddModal() {
    const name = this.data.newCatName.trim()
    if (!name) {
      wx.showToast({ title: '请输入分类名称', icon: 'none' })
      return
    }
    // TODO: 联调 createTrainingCategory（功能文档 23：新增分类写入数据库）
    const tab = this.data.tab
    const id = 'cat_' + Date.now()
    this.setData({ [`data.${tab}`]: this.data.data[tab].concat([{ id, name, items: [] }]), [`sel.${tab}`]: id, addModalVisible: false })
    this.render()
  },
  openDelModal() {
    this.setData({ delModalVisible: true })
  },
  closeDelModal() {
    this.setData({ delModalVisible: false })
  },
  confirmDelModal() {
    // TODO: 联调 deleteTrainingCategory（功能文档 23：删除分类及分类下内容）
    const { tab, sel, data } = this.data
    const id = sel[tab]
    const arr = data[tab].filter((c: TrainCat) => c.id !== id)
    this.setData({ [`data.${tab}`]: arr, [`sel.${tab}`]: arr.length ? arr[0].id : '', delModalVisible: false })
    this.render()
  },
  noop() {},
})
