# HANDOFF（交接摘要）

> 每次窗口交接/任务收尾在此追加一节（最新在上），保持简短：谁 → 谁、交接内容、对方要做什么。聊天记录不跨窗口，这里才是交接。

## 2026-12-18 运维 → PM / 用户：TASK_BOARD #7 完成（部署新后端 + 冒烟 26/26 + 核对通过）

- **部署**：基于分支 head 87ce778（含 #5 8feca9c、#10 33ec12f、#6 cbe9da3、#11 9bffda0、#12 87ce778）用 JDK22 打包 `pelvic-boot-1.0.0-SNAPSHOT.jar` → 上传 `/opt/pelvic-rehab/app.jar` → `docker compose up -d --build app` 重建（14:39 启动，Tomcat 8080 context-path /api 正常）。服务器上 `smoke-mini.sh` 即昨日修复版，未再改动。
- **测试库清理兜底**：部署前后两次查 `account_identity` 患者账号有效 WECHAT_OPENID 绑定均为 0；`account.手机号密文/手机号HMAC` IS_NULLABLE=YES（M001 已生效）→ 旧包未新产生绑定，**无需重跑清理 UPDATE**。
- **冒烟**：`deploy/smoke-mini.sh` **26/26 全通过**（预约日 2026-12-20，记录ID 17/19 等新数据）。
- **契约核对**：
  - 契约 #2 `/api/patient/v1/auth/login/sms`（13700137000 真实验证码）：`code=0, expiresIn=2592000, needBind=false, hasPatientProfile=true`；`sys_login_log` #66 = SMS_CODE / MINI_PROGRAM / SUCCESS。
  - 契约 #4 `/api/patient/v1/auth/session`：`{accountId:3, hasPatientProfile:true}`；`auth_session` #64 = MINI_PATIENT，创建 2026-12-18 14:42:19 → 过期 2027-01-17 14:42:20（剩余 30 天）。
  - 契约 #1 `/api/patient/v1/auth/wechat/login`：路由已生效且能连通微信 `jscode2session`（用无效 code 探测返回业务错误"微信登录失败：invalid code"，不落 sys_error_log）；新代码路径 `MiniAuthService.patientWechatLogin` 未绑定 openid 直接自动注册无手机号账号并绑定（无 needBind 分支）。**真实 wx.login code 的端到端验证待用户 #8 回归**（回归时产生 WECHAT/MINI_PROGRAM/SUCCESS 登录行与新的 auto-register 账号 + account_identity 有效绑定属预期）。
  - `sys_error_log`：部署后无新增业务 500；#5~#9 均为外网扫描器探测（`/api/mcp`、`/api/.env`、`/api/command`、`/api/`）。
- **对方要做什么**：用户用开发者工具重新导入 mini-patient 最新包编译后按 PLAN 第二轮验收清单回归（#8）；"跳 02 约 1 秒弹回 01" 的根因（旧 jar 未部署）已消除。PM 验收后翻 xlsx 01-01。TASK_BOARD #7 状态已改为「已完成」（未提交，随 coordination 文件由 PM 统一提交）。

## 2026-12-18 前端·mini-patient → PM / 运维 / 用户：TASK_BOARD #12 完成（确认弹窗头像昵称填写能力 + 空 token 守卫）

- **改动**（mini-patient/miniprogram/pages/login/）：
  - `login.wxml`：确认弹窗头像改为 `<button open-type="chooseAvatar" bindchooseavatar="onChooseAvatar">`（内含头像 image / 占位 👤），下方提示"点击头像选择微信头像或相册图片"；新增 `<input type="nickname" placeholder="点击获取微信昵称" bindblur="onNicknameBlur">`；保留"确认使用该微信登录"按钮与取消。
  - `login.ts`：移除 `wx.getUserProfile`（自 2022-11-08 只返回匿名数据）；`onWechatLogin` 直接打开弹窗；`openWechatModal` 从本地缓存 `wxAvatar`/`wxNickname` 回显；`onChooseAvatar` 用 `wx.getFileSystemManager().saveFile` 持久化临时头像路径写入 `wxAvatar`（顺带清理上一份旧保存文件；saveFile 失败兜底写临时路径仅本次会话有效）；`onNicknameBlur` trim 后写 `wxNickname`（空值清缓存）；`afterLogin` 空 token 守卫：`resp.accessToken` 为空 → toast「微信登录失败，请重试」并停留 01 页（不写 token、不跳 02）。
  - `login.wxss`：新增 `.wx-avatar-btn`（去 button 默认边框/背景、圆形裁剪）、`.wx-avatar-tip`、`.wx-nickname-inp`（显式 height/line-height 76rpx，适配原生 input 真机）。
  - `代码结构说明.md`：第 4 节补充弹窗头像昵称填写能力、缓存键、空 token 守卫说明。
