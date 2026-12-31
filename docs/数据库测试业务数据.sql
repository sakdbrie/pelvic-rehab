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

-- ---------- 2. 训练分类与内容（跟练视频映射：盆底训练 7 类 9 视频 + 运动训练 5 类 7 视频） ----------
-- 视频文件：腾讯云 COS 桶 pelvic-rehab-video-1434396907（ap-guangzhou）/video/（2026-12-24 切换）；
-- 更换存储只需 UPDATE training_content.内容地址，不动表结构与代码。

INSERT INTO `training_category` (`分类ID`, `分类名称`, `训练模块`, `排序号`)
SELECT * FROM (
  SELECT 101 AS id, '产后便秘' AS n, '运动训练' AS m, 1 AS s UNION ALL
  SELECT 102, '腹直肌分离', '运动训练', 2 UNION ALL
  SELECT 103, '压力性尿失禁', '运动训练', 3 UNION ALL
  SELECT 104, '盆底肌高张 · 盆底疼痛', '运动训练', 4 UNION ALL
  SELECT 105, '盆腔脏器脱垂', '运动训练', 5 UNION ALL
  SELECT 111, '三维腹式呼吸训练', '盆底训练', 1 UNION ALL
  SELECT 112, '快肌训练', '盆底训练', 2 UNION ALL
  SELECT 113, '3s慢肌训练', '盆底训练', 3 UNION ALL
  SELECT 114, '5s慢肌训练', '盆底训练', 4 UNION ALL
  SELECT 115, '10s慢肌训练', '盆底训练', 5 UNION ALL
  SELECT 116, '快慢肌联合训练', '盆底训练', 6 UNION ALL
  SELECT 117, '控尿训练', '盆底训练', 7
) x WHERE NOT EXISTS (SELECT 1 FROM training_category tc WHERE tc.分类ID = x.id);

-- 内容ID = 1000 + 视频文件编号（1001↔1.mp4 … 1016↔16.mp4）
INSERT INTO `training_content` (`内容ID`, `分类ID`, `内容名称`, `内容形式`, `内容说明`, `内容地址`, `时长秒`, `排序号`, `是否发布`, `创建医生ID`)
SELECT * FROM (
  SELECT 1001 AS id, 116 AS cid, '快慢肌混合训练' AS n, '视频' AS f, '课程阶梯7：快慢肌混合训练' AS d, 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/1.mp4' AS u, 907 AS sec, 1 AS so, 1 AS pub, 2 AS doc UNION ALL
  SELECT 1002, 114, '5s慢肌基础训练', '视频', '课程阶梯3：5s慢肌基础训练', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/2.mp4', 915, 1, 1, 2 UNION ALL
  SELECT 1003, 111, '腹式呼吸放松（动画）', '视频', '跟随动画引导做腹式呼吸放松训练', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/3.mp4', 908, 1, 1, 2 UNION ALL
  SELECT 1004, 115, '10s慢肌提升训练', '视频', '课程阶梯5：10s慢肌提升训练', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/4.mp4', 914, 1, 1, 2 UNION ALL
  SELECT 1005, 113, '3s慢肌强化训练', '视频', '课程阶梯2：3s慢肌强化训练', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/5.mp4', 923, 2, 1, 2 UNION ALL
  SELECT 1006, 114, '5s慢肌强化训练', '视频', '课程阶梯4：5s慢肌强化训练', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/6.mp4', 917, 2, 1, 2 UNION ALL
  SELECT 1007, 117, '控尿反射训练', '视频', '情景训练：控尿反射训练', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/7.mp4', 910, 1, 1, 2 UNION ALL
  SELECT 1008, 113, '3s慢肌基础训练', '视频', '课程阶梯1：3s慢肌基础训练', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/8.mp4', 924, 1, 1, 2 UNION ALL
  SELECT 1009, 112, '快肌训练', '视频', '课程阶梯6：快肌训练（快速收缩、快速放松）', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/9.mp4', 915, 1, 1, 2 UNION ALL
  SELECT 1010, 111, '三维呼吸感统训练', '视频', '保姆级三维呼吸教程：上下径、左右径、前后径三维扩张训练', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/10.mp4', 158, 2, 1, 2 UNION ALL
  SELECT 1011, 102, '腹直肌分离跟练（进阶）', '视频', '死虫式退阶 · 死虫式手膝对抗 · 四点支撑膝离地 · 肘膝位侧支撑', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/11.mp4', 642, 2, 1, 2 UNION ALL
  SELECT 1012, 102, '腹直肌分离跟练（初级）', '视频', '9090呼吸训练 · 单腿抬起 · 手膝对抗 · 死虫预备式', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/12.mp4', 623, 1, 1, 2 UNION ALL
  SELECT 1013, 104, '盆底肌高张跟练', '视频', '盆底肌筋膜球放松 · 泡沫轴内收肌/臀肌松解 · 鸽子式/髂腰肌拉伸 · 快乐婴儿式 · 鳄鱼式呼吸', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/13.mp4', 517, 1, 1, 2 UNION ALL
  SELECT 1014, 101, '产后便秘跟练', '视频', '腹部按摩 · 骨盆活动 · 腹式呼吸 · 腰骶松动 · 放松盆底肌', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/14.mp4', 711, 1, 1, 2 UNION ALL
  SELECT 1015, 105, '盆腔脏器脱垂跟练', '视频', '胸腹式联合呼吸 + 凯格尔运动 · 四支撑配合凯格尔运动', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/15.mp4', 330, 1, 1, 2 UNION ALL
  SELECT 1016, 103, '压力性尿失禁跟练', '视频', '9090体位下盆底肌激活 · 夹球臀桥 · 爆破音练习（K、P）', 'https://pelvic-rehab-video-1434396907.cos.ap-guangzhou.myqcloud.com/video/16.mp4', 458, 1, 1, 2
) v WHERE NOT EXISTS (SELECT 1 FROM training_content t2 WHERE t2.内容ID = v.id);

