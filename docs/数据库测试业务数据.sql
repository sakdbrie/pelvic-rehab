-- =====================================================================
-- 盆底康复管理平台 小程序测试业务数据（量表 / 训练 / 预约项目 / 预警规则）
-- 可重复执行：关键行均按唯一键做了存在性判断，不会产生重复数据。
-- 前置：已执行 数据库建表语句.sql + 数据库种子数据.sql + 管理员/医生/患者账号脚本
-- =====================================================================

USE `pelvic_rehab`;

-- ---------- 1. 量表（16 个，与原型 07 页清单一致；GAD-7 附完整题目与选项） ----------

INSERT INTO `questionnaire` (`量表编码`, `量表名称`, `量表说明`, `状态`, `发布时间`, `创建人账号ID`, `逻辑删除`)
SELECT * FROM (
  SELECT 'S0001' AS c, '9个条目的患者健康问卷PHQ-9' AS n, NULL AS d, '已发布' AS st, NOW() AS t, 1 AS a, 0 AS dl UNION ALL
  SELECT 'S0002', 'FSFI 女性性功能指数', NULL, '已发布', NOW(), 1, 0 UNION ALL
  SELECT 'S0003', 'SAS、SDS焦虑抑郁自评量表', NULL, '已发布', NOW(), 1, 0 UNION ALL
  SELECT 'S0004', 'Wexner 便秘评分', NULL, '已发布', NOW(), 1, 0 UNION ALL
  SELECT 'S0005', 'Wexner大便失禁严重程度', NULL, '已发布', NOW(), 1, 0 UNION ALL
  SELECT 'S0006', '爱丁堡产后抑郁量表EPDS', NULL, '已发布', NOW(), 1, 0 UNION ALL
  SELECT 'S0007', '膀胱过度活动症评分 (OABSS) 问卷表', NULL, '已发布', NOW(), 1, 0 UNION ALL
  SELECT 'S0008', '广泛性焦虑障碍量表GAD7', '根据过去两周的困扰频率选择', '已发布', NOW(), 1, 0 UNION ALL
  SELECT 'S0009', '国际勃起功能指数（IIEF-5）调查问卷', NULL, '已发布', NOW(), 1, 0 UNION ALL
  SELECT 'S0010', '国际尿失禁咨询委员会尿失禁问卷表简表ICIQ-SF', NULL, '已发布', NOW(), 1, 0 UNION ALL
  SELECT 'S0011', '国际前列腺症状评分表（IPSS）', NULL, '已发布', NOW(), 1, 0 UNION ALL
  SELECT 'S0012', '尿失禁生活质量问卷IQOL', NULL, '已发布', NOW(), 1, 0 UNION ALL
  SELECT 'S0013', '盆底功能障碍问卷简表PFDI-20', NULL, '已发布', NOW(), 1, 0 UNION ALL
  SELECT 'S0014', '盆底障碍影响简易问卷（PFIQ-7）', NULL, '已发布', NOW(), 1, 0 UNION ALL
  SELECT 'S0015', '盆腔脏器脱垂、尿失禁性功能问卷(PISQ-12)', NULL, '已发布', NOW(), 1, 0 UNION ALL
  SELECT 'S0016', '匹兹堡睡眠质量指数PSQI', NULL, '已发布', NOW(), 1, 0
) x WHERE NOT EXISTS (SELECT 1 FROM questionnaire q WHERE q.量表编码 = x.c);

-- GAD-7 题目与选项（每题 4 个选项，分值 0/1/2/3）
INSERT INTO `questionnaire_question` (`量表ID`, `题号`, `题目内容`, `题型`, `是否必答`, `是否反向计分`, `排序号`, `逻辑删除`)
SELECT q.量表ID, v.题号, v.题目内容, '单选', 1, 0, v.排序号, 0
FROM questionnaire q
JOIN (
  SELECT 'S0008' AS 编码, '1' AS 题号, '感到紧张、焦虑或不安' AS 题目内容, 1 AS 排序号 UNION ALL
  SELECT 'S0008', '2', '难以停止或控制担忧', 2 UNION ALL
  SELECT 'S0008', '3', '对很多事情感到过度担忧', 3 UNION ALL
  SELECT 'S0008', '4', '难以放松', 4 UNION ALL
  SELECT 'S0008', '5', '因不安而无法静坐', 5 UNION ALL
  SELECT 'S0008', '6', '变得容易烦躁', 6 UNION ALL
  SELECT 'S0008', '7', '感到害怕，好像会发生可怕的事情', 7
) v ON q.量表编码 = v.编码
WHERE NOT EXISTS (SELECT 1 FROM questionnaire_question qq WHERE qq.量表ID = q.量表ID AND qq.题号 = v.题号);

