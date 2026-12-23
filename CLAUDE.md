# CLAUDE.md（AI 项目记忆）

盆底康复管理平台：网页后台（Vue3）+ 后端（Spring Boot 多模块）+ 患者/医生两个微信小程序。本文件是 AI 专用速查，人读文档见 README.md。

## 工作模式（2026-12-22 起）

**单窗口、只改代码、不写文档**：用户提需求 → 按需求定位对应模块，只读对应代码（不全读）→ 只改代码 → 简短汇报。其他一律不写：任何文档都不写（不改 后端实现逻辑*.md、代码结构说明.md、xlsx、CLAUDE.md、PLAN/TASK_BOARD/HANDOFF 等），不拆 PM/执行窗口，除非用户明确要求。

## 先读什么（按任务，用 Grep 定位小节，不要通读大文档）

- 通用 / 入门：README.md
- 网页后台前端：admin-web/代码结构说明.md、docs/后端实现逻辑-网页后台.md（只读定位用）
- 后端：server/README.md（模块结构/接口清单/TODO）+ docs/后端实现逻辑.md（29 节）及 docs/后端实现逻辑-小程序患者端.md（22 节）、-小程序医生端.md（13 节）；小程序接口实现状态见各文档文末附录
- 小程序前端：mini-patient/代码结构说明.md、mini-doctor/代码结构说明.md（含页面索引与跳转表）
- 数据库：docs/数据库设计说明README.md（ER 说明/表清单/升级步骤）、docs/数据库建表语句.sql
- 协作/任务记录（多窗口协作已停用，仅存档与用户明确要求协作时用）：docs/coordination/（多窗口协作指南、TASK_BOARD 待办、PLAN）

## 常用命令（本机 Windows + Git Bash）

- 后端编译/打包必须 JDK 22：`JAVA_HOME="/d/ProgramDownload/Java/jdk-22.0.2" mvn -q -DskipTests package -pl pelvic-boot -am`（系统默认 JDK 25 会静默破坏 Lombok；先 install 再 spring-boot:run 否则模块可能用旧 jar）
- 后端启动：`cd server && mvn -pl pelvic-boot spring-boot:run`（端口 8080，context-path /api）
- 前端：`cd admin-web && npm run dev`（5173，代理 /api → 8080）；提交前自检 `npx vue-tsc --noEmit`
- 小程序 TS 自检：`./admin-web/node_modules/.bin/tsc --noEmit -p mini-patient`（忽略 typings/ 下的官方类型报错）
- 部署：见 deploy/README.md；测试服务器 8.138.170.238（ssh root 免密，docker compose 在 /opt/pelvic-rehab）；冒烟脚本 deploy/smoke-mini.sh（可重复执行）
- 微信登录配置：server/pelvic-boot/src/main/resources/application-local.yml（gitignore 忽略）pelvic.wechat.apps；服务器在 .env 的 WECHAT_* 变量

## 约定与坑

- ~~**文档同步工作流**~~：**已停用**（2026-12-22 起任何文档都不写，见「工作模式」）
- 建表 SQL 用 CREATE TABLE IF NOT EXISTS，**重跑不会给旧表加列**；ER 变更后本地库升级：备份 → DROP 旧表 → 依次重跑 建表→种子→管理员（及测试账号/业务数据脚本）；服务器同理（数据可弃时直接重建）
- ER 增量流程：docs/ER图.puml → 数据库建表语句.sql → 数据库设计说明README.md（模块表/表清单/关系）→ 开发方案 docs/盆底康复管理微信小程序完整开发方案.md 3.7 差距清单
- 日志体系（README「查看各类日志」）：应用日志=docker logs；登录日志 sys_login_log（账号ID→account，join patient/doctor 得姓名）；操作日志 sys_operate_log（@OperateLog 注解自动记录，业务模块/操作类型 VIEW·CREATE·UPDATE·DELETE）；错误日志 sys_error_log（500 自动落库，响应带"错误编号"）
- 测试账号：管理员 13900000000、医生 13800138000（陈医生/D002），密码均 123456；患者 13700137000（王丽）、13700137001（张伟）仅微信登录（2026-12-22 起验证码登录下线，手机号只用于绑定弹窗短信验证码，验证码打印在后端日志）；用户自己的微信测试账号每轮任务执行完后由 DB 清理删除，用户自行重测重绑
- 数据库中文列名：实体用 @TableField("中文列名") 映射；MyBatis 原生 SQL 里中文字段照写
- Windows 打包报 `Unable to rename ...jar`：`taskkill //F //IM java.exe` 后再打包
- git：core.quotepath false（中文文件名）；不要整体 renormalize 换行符；不提交 application-local.yml、deploy/.env、project.private.config.json
- 微信小程序真机样式注意：自定义组件样式隔离（组件样式必须写在组件 wxss 内）；原生 input 需显式 height；grid/aspect-ratio 在旧安卓 WebView 不支持（已全转 flex）；页面顶部用 env(safe-area-inset-top) 避让状态栏

