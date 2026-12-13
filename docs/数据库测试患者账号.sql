-- =====================================================================
-- 盆底康复管理平台 测试账号（普通患者）
-- 登录手机号：13700137000    短信验证码登录（验证码由后端日志打印，ConsoleSmsSender）
-- 患者姓名：王丽（患者编号 P20260003）
-- 说明：
--   1. 与 数据库测试账号.sql 同款生成方式：手机号密文/HMAC 由后端加密组件生成
--      （pelvic.encrypt.aes-key / hmac-key，application.yml 开发默认值；
--       若已改密钥，请用后端加密组件重新生成）
--   2. 账号注册来源=MINI_PROGRAM，授予 PATIENT 角色（角色ID=3）
--   3. 未设置网页登录密码（患者端走 微信登录/短信验证码绑定，开发方案 3.5）
-- 前置：已执行 数据库建表语句.sql + 数据库种子数据.sql + 数据库管理员账号.sql
-- =====================================================================

USE `pelvic_rehab`;

INSERT INTO `account` (`账号ID`, `手机号密文`, `手机号HMAC`, `账号编号`, `昵称`, `账号状态`, `注册来源`)
VALUES (3, 'wrbGbBRWMPeWDxDFbQiGE7t64PThTtApNQ5eBluuf/Q=',
           '6e2b5e438724177cb118fa11a605acddc57e5c857d29c14e05374042889e40a9',
           'ACC000003', '王女士', 'NORMAL', 'MINI_PROGRAM');

INSERT INTO `sys_user_role` (`账号ID`, `角色ID`, `授权人账号ID`, `授权时间`)
VALUES (3, 3, 1, NOW());

INSERT INTO `patient` (`患者ID`, `账号ID`, `患者编号`, `姓名`, `性别`, `出生年月`, `身高cm`, `体重kg`, `婚姻状况`, `教育程度`, `从事职业`)
VALUES (3, 3, 'P20260003', '王丽', '女', '1994-03', 162, 55, '已婚', '大学', '全职类工作');

INSERT INTO `patient_health_profile` (`健康档案ID`, `患者ID`, `既往运动情况`)
VALUES (3, 3, '每周跑步 3 次，瑜伽 2 次');