- **验证**：`tsc --noEmit -p mini-patient` 通过（忽略 typings/）；grep 确认无 `wx.getUserProfile` 调用残留（仅注释说明）。
- **联调状态**：无接口变更（API_CONTRACT「第二轮补充」）；弹窗头像/昵称需用户主动点选一次（平台不允许静默获取），选后缓存下次默认展示；确认登录不强制先选。运行时验证并入 #7 部署 + #8 用户回归（PLAN「第二轮验收清单（01-01）」1~5 项）。
- **对方要做什么**：运维 #7 部署新后端（#5/#10）+ 前端最新包即可消除"跳 02 约 1 秒弹回 01"；用户重新导入 mini-patient 编译后按 PLAN 第二轮验收清单回归；PM 验收后翻 xlsx 01-01。

## 2026-12-18 PM 窗口：用户更新 01-01 描述/备注 → 聚焦 01-01 收尾（新增 #12；#7 可部署）

- **用户输入**：xlsx 01-01「功能描述」改为结构化（前置条件/触发方式/预期结果 1~4/异常分支/是否需要数据库/验收标准）；「目前进度/备注」反馈：① 弹窗头像空白（默认头像）、无昵称 → 期望默认展示当前用户微信头像与昵称；② 点确认后快速跳 02、约 1 秒后弹回 01；期望按预期结果。要求本轮**只专注 01-01**。
- **PM 诊断**：
  - **跳 02 后弹回 01 = #7 运维部署未执行**，测试服务器仍是旧 jar。旧 `wechat/login` 对未绑定 openid 返回 `needBind=true` 且无 `accessToken`；新前端 #6 已删 needBind 分支 → 写入空 token → reLaunch 02 → 02 页 `getMyProfile()` 401 → `request.ts` 清 token 回 01。部署新后端（8feca9c / 33ec12f）即消除；前端加空 token 守卫兜底（#12）。
  - **头像/昵称 = 微信平台限制**：`wx.getUserProfile` 自 2022-11-08（基础库 2.27.1+）只返回匿名数据（默认灰头像 + "微信用户"），无法静默获取；须改用官方「头像昵称填写能力」：`button open-type="chooseAvatar"` + `input type="nickname"`（用户在弹窗点选一次，之后本地缓存默认展示）。
- **文档已更新**：PLAN.md（顶部状态 + 设计决策 5 修订 + 非目标 + 文末「第二轮」含验收清单）、API_CONTRACT.md（「第二轮补充」：无接口变更）、TASK_BOARD.md（#7 可部署说明、#8 回归项、新增 #12）、本 HANDOFF。
- **给 前端·mini-patient（#12）**：按 TASK_BOARD #12 / PLAN 第二轮改 `login.wxml/wxss/ts` + `mini-patient/代码结构说明.md`；tsc 自检；改完 HANDOFF 回写。
- **给 运维（#7）**：DB 的 M001+清理已在测试服务器执行（见 DB HANDOFF）；后端 #5/#10、前端 #6/#11 已完成并提交，**可直接构建部署 + smoke-mini.sh**；部署后核对 wechat/login 返回 accessToken（不再 needBind）、sys_login_log、sys_error_log、auth_session，并 HANDOFF 回写。
- **给 用户**：等 #12 + #7 完成后重新导入 mini-patient（开发者工具编译）按 PLAN「第二轮验收清单（01-01）」回归。注意：① 头像/昵称需在弹窗里点一下头像按钮/昵称输入框才能拿到微信的，选过一次后下次打开默认展示（平台不允许静默获取）；② 弹回 01 是后端未部署导致，不是前端改坏；本次不涉接口变更。