-- ---------- 3. 预约项目分类与项目（与原型 12/30 页清单一致） ----------

-- 分类种子：已存在则同步排序号/启用状态（避免旧库「盆底治疗」停留在旧排序号）
INSERT INTO `treatment_item_category` (`分类名称`, `排序号`, `是否启用`)
SELECT * FROM (
  SELECT '盆底治疗' AS n, 1 AS s, 1 AS e UNION ALL
  SELECT '运动康复', 2, 1 UNION ALL
  SELECT '理疗项目', 3, 1 UNION ALL
  SELECT '评估项目', 4, 1
) x
ON DUPLICATE KEY UPDATE `排序号` = VALUES(`排序号`), `是否启用` = VALUES(`是否启用`);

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

-- 项目分类冗余列同步（随分类ID维护）
UPDATE `treatment_item` ti
JOIN `treatment_item_category` tc ON tc.分类ID = ti.分类ID
SET ti.项目分类 = tc.分类名称
WHERE ti.项目分类 IS NULL OR ti.项目分类 <> tc.分类名称;

-- 项目说明及适应症（来源 meeting-materials/预约/康复治疗项目预约清单.xlsx；可重复执行回填既有行）
UPDATE `treatment_item` ti
JOIN (
  SELECT '盆底肌筋膜手法' AS 名称, '主要针对产后盆底肌高张、疼痛及盆腔器官脱垂等问题，通过专业手法松解盆底肌筋膜、改善局部血液循环、缓解肌肉高张状态，从而恢复盆底肌正常张力与功能，适用于产后盆底康复、慢性盆腔疼痛等盆底功能障碍人群。' AS 说明 UNION ALL
  SELECT '盆底生物反馈治疗', '通过生物反馈技术指导患者正确进行盆底肌收缩训练，用于盆底肌肉功能障碍、尿失禁、盆腔脏器脱垂等盆底功能障碍性疾病及产后康复。' UNION ALL
  SELECT '盆底磁刺激治疗', '通过磁刺激调节盆底神经肌肉功能，适用于尿失禁、盆底痛等' UNION ALL
  SELECT '产后运动康复', '在专业指导下进行凯格尔运动、腹式呼吸等个体化盆底康复，并针对核心肌群和盆底协同肌进行系统训练，同时改善产后盆底功能、腹直肌分离及其他体态问题。' UNION ALL
  SELECT '体态调整运动康复', '主要针对青少年脊柱侧弯及成人高低肩、骨盆前倾等不良体态，通过专业运动康复评估与矫正训练，改善脊柱侧弯、纠正体态问题、改善肌肉失衡，缓解疼痛，帮助恢复良好身体姿势。' UNION ALL
  SELECT '运动康复团课', '每节课聚焦一个具体问题，进行针对性运动康复训练。课程主题包括：核心训练、肩背训练、臀腿训练、产后盆底感知与激活、呼吸模式重建、骨盆调整等。' UNION ALL
  SELECT '中频电疗', '镇痛、促进血液循环、放松肌肉，用于盆底痛、腰背痛等' UNION ALL
  SELECT '针灸治疗', '中医针灸调节脏腑功能，改善尿失禁、盆底痛等症状' UNION ALL
  SELECT '超声治疗', '超声波改善局部血液循环、促进组织修复、淡化疤痕' UNION ALL
  SELECT '中药熏洗', '温经散寒、调理气血，促进血液循环，适合虚寒型盆底功能障碍' UNION ALL
  SELECT '超短波', '消炎镇痛、适合耻骨疼，骶髂关节紊乱、盆腔炎等' UNION ALL
  SELECT '盆底功能评估（手测）', '医生通过指检评估盆底肌肌力、耐力、协调性等' UNION ALL
  SELECT '盆底表面肌电评估', '通过电极采集盆底肌电信号，客观评估盆底肌肌力、耐力、协调性及疲劳度，适用于产后盆底功能筛查、盆底功能障碍诊断及个体化康复方案制定。'
) v ON ti.项目名称 = v.名称
SET ti.项目说明及适应症 = v.说明;

