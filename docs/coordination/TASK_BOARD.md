# TASK_BOARD（任务看板）

> 维护：PM 窗口管整表结构；各执行窗口只更新自己任务的"状态"列。
> 状态：待办 / 进行中 / 已完成 / 挂起。负责人写窗口名：PM / DB / 后端 / 前端·admin-web / 前端·mini-patient / 前端·mini-doctor / 运维 / 用户。
> 建议模型：PM 派活时必填（flash / v4-pro，判定规则见 多窗口协作指南.md 第 4 节「成本与模型选择」）；用户在发「开工」前按该列在对应窗口 `/model` 切换；用户任务填 `—`。

## 进行中计划：患者端 01 登录/注册页（2026-12-17，详见 PLAN.md）

## 待办

| # | 任务 | 负责人 | 建议模型 | 状态 | 说明 |
|---|---|---|---|---|---|
| 4 | [01 登录页] account 手机号列可空迁移（M001） | DB | v4-pro | 已完成 | PLAN 模块「账号表手机号列可空」：`account.手机号密文`/`手机号HMAC` 由 NOT NULL 改为 NULL（支持无手机号的微信账号）；同步 docs/数据库建表语句.sql、docs/数据库设计说明README.md；在 DB_SCHEMA.md 记迁移 M001 与执行步骤（先备份）；本地开发库按同一 SQL 升级；同 SQL 清理本地库患者账号旧 WECHAT_OPENID 绑定（如有）。完成后 HANDOFF 通知后端/前端。 |
| 5 | [01 登录页] 后端：wechat/login 自动注册微信账号 + 新增 login/sms + 废弃 bind-phone | 后端 | v4-pro | 已完成 | 按 API_CONTRACT #1~#3 实现（module-auth：MiniAuthService / PatientMiniAuthController / AccountMapper，必要时拆出无手机号建号方法）；依赖 #4 的本地库可空列自测；JDK22 编译 `JAVA_HOME="/d/ProgramDownload/Java/jdk-22.0.2" mvn -q -DskipTests package -pl pelvic-boot -am`；同步 docs/后端实现逻辑-小程序患者端.md 第 2 节（2.1~2.6 及更新说明）；结果写 HANDOFF。 |
| 6 | [01 登录页] 前端 mini-patient：登录页改造（微信直登 / 验证码直登） | 前端·mini-patient | flash | 已完成 | 按 API_CONTRACT「前端改动要点」改 `pages/login/login.ts`、`utils/api.ts`（新增 `loginBySms`、弃用 `bindBySms`）；微信登录删 needBind 分支（未建档 → 02 个人信息页），验证码登录不再先 wx.login/wechatLogin；同步 `mini-patient/代码结构说明.md`；TS 自检 `./admin-web/node_modules/.bin/tsc --noEmit -p mini-patient`（忽略 typings/）；可先按契约改，不等后端。结果写 HANDOFF。 |
| 7 | [01 登录页] 测试库清理旧微信绑定 + 部署 + 冒烟 | 运维 | flash | 待办（**清理已获用户批准 2026-12-17**） | 已获用户批准（2026-12-17）。① 测试库先 `SELECT` 确认 `account_identity` 中 `身份类型='WECHAT_OPENID' AND 绑定状态='有效'` 且账号为患者角色（含 patient 行；勿动医生账号绑定）→ `UPDATE … SET 绑定状态='已解绑'`（避免用户微信仍指向王丽）；② #5/#6/#10/#11 完成后构建部署（同一时间只允许一个窗口构建/占端口）；③ 跑 deploy/smoke-mini.sh；④ 核对 sys_login_log / sys_error_log / account_identity / auth_session。结果写 HANDOFF。 |
| 8 | [01 登录页] 用户回归验收 → PM 更新 xlsx | 用户 + PM | —（用户回归）/ flash（PM 改 xlsx） | 待办 | 用户按 PLAN.md「M4 验收清单」1~8 项回归（#7 完成后）；通过后 PM 更新 docs/功能文档-表格版.xlsx「小程序功能文档」第 5 行（01-01 微信登录）、第 6 行（01-02 验证码登录）目前进度/备注列；提交前关闭 Excel。 |
| 10 | [01 登录页] 后端：登录态长期有效（MINI_PATIENT TTL 30 天滑动续期 + GET /patient/v1/auth/session） | 后端 | v4-pro | 已完成 | #9 用户已确认本轮处理；契约见 API_CONTRACT #4：`pelvic.security.mini-patient-token-ttl-seconds: 2592000`；LoginService 按 platform 取 TTL；AuthServiceImpl.parse 对 MINI_PATIENT 续期（selectByAccessHash 补 `平台 AS platform`，新增 renew 或扩展 touch）；新增 `GET /patient/v1/auth/session` 返回 `{accountId, hasPatientProfile}`；同步后端实现逻辑-小程序患者端.md 第 2 节；无 DB 变更；JDK22 编译。结果写 HANDOFF。 |
| 11 | [01 登录页] 前端 mini-patient：启动自动分流（本地有 token 调 authSession 进首页/个人信息页） | 前端·mini-patient | flash | 已完成 | 契约见 API_CONTRACT #4 前端部分：`utils/api.ts` 新增 `authSession()`；login.ts `onShow/onLoad` 有 token 时调 `authSession()`：hasPatientProfile=true → reLaunch 03 首页，false → reLaunch 02 个人信息页，失败留在登录页（避免 401 → reLaunch 登录页 循环）；不做静默 wx.login；同步代码结构说明.md；tsc 自检。可先按契约改。 |
| 1 | 提供 15 个量表题目内容 | 用户 | — | 待办 | PHQ-9、FSFI、EPDS、IIEF-5、IPSS、PSQI、SAS、SDS、Wexner×2、OABSS、ICIQ-SF、IQOL、PFDI-20、PFIQ-7、PISQ-12；提供后由 DB 窗口录入 `数据库测试业务数据.sql` 并入库，前端·mini-patient 回归 08 页 |
| 2 | 开启 PR（docs/mini-program-plan → main） | PM/用户 | flash | 待办 | compare 链接见多窗口协作指南第 6 节 |
| 3 | 患者端回归验收（整体） | 用户 + 前端·mini-patient | — | 待办 | 用户重新导入 mini-patient 编译后回归（跳转断点/量表列表/量表填写/日记删除/档案校验/微信登录弹窗/草稿箱），通过后 PM 把 xlsx"待回归"行翻为已实现；01 登录页专项见 #8 |