## 2026-12-17 后端 → PM / 前端·mini-patient / 运维：TASK_BOARD #10 完成（登录态长期有效）

- **改动**（契约 #4，无 DB 变更）：
  - 配置：`application.yml` 新增 `pelvic.security.mini-patient-token-ttl-seconds: 2592000`（30 天）；`SecurityProperties` 新增 `miniPatientTokenTtlSeconds`（默认 2592000）。
  - `LoginService.loginSuccess`：TTL 按平台取——MINI_PATIENT=2592000，WEB_ADMIN / MINI_DOCTOR 仍 7200（响应 `expiresIn` 同步）。
  - `AuthSessionMapper.selectByAccessHash` 补 `平台 AS platform`；新增 `renew(sessionId, expireTime)`（过期时间 + 最后活跃时间同次 UPDATE）。
  - `AuthServiceImpl.parse`：校验通过后 MINI_PATIENT 会话滑动续期到 `now + 30 天`，其余平台仅 touch；已过期/已撤销/账号非 NORMAL 仍 401（先判过期再续期，过期不给续期机会）。
  - 新增 `GET /patient/v1/auth/session`（需登录、不在白名单）：返回 `{accountId, hasPatientProfile}`（DTO `SessionInfoResponse`），未登录由拦截器 HTTP 401——与前端 #11 `authSession()` 契约一致。
- **自测**（本地 MySQL 8.0 新建库 + JDK22，本地后端 8080）：① 患者登录 `expiresIn=2592000`，`auth_session.过期时间` ≈ 登录时间+30 天；② 带 token 调 `/auth/session` → `{accountId:3, hasPatientProfile:true}`；③ 无 token → HTTP 401；④ 再次鉴权请求后 `过期时间` 与 `最后活跃时间` 同次滑动续期到 now+30 天；⑤ admin 密码登录仍 `expiresIn=7200`；⑥ logout 后原 token 401；⑦ 手动置过期 → 401 且不续期。
- **给 前端·mini-patient（#11）**：`/auth/session` 已就绪，返回字段与契约一致（`accountId` 数字、`hasPatientProfile` 布尔）；运行时验证并入 #7 部署 + #8 回归（M4 清单第 7/8 项）。
- **给 运维（#7）**：#5/#6/#10/#11 全部完成，后端可打包部署；部署后核对 `auth_session.平台=MINI_PATIENT` 行 `过期时间` ≈ 登录+30 天、续期后与 `最后活跃时间` 同步刷新。
- **文档已同步**：docs/后端实现逻辑-小程序患者端.md 第 2 节（2.1~2.6 补契约 #4：30 天 TTL/滑动续期/auth-session/启动分流）及附录 module-auth 行。

## 2026-12-17 前端·mini-patient → PM / 后端：TASK_BOARD #11 完成（启动自动分流）

- **改动**（mini-patient/）：
  - `utils/api.ts`：新增 `AuthSessionResp { accountId, hasPatientProfile }` 与 `authSession()` → `GET /auth/session`（needAuth=true，带 Bearer token）。
  - `pages/login/login.ts`：新增 `onShow` → `tryAutoLogin()`：本地有 token 才调 `authSession()`；成功 `hasPatientProfile=true` → reLaunch `/pages/home/home`，`false` → reLaunch `/pages/personal-info/personal-info`；失败留在登录页（401 由 request 层清 token + reLaunch 登录页，此时 token 已空不会再次触发，无死循环；模块级 `sessionChecking` 防 onShow 并发重复请求）；不做静默 wx.login；与退出登录（mine 先 `removeStorageSync('token')` 再 reLaunch 登录页）不冲突。
  - `代码结构说明.md`：同步第 4 节（入口与启动含启动自动分流）、第 6 节（authSession）、第 8 节 TODO 行（#11 已实现）。
