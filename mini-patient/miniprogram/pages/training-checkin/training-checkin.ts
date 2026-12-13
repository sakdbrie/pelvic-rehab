// 原型图：10 训练打卡（患者端）
// 行为依据：功能文档 10（训练计划展示全部训练内容；打卡记录按日期展示+日历标记；计算本月打卡天数/训练次数/连续打卡天数）
interface TrainItem { n: string; d: string; b: string }
interface TrainGroup { t: string; s: string; items: TrainItem[] }
interface TrainCat { key: string; name: string; groups: TrainGroup[] }

// TODO: 替换为接口数据 utils/api.ts getTrainingStats / getTrainingCheckins（训练计划与打卡记录）
const MOCK_CATS: TrainCat[] = [
  {
    key: 't1', name: '运动训练',
    groups: [
      { t: '产后便秘', s: '盆底蠕动弱 · 腹压异常 · 肠道动力差', items: [
        { n: '饮水计划', d: '分时段定量饮水，软化粪便', b: '训练' },
        { n: '饮食指导', d: '高纤维膳食，改善肠道动力', b: '训练' },
        { n: '腹部按摩', d: '顺时针按摩腹部，促进肠蠕动', b: '训练' },
        { n: '腹式呼吸', d: '鼻吸嘴呼 · 吸气腹部隆起，呼气收紧下腹', b: '训练' },
        { n: '排气操', d: '屈膝压腹（单侧/双侧）· 交替蹬腿', b: '训练' },
        { n: '骨盆活动', d: '坐姿/仰卧位骨盆前后倾 · 左右侧倾', b: '训练' },
        { n: '腰骶放松训练', d: '抱膝滚背 · 扭转式，缓解腰骶僵硬', b: '训练' },
      ] },
      { t: '腹直肌分离', s: '腹壁松弛 · 腹白线分离 · 核心无力', items: [
        { n: '腰部肌群松解', d: '放松腰背筋膜，缓解代偿性紧张', b: '训练' },
        { n: '腹式呼吸', d: '鼻吸嘴呼 · 激活腹壁深层肌群', b: '训练' },
        { n: '基础核心激活', d: '90-90训练 · 臀桥 · 手膝对抗 · 手膝对抗交替蹬腿 · 跪姿坐起 · 肘撑简易猫式 · 肘撑简易平板', b: '训练' },
        { n: '进阶核心训练', d: '死虫式 · 猫式 · 侧斜板 · 坐姿手膝对抗 · 四点变两点 · 站姿交替出手', b: '训练' },
      ] },
      { t: '压力性尿失禁', s: '咳嗽打喷嚏大笑漏尿 · 盆底肌力弱', items: [
        { n: '臀肌激活', d: '零基础臀桥 · 蚌式开合 · 侧卧抬腿', b: '训练' },
        { n: '大腿内收肌激活', d: '夹球静蹲 · 仰卧夹腿 · 坐姿夹球', b: '训练' },
        { n: '盆腹膈肌协同训练', d: '低强度腹横肌激活 · 建立腹压与盆底协同发力', b: '训练' },
        { n: '控尿咳嗽反射训练', d: '快吸快呼 · 慢吸紧呼，提升控尿反射', b: '训练' },
        { n: '站姿动态稳定训练', d: '站姿重心转移 · 原地踏步核心收紧维持', b: '训练' },
      ] },
      { t: '盆底肌高张 · 盆底疼痛', s: '紧张痉挛 · 压痛 · 同房痛 · 坠胀刺痛', items: [
        { n: '盆底肌肌筋膜放松', d: '腹式呼吸 + 20cm 小球松解会阴筋膜', b: '训练' },
        { n: '躯干筋膜放松', d: '泡沫轴松解腰骶 · 臀肌 · 大腿内侧', b: '训练' },
        { n: '盆底及周围肌群拉伸', d: '婴儿式 · 蝴蝶式轻柔开髋 · 穿针式 · 门门式', b: '训练' },
        { n: '弹振放松训练', d: '大号瑜伽球低频轻柔弹振，打破肌肉痉挛', b: '训练' },
        { n: '脱敏舒缓训练', d: '温和静态放松维持，降低盆底神经敏感度', b: '训练' },
      ] },
      { t: '盆腔脏器脱垂', s: '阴道前/后壁膨出 · 子宫轻度脱垂 · 盆底支撑力不足', items: [
        { n: '轻柔腹式呼吸', d: '仰卧位 · 呼气轻柔上提盆底，吸气缓慢放松', b: '训练' },
        { n: '臀高位训练', d: '臀高位臀桥，借助体位助盆腔脏器回纳', b: '训练' },
        { n: '凯格尔训练', d: '慢收缩 · 慢放松，精准激活盆底慢肌纤维', b: '训练' },
        { n: '猫式', d: '肘部支撑猫牛式，调节躯干压力，减少向下传导', b: '训练' },
        { n: '盆底支撑稳定训练', d: '仰卧静态收紧维持 → 坐位 / 站位凯格尔', b: '训练' },
      ] },
    ],
  },
  {
    key: 't2', name: '盆底康复',
    groups: [
      { t: '盆底肌感知训练', s: '图文讲解 · 找到盆底肌并感受收缩', items: [
        { n: '盆底肌在哪里', d: '骨盆底的"吊床"结构 · 前至耻骨、后至尾骨、两侧连接坐骨', b: '查看' },
        { n: '基础感知', d: '想象中断排尿，感受向内向上收紧的力量（勿在真实排尿时练习）', b: '查看' },
        { n: '镜像感知', d: '半卧或坐椅子边缘，镜下观察阴道口、肛门与会阴中心腱聚拢上提', b: '查看' },
        { n: '手指感知', d: '清洁食指或中指轻入阴道约 2 指节，感受"夹紧"与"上抬"', b: '查看' },
      ] },
      { t: '视频跟练', s: '动画 / 语音视频 · 按需选择训练时长', items: [
        { n: '三维腹式呼吸训练', d: '动画视频', b: '训练' },
        { n: '快肌训练', d: '语音视频', b: '训练' },
        { n: '3s 慢肌训练', d: '语音视频', b: '训练' },
        { n: '5s 慢肌训练', d: '语音视频', b: '训练' },
        { n: '10s 慢肌训练', d: '语音视频', b: '训练' },
        { n: '快慢肌联合训练', d: '语音视频', b: '训练' },
        { n: '高级训练', d: '语音视频', b: '训练' },
        { n: '游戏训练', d: '语音视频', b: '训练' },
        { n: '控尿训练', d: '语音视频', b: '训练' },
      ] },
    ],
  },
]