-- ---------- 4. 预警规则（导尿规则以 meeting-materials/消息/间歇导尿预警值.doc 为准；
--    饮水量/单次排尿量等无源文档依据的测试规则已删除，业务确认阈值后再补） ----------

-- 清理无源文档依据的测试规则（逐层删依赖：notification → alert → alert_rule；可重复执行）
DELETE FROM notification WHERE 预警ID IN (SELECT 预警ID FROM alert WHERE 预警规则ID IN (SELECT 预警规则ID FROM alert_rule WHERE 规则名称 IN ('饮水量超标测试','饮水量超标','单次排尿量过少')));
DELETE FROM alert WHERE 预警规则ID IN (SELECT 预警规则ID FROM alert_rule WHERE 规则名称 IN ('饮水量超标测试','饮水量超标','单次排尿量过少'));
DELETE FROM alert_rule WHERE 规则名称 IN ('饮水量超标测试','饮水量超标','单次排尿量过少');

INSERT INTO `alert_rule` (`规则名称`, `指标类型`, `比较条件`, `阈值`, `统计窗口分钟`, `预警级别`, `是否启用`)
SELECT * FROM (
  SELECT '导尿量过大' AS n, '导尿量' AS m, '>' AS c, 500 AS t, 0 AS w, '高危' AS lv, 1 AS en
) x WHERE NOT EXISTS (SELECT 1 FROM alert_rule ar WHERE ar.规则名称 = x.n);

-- 导尿时间超时预警（doc 表格口径：<100且>300→4h；>100且<300→6h；>200且<200→8h；档位重叠取更短间隔）
-- 超时扫描型规则（超时小时非空）：由 pelvic-job 导尿超时扫描任务评估，不在记录写入时触发

INSERT INTO `alert_rule` (`规则名称`, `指标类型`, `比较条件`, `阈值`, `统计窗口分钟`, `预警级别`, `是否启用`,
                          `指标类型2`, `比较条件2`, `阈值2`, `超时小时`)
SELECT * FROM (
  SELECT '导尿间隔超时（低排高残）' AS n, '单次排尿量' AS m, '<' AS c, 100 AS t, 0 AS w, '警告' AS lv, 1 AS en,
         '残余尿量' AS m2, '>' AS c2, 300 AS t2, 4 AS hh UNION ALL
  SELECT '导尿间隔超时（中档）', '单次排尿量', '>', 100, 0, '警告', 1,
         '残余尿量', '<', 300, 6 UNION ALL
  SELECT '导尿间隔超时（高排低残）', '单次排尿量', '>', 200, 0, '警告', 1,
         '残余尿量', '<', 200, 8
) x WHERE NOT EXISTS (SELECT 1 FROM alert_rule ar WHERE ar.规则名称 = x.n);

-- 已存在历史库时同步导尿量过大阈值（doc：>500 高危；旧种子为 >400 警告）
UPDATE `alert_rule` SET `阈值` = 500, `预警级别` = '高危' WHERE `规则名称` = '导尿量过大';
-- 三条导尿间隔超时预警级别统一为 警告（doc 未分级，原高排低残误标“提示”）
UPDATE `alert_rule` SET `预警级别` = '警告' WHERE `规则名称` = '导尿间隔超时（高排低残）';