- **验证**：`tsc --noEmit -p mini-patient` 通过（忽略 typings/）；静态走查 401/退出登录路径无循环。
- **联调状态**：按 API_CONTRACT #4 前端部分先行改造；**后端 #10（`GET /patient/v1/auth/session` + MINI_PATIENT 30 天 TTL 滑动续期）当前 TASK_BOARD 仍为"待办"**——接口未上线前，带旧 token 进登录页会收到 404/401 → request 层清 token 留在登录页（不会卡死）；后端 #10 完成后运行时可通，验证并入 #7 部署 + #8 用户回归（M4 清单第 7 项）。
- **对方要做什么**：后端 #10 完成后回写 HANDOFF 确认 `/auth/session` 返回字段 `{accountId, hasPatientProfile}` 与契约一致即可；运维 #7 可把 #11 视为就绪（需等 #10 一并部署）。

## 2026-12-17 前端·mini-patient → PM / 后端 / 运维：TASK_BOARD #6 完成（登录页直登改造）

- **改动**（mini-patient/）：
  - `pages/login/login.ts`：`onWechatConfirm` 删 needBind 分支与"首次使用请通过验证码绑定手机号"提示，wechatLogin 成功直接 `afterLogin`；`onLogin` 删"先 wx.login → wechatLogin 取 bindToken → bindBySms"整段与 `bindToken` 数据项，改直调 `loginBySms(phone, smsCode)` → `afterLogin`；微信登录确认弹窗（头像+确认按钮）保留；`afterLogin` 按 `hasPatientProfile` 分流 03/02 不变。
  - `utils/api.ts`：新增 `loginBySms`（POST /auth/login/sms，needAuth=false，返回 WechatLoginResp）；删除 `bindBySms`（bind-phone 前端链路移除，后端保留兼容版）；`WechatLoginResp` 移除 `bindToken` 字段（`needBind` 字段保留但前端不依赖）。
  - `mini-patient/代码结构说明.md`：同步第 4/5/6/7/8 节——登录方式说明（微信直登/验证码直登）、跳转表 01 行（afterLogin 分流）、鉴权说明、401 排查指南、TODO 清单（微信登录"已接入"；新增 #11 启动自动分流待办行）。
- **验证**：`tsc --noEmit -p mini-patient` 通过（仅 typings/ 官方类型报错）；grep 确认 mini-patient 内无 bindBySms / bindToken / bind-phone 残留。改动已与本窗口边界内文件一起单独 commit。
- **联调状态**：纯前端改造，与后端 #5 契约对齐（needBind 恒 false、无 bindToken、login/sms 按契约返回）；运行时验证并入 #7 部署 + #8 用户回归（M4 清单 1~4 项覆盖直登行为）。
- **对方要做什么**：后端/PM 无需回填契约；#11（启动自动分流 authSession）本窗口待后端 #10 就绪后开工（契约已定，可随时先改）；运维 #7 可把本任务视为就绪。

## 2026-12-17 后端 → PM / 前端·mini-patient / 运维：TASK_BOARD #5 完成（微信自动注册 + login/sms）

- **改动**（server/pelvic-modules/module-auth/）：
  - `MiniAuthService.patientWechatLogin`：openid 未绑定不再返回 needBind——事务内自动注册微信账号（`ACC`+毫秒、昵称 `微信用户`、注册来源 MINI_PROGRAM、手机号密文/HMAC=NULL）→ 授 PATIENT 角色（角色ID=3）→ 写 `account_identity`（沿用 unbindOtherAccounts 规则）→ 直接登录（登录方式=WECHAT）。医生端 wechat/login 不变。
  - 新增 `POST /patient/v1/auth/login/sms`（DTO `SmsLoginRequest` + `patientSmsLogin`）：验证码校验 → 按手机号 HMAC 直登手机号账号（无则新建，昵称 `用户`+后四位）→ 登录方式=SMS_CODE。不读不写 account_identity、不调 wx.login。
  - `bind-phone` 保留原实现一版（契约 #3 废弃，删除前须 PM 确认）。
  - application.yml 白名单 + `/api/patient/v1/auth/login/sms`。