INSERT INTO `questionnaire_option` (`题目ID`, `选项文字`, `选项分值`, `排序号`, `逻辑删除`)
SELECT qq.题目ID, v.选项文字, v.选项分值, v.排序号, 0
FROM questionnaire_question qq
JOIN questionnaire q ON q.量表ID = qq.量表ID AND q.量表编码 = 'S0008'
JOIN (
  SELECT '完全没有' AS 选项文字, 0 AS 选项分值, 1 AS 排序号 UNION ALL
  SELECT '有几天', 1, 2 UNION ALL
  SELECT '超过一半的日子', 2, 3 UNION ALL
  SELECT '几乎每天', 3, 4
) v
WHERE NOT EXISTS (SELECT 1 FROM questionnaire_option qo WHERE qo.题目ID = qq.题目ID AND qo.选项文字 = v.选项文字);

-- ---------- 2. 训练分类与内容（与原型 10/23 页清单一致） ----------

INSERT INTO `training_category` (`分类名称`, `训练模块`, `排序号`)
SELECT * FROM (
  SELECT '产后便秘' AS n, '运动训练' AS m, 1 AS s UNION ALL
  SELECT '腹直肌分离', '运动训练', 2 UNION ALL
  SELECT '压力性尿失禁', '运动训练', 3 UNION ALL
  SELECT '盆底肌高张 · 盆底疼痛', '运动训练', 4 UNION ALL
  SELECT '盆腔脏器脱垂', '运动训练', 5 UNION ALL
  SELECT '盆底肌感知训练', '盆底训练', 1 UNION ALL
  SELECT '视频跟练', '盆底训练', 2
) x WHERE NOT EXISTS (SELECT 1 FROM training_category tc WHERE tc.分类名称 = x.n AND tc.训练模块 = x.m);

INSERT INTO `training_content` (`分类ID`, `内容名称`, `内容形式`, `内容说明`, `内容地址`, `时长秒`, `排序号`, `是否发布`, `创建医生ID`)
SELECT tc.分类ID, v.名称, v.形式, v.说明, '', v.时长秒, v.排序号, 1, 2
FROM training_category tc
JOIN (
  SELECT '产后便秘' AS 分类, '饮水计划' AS 名称, '文本' AS 形式, '分时段定量饮水，软化粪便' AS 说明, 120 AS 时长秒, 1 AS 排序号 UNION ALL
  SELECT '产后便秘', '腹部按摩', '音频', '顺时针按摩腹部，促进肠蠕动', 300, 2 UNION ALL
  SELECT '产后便秘', '腹式呼吸', '音频', '鼻吸嘴呼 · 吸气腹部隆起，呼气收紧下腹', 300, 3 UNION ALL
  SELECT '腹直肌分离', '腹式呼吸', '音频', '鼻吸嘴呼 · 激活腹壁深层肌群', 300, 1 UNION ALL
  SELECT '腹直肌分离', '基础核心激活', '音频', '90-90训练 · 臀桥 · 手膝对抗', 480, 2 UNION ALL
  SELECT '压力性尿失禁', '臀肌激活', '音频', '零基础臀桥 · 蚌式开合 · 侧卧抬腿', 360, 1 UNION ALL
  SELECT '压力性尿失禁', '控尿咳嗽反射训练', '音频', '快吸快呼 · 慢吸紧呼，提升控尿反射', 300, 2 UNION ALL
  SELECT '盆底肌高张 · 盆底疼痛', '盆底肌肌筋膜放松', '音频', '腹式呼吸 + 20cm 小球松解会阴筋膜', 360, 1 UNION ALL
  SELECT '盆腔脏器脱垂', '凯格尔训练', '音频', '慢收缩 · 慢放松，精准激活盆底慢肌纤维', 300, 1 UNION ALL
  SELECT '盆底肌感知训练', '盆底肌在哪里', '文本', '骨盆底的"吊床"结构 · 前至耻骨、后至尾骨、两侧连接坐骨', NULL, 1 UNION ALL
  SELECT '视频跟练', '三维腹式呼吸训练', '视频', '跟随动画引导建立三维呼吸模式', 150, 1 UNION ALL
  SELECT '视频跟练', '快肌训练', '视频', '快速收缩快速放松', 180, 2
) v ON tc.分类名称 = v.分类 AND tc.训练模块 IN ('运动训练','盆底训练')
WHERE NOT EXISTS (SELECT 1 FROM training_content t2 WHERE t2.分类ID = tc.分类ID AND t2.内容名称 = v.名称);