-- ---------- 5. 患者填写记录与训练打卡（可重复执行；用于 07/08/09/10/11/20 页测试数据） ----------
-- 前置：数据库测试账号.sql（王丽=患者ID3、张伟=患者ID4）+ 本脚本第 1~2 节（GAD-7 题目与训练内容）

-- 5.1 GAD-7 填写记录：王丽 2 条已提交（12-14 / 12-15）+ 1 条未完成草稿；张伟 1 条已提交（12-13）

INSERT INTO `questionnaire_submission` (`患者ID`, `量表ID`, `填写时间`, `填写状态`, `总分`, `提交时间`)
SELECT p.患者ID, q.量表ID, t.填写时间, t.状态, t.总分, t.提交时间
FROM patient p
JOIN questionnaire q ON q.量表编码 = 'S0008'
JOIN (
  SELECT 3 AS 患者ID, '2026-12-14 20:10:00' AS 填写时间, '已提交' AS 状态, 9.00 AS 总分, '2026-12-14 20:14:00' AS 提交时间 UNION ALL
  SELECT 3, '2026-12-15 21:00:00', '已提交', 4.00, '2026-12-15 21:05:00' UNION ALL
  SELECT 3, '2026-12-16 09:30:00', '未完成', NULL, NULL UNION ALL
  SELECT 4, '2026-12-13 18:40:00', '已提交', 6.00, '2026-12-13 18:45:00'
) t ON p.患者ID = t.患者ID
WHERE NOT EXISTS (
  SELECT 1 FROM questionnaire_submission s
  WHERE s.患者ID = p.患者ID AND s.量表ID = q.量表ID AND s.填写时间 = t.填写时间
);

-- 5.2 答案与所选选项（已提交：7 题全答，各题得分之和 = 提交总分；草稿：答 4 题）

INSERT INTO `questionnaire_answer` (`填写记录ID`, `题目ID`, `得分`, `文本或数值答案`)
SELECT s.填写记录ID, qq.题目ID, a.得分, a.选项文字
FROM questionnaire_submission s
JOIN questionnaire_question qq ON qq.量表ID = s.量表ID
JOIN (
  -- 王丽 12-14 已提交，总分 9（2+1+1+1+2+1+1）
  SELECT 3 AS 患者ID, '2026-12-14 20:10:00' AS 填写时间, '1' AS 题号, 2 AS 得分, '超过一半的日子' AS 选项文字 UNION ALL
  SELECT 3, '2026-12-14 20:10:00', '2', 1, '有几天' UNION ALL
  SELECT 3, '2026-12-14 20:10:00', '3', 1, '有几天' UNION ALL
  SELECT 3, '2026-12-14 20:10:00', '4', 1, '有几天' UNION ALL
  SELECT 3, '2026-12-14 20:10:00', '5', 2, '超过一半的日子' UNION ALL
  SELECT 3, '2026-12-14 20:10:00', '6', 1, '有几天' UNION ALL
  SELECT 3, '2026-12-14 20:10:00', '7', 1, '有几天' UNION ALL
  -- 王丽 12-15 已提交，总分 4（1+0+1+0+1+1+0）
  SELECT 3, '2026-12-15 21:00:00', '1', 1, '有几天' UNION ALL
  SELECT 3, '2026-12-15 21:00:00', '2', 0, '完全没有' UNION ALL
  SELECT 3, '2026-12-15 21:00:00', '3', 1, '有几天' UNION ALL
  SELECT 3, '2026-12-15 21:00:00', '4', 0, '完全没有' UNION ALL
  SELECT 3, '2026-12-15 21:00:00', '5', 1, '有几天' UNION ALL
  SELECT 3, '2026-12-15 21:00:00', '6', 1, '有几天' UNION ALL
  SELECT 3, '2026-12-15 21:00:00', '7', 0, '完全没有' UNION ALL
  -- 张伟 12-13 已提交，总分 6（1+0+1+1+1+1+1）
  SELECT 4, '2026-12-13 18:40:00', '1', 1, '有几天' UNION ALL
  SELECT 4, '2026-12-13 18:40:00', '2', 0, '完全没有' UNION ALL
  SELECT 4, '2026-12-13 18:40:00', '3', 1, '有几天' UNION ALL
  SELECT 4, '2026-12-13 18:40:00', '4', 1, '有几天' UNION ALL
  SELECT 4, '2026-12-13 18:40:00', '5', 1, '有几天' UNION ALL
  SELECT 4, '2026-12-13 18:40:00', '6', 1, '有几天' UNION ALL
  SELECT 4, '2026-12-13 18:40:00', '7', 1, '有几天' UNION ALL
  -- 王丽 12-16 未完成草稿（答 4 题，供 20 草稿箱展示）
  SELECT 3, '2026-12-16 09:30:00', '1', 1, '有几天' UNION ALL
  SELECT 3, '2026-12-16 09:30:00', '2', 0, '完全没有' UNION ALL
  SELECT 3, '2026-12-16 09:30:00', '3', 2, '超过一半的日子' UNION ALL
  SELECT 3, '2026-12-16 09:30:00', '4', 1, '有几天'
) a ON s.患者ID = a.患者ID AND s.填写时间 = a.填写时间 AND qq.题号 = a.题号
WHERE s.量表ID = (SELECT 量表ID FROM questionnaire WHERE 量表编码 = 'S0008')
  AND NOT EXISTS (SELECT 1 FROM questionnaire_answer x WHERE x.填写记录ID = s.填写记录ID AND x.题目ID = qq.题目ID);