- **自测**（本地 MySQL 8.0 新建库 `pelvic_rehab`，按 建表→种子→管理员→测试账号→测试患者账号 5 个脚本初始化，建表语句已含 M001 可空定义；JDK22 编译/运行通过）：① login/sms 参数校验与契约错误文案逐条通过；② 王丽/张伟验证码直登成功（hasPatientProfile=true、无串号）；③ 新手机号 18359808211 自动建号（账号ID=5、`用户8211`、PATIENT 角色、hasPatientProfile=false）；④ 错误码→"验证码错误！"、正确码→使用时间标记；⑤ wechat/login 缺 code / 假 code → 契约文案；⑥ bind-phone 仍可用；⑦ sys_login_log 3 条 SMS_CODE/MINI_PROGRAM/SUCCESS；⑧ 新账号 token 过拦截器正常（无 token 401）。
- **过程中发现并修复的缺陷**：`verifySmsCode` 的失败次数+1 在 `@Transactional` 登录方法内，抛异常回滚导致"错误 5 次锁定"永不生效。已修（`SmsCodeService.incrFailCount` 用 REQUIRES_NEW 独立事务，自测验证失败次数=2 落库）。**同类缺陷仍存在于网页后台 `LoginService.loginBySms`（admin 短信登录）**，需 PM 决定是否另立任务修复。
- **给 前端·mini-patient（#6）**：后端已就绪可联调；`wechatLogin` 响应 `needBind` 恒 false、无 `bindToken`；`loginBySms` 按契约返回登录响应。本地联调后端启动方式见 HANDOFF 底部"本地联调环境"（#10 完成后该节会更新）。
- **给 运维（#7）**：部署前无需重跑 M001（DB 窗口已在服务器执行）；注意本轮本地自测未触碰服务器库（除只读查询），服务器侧干净。
- **文档已同步**：docs/后端实现逻辑-小程序患者端.md 第 2 节（2.1~2.6 重写为契约 #1~#3 行为）及附录 module-auth 行。

## 2026-12-17 后端窗口本地联调环境（供 #6/#10 及后续窗口参考）

- 本地 MySQL 8.0（3306，root 密码同 application-local.yml）新建了 `pelvic_rehab` 库（2026-12-17 晚由后端窗口按官方 5 个脚本初始化；旧 9.5 实例的 pelvic_rehab 未动，仍在 D:\ProgramDownload\...\9.5\data 下）。
- 本地自测产生数据：测试账号 18359808211（账号ID=5，自动建号验证用，可弃）；王丽/张伟/新号的登录日志与 auth_sms_code 记录。
- 后端本地启动：`cd server && JAVA_HOME="/d/ProgramDownload/Java/jdk-22.0.2" mvn -pl pelvic-boot spring-boot:run`（端口 8080；改代码后先 `mvn -q -DskipTests install -pl pelvic-boot -am`）。

## 2026-12-17 DB → 后端 / 前端·mini-patient / 运维：M001 已在测试服务器执行完毕（#4 完成）

- #4 已完成：`ER图.puml`（account 手机号两列 <<NULL>>）、`数据库建表语句.sql`（CREATE TABLE 已改可空 + 末尾新增「迁移脚本」节 M001，幂等）、`数据库设计说明README.md`（设计规则/表说明/升级步骤）、`DB_SCHEMA.md`（迁移队列 M001 + 决策记录）已同步；TASK_BOARD #4=已完成。
- **测试服务器已执行并验证**（2026-12-17，用户当场批准由 DB 窗口执行）：备份 `backups/backup_M001_20261217.sql`（217KB，/opt/pelvic-rehab/backups/）→ SELECT 确认全库仅 1 条微信绑定（身份绑定ID=1，王丽 ACC000003，患者账号）→ ALTER 两列可空 → 绑定置「已解绑」→ 复查：0 条有效绑定、两列 Null=YES。
- 后端 #5：服务器库已就绪可直接自测；**本机 MYSQL80（3306）上没有 pelvic_rehab 库**，本地联调用哪套库请用户/后端确认——如需本地重建，直接按新版建表语句初始化即可（已含可空定义，无需再跑 M001）。
- 运维 #7：服务器侧 M001 已执行，**部署前无需再跑 ALTER**；仅注意：若部署前用户用旧包微信登录重新产生了绑定，部署时重跑 M001 的清理 UPDATE 兜底（幂等）。
- 前端 #6：无 DB 顾虑（NULL 手机号展示兜底现有代码已支持，PLAN 非目标已确认）。

