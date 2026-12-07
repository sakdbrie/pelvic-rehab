-- =====================================================================
-- 盆底康复管理平台 测试账号（普通医生）
-- 登录手机号：13800138000    密码：123456
-- 说明：
--   1. 与 数据库管理员账号.sql 同款生成方式：手机号密文/HMAC 由后端加密组件生成
--      （pelvic.encrypt.aes-key / hmac-key，application.yml 开发默认值；
--       若已改密钥，请用后端加密组件重新生成）；密码哈希为 BCrypt
--   2. 创建医生档案（编号 2 → D002，科室=盆底康复科）并授予 DOCTOR 角色
--   3. 亦可在系统运行时由管理员通过"添加医生"页面创建等效账号
--      （POST /api/admin/v1/doctor，默认密码同为 123456）
-- 前置：已执行 数据库建表语句.sql + 数据库种子数据.sql + 数据库管理员账号.sql
--       （科室ID=1、角色ID=2、审核人=管理员账号ID 1；显式主键与管理员脚本衔接）
-- =====================================================================

USE `pelvic_rehab`;

INSERT INTO `account` (`账号ID`, `手机号密文`, `手机号HMAC`, `账号编号`, `昵称`, `账号状态`, `注册来源`)
VALUES (2, 'JzBzilqeceCSy6sJSXRIVq1TdI5Jou4QVmunRDsS9K0=',
           '79c7436cba34fc089005019a9339fd0d0e95f4650054570232e2bf86a8c62897',
           'ACC000002', '陈医生', 'NORMAL', 'ADMIN');

INSERT INTO `account_credential` (`账号ID`, `网页登录名`, `密码哈希`, `密码更新时间`)
VALUES (2, '13800138000', '$2a$10$2MfsIGa6mx6LUY/YGO1WFeK9gTKS8a2xDaPirvVq7FEanKXQLXyIm', NOW());

INSERT INTO `sys_user_role` (`账号ID`, `角色ID`, `授权人账号ID`, `授权时间`)
VALUES (2, 2, 1, NOW());

INSERT INTO `doctor` (`账号ID`, `编号`, `科室ID`, `姓名`, `性别`, `审核状态`, `审核通过时间`, `审核人账号ID`)
VALUES (2, 2, 1, '陈医生', '女', '审核通过', NOW(), 1);