## 进行中

（空）

## 已完成

| # | 任务 | 说明 |
|---|---|---|
| 9 | 用户确认：登录态"长期有效"本轮一并处理 | 2026-12-17 用户确认本轮一并处理 → 已立契约 API_CONTRACT #4（MINI_PATIENT 会话 TTL 30 天滑动续期 + GET /patient/v1/auth/session），派发 #10（后端）、#11（前端·mini-patient） |
| — | 2026-12-17 PM 立项：患者端 01 登录/注册页 | 读 xlsx 页面 01「目前进度/备注」→ 产出 PLAN.md（目标/模块拆分/里程碑/验收清单）、API_CONTRACT.md（#1 wechat/login 变更、#2 login/sms 新增、#3 bind-phone 废弃、#4 长期有效）、派发 #4~#8、#10~#11；用户已批准测试库清理（#7） |
| — | 2026-12-16 患者端验收修复一轮（b745737） | 跳转断点（tab-bar redirectTo→reLaunch）/07 量表列表不展示/08 说明文案硬编码+空态/06 日记删除 500/17-19 档案校验/微信登录确认弹窗/脏分类停用+冒烟脚本源头修复；冒烟 26/26，文档三处已同步 |

## 挂起

| # | 任务 | 说明 |
|---|---|---|
| 1 | 05-02 预警判断 | 预警指标未确定，先放着 |