INSERT INTO `answer_option` (`答案ID`, `选项ID`)
SELECT a.答案ID, o.选项ID
FROM questionnaire_answer a
JOIN questionnaire_option o ON o.题目ID = a.题目ID AND o.选项文字 = a.文本或数值答案
WHERE NOT EXISTS (SELECT 1 FROM answer_option x WHERE x.答案ID = a.答案ID);

-- 5.3 训练打卡：王丽 12-10~12-15 每天 1 条已完成（连续 6 天）+ 今天 1 条进行中；张伟 2 条已完成

INSERT INTO `training_checkin` (`患者ID`, `内容ID`, `开始播放时间`, `完成时间`, `播放进度百分比`, `打卡状态`)
SELECT t.患者ID, tc.内容ID, t.开始, t.完成, t.进度, t.状态
FROM training_content tc
JOIN (
  SELECT 3 AS 患者ID, '盆腔脏器脱垂跟练' AS 内容名, '2026-12-10 08:00:00' AS 开始, '2026-12-10 08:05:00' AS 完成, 100.00 AS 进度, '已完成' AS 状态 UNION ALL
  SELECT 3, '盆腔脏器脱垂跟练', '2026-12-11 08:00:00', '2026-12-11 08:05:00', 100.00, '已完成' UNION ALL
  SELECT 3, '压力性尿失禁跟练', '2026-12-12 19:30:00', '2026-12-12 19:36:00', 100.00, '已完成' UNION ALL
  SELECT 3, '压力性尿失禁跟练', '2026-12-13 19:30:00', '2026-12-13 19:36:00', 100.00, '已完成' UNION ALL
  SELECT 3, '腹式呼吸放松（动画）', '2026-12-14 07:50:00', '2026-12-14 07:55:00', 100.00, '已完成' UNION ALL
  SELECT 3, '腹式呼吸放松（动画）', '2026-12-15 07:50:00', '2026-12-15 07:55:00', 100.00, '已完成' UNION ALL
  SELECT 3, '三维呼吸感统训练', '2026-12-16 10:00:00', NULL, 40.00, '进行中' UNION ALL
  SELECT 4, '控尿反射训练', '2026-12-12 09:00:00', '2026-12-12 09:05:00', 100.00, '已完成' UNION ALL
  SELECT 4, '盆底肌高张跟练', '2026-12-14 09:00:00', '2026-12-14 09:06:00', 100.00, '已完成'
) t ON tc.内容名称 = t.内容名
  -- 同一内容名称可能存在于多个分类（如"腹式呼吸"），取最小内容ID 保证唯一
  AND tc.内容ID = (SELECT MIN(内容ID) FROM training_content WHERE 内容名称 = t.内容名)
WHERE NOT EXISTS (
  SELECT 1 FROM training_checkin c
  WHERE c.患者ID = t.患者ID AND c.内容ID = tc.内容ID AND c.开始播放时间 = t.开始
);