## 2026-12-17 PM 窗口：用户批准测试库清理 + #9 确认本轮处理（新增 #10/#11、契约 #4）

- **用户决定**：① 批准清理测试库旧微信绑定（TASK_BOARD #7，运维可执行前置 SELECT 确认后 UPDATE 患者角色账号的 WECHAT_OPENID 有效绑定 → `已解绑`，勿动医生端绑定）；② #9 确认"登录态长期有效"**本轮一并处理**。
- **契约新增 API_CONTRACT #4**：
  - 后端（#10）：`pelvic.security.mini-patient-token-ttl-seconds: 2592000`（30 天）；`LoginService.loginSuccess` 按 platform 取 TTL（仅 MINI_PATIENT；WEB_ADMIN / MINI_DOCTOR 仍 7200）；`AuthServiceImpl.parse` 对 MINI_PATIENT 滑动续期 `过期时间 = now + 30 天`（`selectByAccessHash` 补 `平台 AS platform`，新增 renew 或扩展 touch；先判过期再续期）；新增 `GET /api/patient/v1/auth/session`（需登录）→ `{accountId, hasPatientProfile}`。无 DB 变更；同步后端实现逻辑-小程序患者端.md 第 2 节。
  - 前端·mini-patient（#11）：`utils/api.ts` 新增 `authSession()`；login.ts `onShow/onLoad` 本地有 token 时调 `authSession()` → `hasPatientProfile` true 进 03 首页、false 进 02 个人信息页；失败留在登录页（避免 401 reLaunch 循环）；**不做静默 wx.login**；同步代码结构说明.md。
- **文档已更新**：PLAN.md（目标/非目标/模块拆分/设计决策 6/里程碑 M4 清单 1~8 项）、API_CONTRACT.md（#4 + 登录响应 expiresIn=2592000 + 前端要点 + 验收表）、TASK_BOARD.md（#7 已获批、#9 已完成、新增 #10/#11）。
- **给 运维**：清理已获批准，不必再等；仍建议在 #10/#11 部署前或部署时执行（先 SELECT 核对）。#7 说明已更新为 #5/#6/#10/#11 全部完成后部署。
- **给 后端 / 前端·mini-patient**：除原 #5/#6 外，请一并完成 #10/#11。

## 2026-12-17 PM 窗口 → DB / 后端 / 前端·mini-patient / 运维 / 用户：患者端 01 微信登录立项

- **需求来源**：xlsx「小程序功能文档」页面 01「目前进度/备注」列。01-01 微信登录（"未实现"）：用户选微信登录应进"自己微信账号"（开发者工具/真机所绑微信号，openid 来自 code2session），**不能**因为之前用测试账号（13700137000 王丽）登录过就把微信 openid 绑到王丽。01-02 验证码登录：存在串号——旧 `onLogin` 先 wx.login→wechatLogin，openid 已绑王丽就直接进王丽，无视输入的手机号/验证码（页面 02 备注：18359808211 登录仍显示王丽）。01-03 页面跳转已实现，不变。
- **PM 已落盘**：`PLAN.md`（目标/非目标/模块拆分/设计决策/M1~M4 里程碑/M4 验收清单）、`API_CONTRACT.md`（#1 wechat/login 未绑定改为自动注册微信账号并登录；#2 新增 login/sms 手机号账号直登、不读写微信绑定；#3 bind-phone 废弃；含前端改动要点）、`TASK_BOARD.md`（#4~#9）。
- **给 DB（#4）**：`account.手机号密文`/`手机号HMAC` 改 NULL 可空（微信账号无手机号），同步建表 SQL/设计说明 README，DB_SCHEMA.md 记迁移 M001；本地库升级 + 清理本地患者账号旧 WECHAT_OPENID 绑定（如有）。
- **给 后端（#5）**：按 API_CONTRACT #1~#3 实现（module-auth）；`hasPatientProfile=false` → 前端 02；登录日志 WECHAT / SMS_CODE（clientType=MINI_PROGRAM）；同步后端实现逻辑-小程序患者端.md 第 2 节；JDK22 编译；医生端 wechat/login 不变。
- **给 前端·mini-patient（#6）**：login.ts 微信登录删 needBind 分支直登；验证码登录直调 `loginBySms`（不再 wx.login/wechatLogin，删 bindToken）；utils/api.ts 新增 `loginBySms`、弃用 `bindBySms`；同步代码结构说明.md；tsc 自检。可先按契约改。
- **给 运维（#7）**：**需用户批准**后清理测试库 `account_identity` 患者账号上的旧 WECHAT_OPENID 有效绑定（先 SELECT 确认不误伤医生端绑定 → `绑定状态='已解绑'`）；#5/#6 完成后部署 + smoke-mini.sh + 日志核对。构建/端口窗口互斥。
- **给 用户**：① 批准测试库清理（#7）；② 确认登录态"长期有效"是否本轮处理（#9：当前 token TTL 2h）；③ #7 完成后按 PLAN M4 清单回归（#8）。
- 注意：`docs/功能文档-表格版.xlsx` 目前有用户未提交改动，PM 验收后再改进度列（先关 Excel）。