-- ---------- 3. 预约项目分类与项目（与原型 12/30 页清单一致） ----------

INSERT INTO `treatment_item_category` (`分类名称`, `排序号`, `是否启用`)
SELECT * FROM (
  SELECT '盆底治疗' AS n, 1 AS s, 1 AS e UNION ALL
  SELECT '运动康复', 2, 1 UNION ALL
  SELECT '理疗项目', 3, 1 UNION ALL
  SELECT '评估项目', 4, 1
) x WHERE NOT EXISTS (SELECT 1 FROM treatment_item_category tc WHERE tc.分类名称 = x.n);

INSERT INTO `treatment_item` (`分类ID`, `项目名称`, `项目分类`, `治疗时长分钟`, `预约方式`, `同时预约人数上限`, `是否启用`)
SELECT tc.分类ID, v.名称, tc.分类名称, v.时长, '单独预约', 1, 1
FROM treatment_item_category tc
JOIN (
  SELECT '盆底治疗' AS 分类, '盆底肌筋膜手法' AS 名称, 20 AS 时长 UNION ALL
  SELECT '盆底治疗', '盆底生物反馈治疗', 20 UNION ALL
  SELECT '盆底治疗', '盆底磁刺激治疗', 20 UNION ALL
  SELECT '运动康复', '产后运动康复', 40 UNION ALL
  SELECT '运动康复', '体态调整运动康复', 40 UNION ALL
  SELECT '运动康复', '运动康复团课', 40 UNION ALL
  SELECT '理疗项目', '中频电疗', 20 UNION ALL
  SELECT '理疗项目', '针灸治疗', 25 UNION ALL
  SELECT '理疗项目', '超声治疗', 10 UNION ALL
  SELECT '理疗项目', '中药熏洗', 20 UNION ALL
  SELECT '理疗项目', '超短波', 20 UNION ALL
  SELECT '评估项目', '盆底功能评估（手测）', 15 UNION ALL
  SELECT '评估项目', '盆底表面肌电评估', 20
) v ON tc.分类名称 = v.分类
WHERE NOT EXISTS (SELECT 1 FROM treatment_item ti WHERE ti.分类ID = tc.分类ID AND ti.项目名称 = v.名称);

-- ---------- 4. 预警规则（3 条，用于异常标红与预警闭环测试） ----------

INSERT INTO `alert_rule` (`规则名称`, `指标类型`, `比较条件`, `阈值`, `统计窗口分钟`, `预警级别`, `是否启用`)
SELECT * FROM (
  SELECT '饮水量超标' AS n, '饮水量' AS m, '>=' AS c, 300 AS t, 0 AS w, '提示' AS lv, 1 AS en UNION ALL
  SELECT '单次排尿量过少', '单次排尿量', '<', 100, 0, '提示', 1 UNION ALL
  SELECT '导尿量过大', '导尿量', '>', 400, 0, '警告', 1
) x WHERE NOT EXISTS (SELECT 1 FROM alert_rule ar WHERE ar.规则名称 = x.n);