// 打卡记录 mock：2026-09 有标记的日期 + 当日记录
const CHECKIN_DAYS = ['2026-09-01', '2026-09-03', '2026-09-07', '2026-09-12', '2026-09-15', '2026-09-18', '2026-09-21', '2026-09-25', '2026-09-28', '2026-09-30']

interface DayCell { day: number; key: string; on: boolean; checked: boolean }

Page({
  data: {
    tab: 'plan', // plan=训练计划 log=打卡记录
    activeCat: 't1',
    cats: MOCK_CATS as (TrainCat & { groups: (TrainGroup & { open: boolean })[] })[],
    currentCat: {} as (TrainCat & { groups: (TrainGroup & { open: boolean })[] }),
    // 打卡记录
    statDays: 10,
    statCount: 14,
    statStreak: 3,
    calTitle: '2026年9月',
    calYear: 2026,
    calMonth: 9,
    calDays: [] as DayCell[],
    selectedDate: '2026-09-30',
    dayTitle: '2026-09-30 打卡记录',
    dayRows: [
      { n: '凯格尔训练', s: '10分钟 · 完成度 100%' },
      { n: '腹式呼吸', s: '5分钟 · 完成度 100%' },
    ],
    dayEmpty: false,
  },
  onLoad() {
    this.setData({ currentCat: this.data.cats[0] })
    this.buildCalendar(2026, 9)
  },
  switchTab(e: any) {
    this.setData({ tab: e.currentTarget.dataset.tab as string })
  },
  switchCat(e: any) {
    const key = e.currentTarget.dataset.key as string
    const currentCat = this.data.cats.find((c) => c.key === key)
    this.setData({ activeCat: key, currentCat: currentCat || this.data.cats[0] })
  },
  toggleGroup(e: any) {
    const idx = e.currentTarget.dataset.idx as number
    const currentCat = this.data.currentCat
    currentCat.groups[idx].open = !currentCat.groups[idx].open
    this.setData({ currentCat })
  },
  onItemTap(e: any) {
    const { n, d } = e.currentTarget.dataset
    // TODO: 训练内容页（11）内容待设计；进入后按 mock 内容展示，见 training-content 页
    wx.navigateTo({ url: `/pages/training-content/training-content?name=${encodeURIComponent(n)}&desc=${encodeURIComponent(d)}` })
  },
  buildCalendar(year: number, month: number) {
    const first = new Date(year, month - 1, 1)
    const startWeekday = first.getDay() === 0 ? 6 : first.getDay() - 1 // 周一为一周开始
    const daysInMonth = new Date(year, month, 0).getDate()
    const calDays: DayCell[] = []
    for (let i = 0; i < startWeekday; i++) calDays.push({ day: 0, key: `pad${i}`, on: false, checked: false })
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      calDays.push({ day: d, key, on: key === this.data.selectedDate, checked: CHECKIN_DAYS.indexOf(key) >= 0 })
    }
    this.setData({ calDays, calTitle: `${year}年${month}月`, calYear: year, calMonth: month })
  },
  calNav(e: any) {
    const dir = e.currentTarget.dataset.dir as number
    let { calYear, calMonth } = this.data
    calMonth += dir
    if (calMonth < 1) { calMonth = 12; calYear-- }
    if (calMonth > 12) { calMonth = 1; calYear++ }
    this.buildCalendar(calYear, calMonth)
  },
  onPickDay(e: any) {
    const key = e.currentTarget.dataset.key as string
    if (!key || key.indexOf('pad') === 0) return
    const calDays = this.data.calDays.map((c) => ({ ...c, on: c.key === key }))
    const checked = CHECKIN_DAYS.indexOf(key) >= 0
    this.setData({
      calDays,
      selectedDate: key,
      dayTitle: `${key} 打卡记录`,
      dayRows: checked ? [{ n: '凯格尔训练', s: '10分钟 · 完成度 100%' }] : [],
      dayEmpty: !checked,
    })
  },
})