## 2026-12-17 运维窗口：基线检查 + 冒烟失败根因修复（26/26 恢复）

- 交接内容：
  - 基线健康：三容器正常（app Up 13h / mysql healthy / nginx up）；磁盘 49%、内存可用 2.3G；sys_login_log 24h 内全部 SUCCESS（今早 09:08~09:30 有用户小程序微信登录+后台操作，TASK_BOARD #3 回归已在开展），无暴力尝试。
  - sys_error_log 仅 3 条，均非服务缺陷：#1 历史畸形 JSON 请求（12-16 20:52）；#2、#3 及 app 日志中的 `MGLNDD...` 垃圾字节均为外网扫描器对 8080 的探测（/api/mcp 探测、HTTP 头解析错误）。
  - 冒烟首轮 21/26：5 项失败全部在预约链路。**根因**：smoke-mini.sh 硬编码预约日期 2026-12-14 + 固定时段 09:00，该时段已被前几轮冒烟的历史预约占满（冒烟项目为「单独预约」容量=1，`已预约人数` 核销后不退还，`incrementBooked` 原子占位失败 → "该时段已约满"）；qr-token/核销/通知/待就诊 4 项为级联失败（空 APPT_ID 拼出 `//qr-token` 产生 sys_error_log #3）。后端逻辑本身无缺陷（`AppointmentPatientService.create` 只按开放日+时段容量校验）。
  - **修复**（deploy/smoke-mini.sh，运维边界内）：预约日期动态取「后天」；时段从该日已物化的 `appointment_slot` 中选未约满的一条（同日重复执行自动顺延下一时段）。已上传服务器重跑：**26/26 全通过**，无新增错误日志。
  - 已知取舍：脚本每次运行会给「后天」开放一天排班例外（open-day upsert，一天最多一行，过期行无害，未加清理以免误删医生真实排班）。
- 对方要做什么：无需处理。TASK_BOARD #3 患者端回归期间服务器基线健康，如再出现异常请 PM 在 TASK_BOARD 指派运维任务行。

## 2026-12-17 前端·mini-doctor 窗口启动（无任务，待命）

- 交接内容：已完成启动阅读（CLAUDE.md / 协作指南 / PLAN / API_CONTRACT / TASK_BOARD / DB_SCHEMA / mini-doctor 代码结构说明.md）。TASK_BOARD 无 mini-doctor 任务行，API_CONTRACT 无进行中契约，本轮无 mock / 联调事项；mini-doctor 目录无未提交改动，TS 自检（`tsc --noEmit -p mini-doctor`，仅 typings/ 官方类型报错）通过，基线健康。
- 可被 PM 指派的遗留候选（均需先定契约 + 后端实现）：
  - 全量联调：13 页数据均为本地 mock，接口骨架 `utils/api.ts` 已按模块分组（开发方案 3.10 批次 module-training/assessment/appointment/notify/inventory/patient 扩展），后端就绪后逐页替换
  - 微信登录：当前 mock 校验（刘医生/D002），待 `/doctor/v1/auth/wechat/login`（开发方案 3.5）
  - 22 工作台未读消息角标：待 getUnreadCount 联调
  - 26-1 量表编辑回显：仅 mock GAD-7，待 getScaleManageDetail 按量表 ID 回显
  - 28/29 核销：wx.scanCode 未校验二维码内容，待 verifyAppointment 按预约令牌哈希校验
  - 23 上传素材格式/时长限制：等产品确认；emoji 图标替换：等设计资源
