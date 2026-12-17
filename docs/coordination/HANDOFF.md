# HANDOFF（交接摘要）

> 每次窗口交接/任务收尾在此追加一节（最新在上），保持简短：谁 → 谁、交接内容、对方要做什么。聊天记录不跨窗口，这里才是交接。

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