## 效率约束（2026-12-20/22 后端复盘；全文见 docs/coordination/效率经验-省token与代码速读.md）

- **读**：Grep 拿行号再定点 Read，会话内已读文件不重读；新功能先找同模块「先例」仿写（看懂一个先例=看懂一类代码）；横切逻辑只读单一入口——鉴权 `AuthInterceptor`、异常映射 `GlobalExceptionHandler`、操作日志 `OperateLogAspect`、会话解析 `AuthServiceImpl.parse`、登录公共流程 `LoginService.loginSuccess`（各 <200 行）；脚本/部署文档只 grep 所需命令段不全文读（如 smoke-mini.sh 取 token 的 pattern、deploy/README「日常更新」3 行）
- **改**：Edit 的 old_string 取最小唯一片段；同一文件多处改动想全了一次动手；开工前把 PLAN 决策 + API_CONTRACT + TASK_BOARD 行一次读全，中途返工比多读贵；**删路由/白名单前先读异常映射入口预测下线后行为**（GlobalExceptionHandler 无 404 处理器时，下线接口会兜底 500 污染 sys_error_log，需先补 NoResourceFoundException→404）
- **测试**：小步分片验证（先单点 401/参数校验，再全链路）；**自测脚本一次写全——每个断言同时打印 body 和 HTTP code（只看 code 判不出 400/404/500 语义），token 只铸一次全程复用**；用例数据随机生成、脚本自带清理（account 有物理外键，删账号先删 sys_operate_log / auth_session / account_identity 等引用行）；**假设先查证**——服务器 MySQL 密码读 /opt/pelvic-rehab/.env，SQL 列名以实体 @TableField 为准；控制台输出 ASCII 化（json.dumps ensure_ascii 或 PYTHONIOENCODING=utf-8），Windows 中文乱码见项目记忆
- **构建/部署**：mvn 输出只 grep `ERROR|BUILD`；部署串一条命令；一个 ssh / 一条 SQL 能查完的不拆多条；docker compose up 输出过滤 build 噪音（`| grep -E "Started|Error"`）
- **技术坑**：安全事件日志与业务事务解耦（REQUIRES_NEW 且单独成 Bean，否则日志随事务回滚）；`BizException(401)` 必须在 GlobalExceptionHandler 里 `setStatus(401)`（前端按 HTTP 401 清 token）；bindToken 防重放靠「openid 已绑定=令牌已使用」，不建表；微信 code 类接口自测只能走「假 code 真接口」验证错误分支，成功分支留真机联调

## 不要做

- 不要通读 docs/后端实现逻辑*.md 全文或整份建表 SQL，先 Grep 标题/表名定位
- 不要提交真实密码/密钥；不要改 .env 后提交
- 不要用"全局搜索"替代"按文档定位"；文档没写的实现细节才查代码
- 接口前缀固定三套：/api/admin/v1（网页后台）、/api/patient/v1（患者端）、/api/doctor/v1（医生端，类级 @RequireRole("DOCTOR")），新接口按归属模块与文档编号落位
- ~~任务完成后把进度落盘（文档/提交），不要把关键结论只留在对话里~~：已停用（2026-12-22 起只做简短汇报，不写文档、不提交，除非用户要求）
- ~~多窗口任务清理（2026-12-18 约束）~~：已停用（2026-12-22 多窗口协作停用，见「工作模式」）