- 对方要做什么：PM 若派活，请在 TASK_BOARD.md 增加负责人为「前端·mini-doctor」的任务行并补 API_CONTRACT（后端窗口同步实现对应接口）；无任务则本窗口待命。

## 2026-12-17 前端·mini-patient 窗口启动（无任务，待命）

- 交接内容：已完成启动阅读（CLAUDE.md / 协作指南 / PLAN / API_CONTRACT / TASK_BOARD / DB_SCHEMA / mini-patient 代码结构说明.md）。TASK_BOARD 中与本窗口相关的 #1（08 页 15 量表回归）、#3（回归验收）均为「待办」且阻塞于用户侧动作，本轮无 mock / 联调事项；mini-patient 目录无未提交改动，TS 自检（`tsc --noEmit -p mini-patient`，忽略 typings/）通过，基线健康，随时可支持用户重新导入。
- 可被 PM 指派的遗留候选（均需先定契约）：
  - 14 二维码真实令牌：页面目前为占位图 + 5 分钟刷新倒计时，需后端生成令牌/二维码图片接口（contract）
  - 08 量表动态渲染回归：等用户提供 15 套题目 → DB 录入 → 本窗口回归渲染与空态（即 TASK_BOARD #1）
  - emoji 图标替换：等设计图标资源（png/svg）
  - 11 训练内容：video + COS 地址，待内容设计（原型标注"待设计"）
  - release 环境 baseUrl：上线前换备案 HTTPS 域名
- 对方要做什么：PM/用户——① 提供 15 个量表题目（TASK_BOARD #1）；② 重新导入 mini-patient 回归（TASK_BOARD #3）；派活请在 TASK_BOARD.md 增加/变更负责人为「前端·mini-patient」的任务行并补 API_CONTRACT；无任务则本窗口待命。

## 2026-12-17 前端·admin-web 窗口启动（无任务，待命）

- 交接内容：已完成启动阅读（CLAUDE.md / 协作指南 / PLAN / API_CONTRACT / TASK_BOARD / admin-web 代码结构说明.md）。TASK_BOARD 当前无 admin-web 任务行，API_CONTRACT 无进行中契约，本轮无 mock / 联调事项，工作区 admin-web 目录无未提交改动。
- 可被 PM 指派的遗留候选（均需先定契约）：
  - TODO-4 token 刷新（`api/request.ts`，依赖后端 `/auth/refresh`，httpOnly Cookie）
  - TODO-6 患者详情文件上传（`PatientDetailView.vue`，后端 clinical_attachment 表已就绪）
  - TODO-8 字典缓存（`stores/dict.ts`，依赖字典接口扩展，种子已入 scale_option_dict）
- 对方要做什么：PM 若派活，请在 TASK_BOARD.md 增加负责人为「前端·admin-web」的任务行并补 API_CONTRACT；无任务则本窗口待命。

## 2026-12-17 单窗口收尾 → 多窗口模式启动

- 交接内容：上一轮单窗口会话（b745737）已收尾——患者端 7 个根因修复、测试服务器脏数据收敛、冒烟 26/26、文档三处同步。
- 下一步（见 TASK_BOARD.md）：① 用户提供 15 个量表题目 → DB 窗口录入 SQL 并入库；② 用户重新导入小程序回归 → PM 验收翻 xlsx；③ 开启 PR。
- 注意：`docs/功能文档-表格版.xlsx` 有未提交修改，提交前先关闭 Excel；勿提交 `~$` 锁文件（.gitignore 已忽略）。
