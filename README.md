# 盆底康复管理平台（pelvic-rehab）

面向盆底康复科室的一体化管理平台：患者/医生管理、康复训练打卡、排尿/排便日记、盆底自评量表与数据报表。

## 项目结构

| 目录 | 说明 | 状态 |
|------|------|------|
| `admin-web/` | 网页后台（PC 管理端）：Vue 3 + TypeScript + Vite + Element Plus + Pinia + ECharts | ✅ 全部 16 个页面已接真实接口（联调完成） |
| `server/` | 后端服务（Spring Boot 多模块） | ✅ 网页后台 + 小程序两端接口已实现（10 个业务模块 + 公共组件） |
| `mini-doctor/` | 医生端小程序 | ✅ 13 页（原型 21~33），前后端联调完成 |
| `mini-patient/` | 患者端小程序 | ✅ 21 页（原型 00~20，00 页按决策删除），前后端联调完成 |
| `design/` | 设计稿 / 原型图 | 📋 规划中（原型在仓库外 `../ui/prototype/`） |
| `docs/` | 需求与设计文档 | ✅ ER 图（58 表）、建表/种子 SQL、后端实现逻辑文档（网页后台 + 小程序两端） |
| `deploy/` | 部署脚本与配置（Docker Compose：app + MySQL 8.0 + nginx） | ✅ 测试服务器已部署，见 deploy/README.md |
| `scripts/` | 开发辅助脚本 | 📋 规划中 |

## 快速开始（新成员从这里开始）

### 环境要求

- JDK 17+（开发环境 JDK 22 已验证）、Maven 3.9+、Node.js 18+、MySQL 8.0+（9.5 已验证）
- Windows 建议先执行：`git config core.quotepath false`（仓库含中文文件名，避免 git 输出乱码）

### 三步跑起来

**1. 初始化数据库**（用 MySQL 客户端依次执行 `docs/` 下三份 SQL）：

```sql
source docs/数据库建表语句.sql;      -- 57 张表（可重复执行）
source docs/数据库种子数据.sql;      -- 角色/权限/字典（一次性，固定主键）
source docs/数据库管理员账号.sql;    -- 管理员账号（一次性）
source docs/数据库测试账号.sql;      -- 可选：普通医生账号（一次性）
```

**2. 配置后端数据库密码**（不要把真实密码提交进 git）：

```bash
cd server/pelvic-boot/src/main/resources
cp application-local.yml.example application-local.yml   # 填入本机 MySQL 密码
# 该文件已被 .gitignore 忽略；也可以不建文件，直接设环境变量 MYSQL_PASSWORD
```

**3. 启动前后端**：

```bash
# 后端（8080）
cd server && mvn -pl pelvic-boot spring-boot:run
# 或 mvn -pl pelvic-boot -am package -DskipTests 后
# java -jar pelvic-boot/target/pelvic-boot-1.0.0-SNAPSHOT.jar

# 前端（5173，Vite 代理 /api → 8080）
cd admin-web && npm install && npm run dev
```

打开 http://localhost:5173 ，管理员初始账号：**13900000000 / 123456**（生产环境务必修改，见 `docs/数据库管理员账号.sql` 说明）。

可选：普通医生测试账号 **13800138000 / 123456**（陈医生，执行过 `docs/数据库测试账号.sql` 才有）。

可选：小程序端普通患者账号 **13700137000**，通过手机验证码登录；医生登录的字段是：**陈医生、盆底康复科、D002**

## admin-web（网页后台）

- 技术栈：Vue 3 + TypeScript + Vite 6 + Vue Router 4 + Pinia + Element Plus + ECharts + Axios
- 页面：登录（密码/短信）、用户管理（管理员/医生双形态）、患者/医生详情、数据总览、患者数据详情、报表总览及 7 张报表、个人主页，共 16 页
- 接口前缀：`/api/admin/v1/**`（开发环境经 Vite 代理转发到后端 `http://localhost:8080`）

```bash
cd admin-web
npm install
npm run dev      # 开发模式 http://localhost:5173
npm run build    # 构建（vue-tsc 类型检查 + vite build）
```

> 目录结构、页面 ↔ 代码对照、TODO 清单见 [admin-web/代码结构说明.md](admin-web/代码结构说明.md)。

## server（后端，Spring Boot 多模块）

```text
server/
├── pelvic-boot/          # 启动模块（入口 + application.yml）
├── pelvic-api/           # API 层（聚合业务模块）
├── pelvic-common/        # 公共组件：core / mybatis / security / web（✅ 已实现）
│                         #          excel / log / mq / oss / redis（预留占位）
├── pelvic-job/           # 定时任务（预留占位）
└── pelvic-modules/       # 业务模块
    ├── module-auth       # ✅ 认证授权（验证码/登录/会话/改密）
    ├── module-system     # ✅ 系统管理（用户列表/RBAC/审计日志）
    ├── module-patient    # ✅ 患者（详情/临床检查补充）
    ├── module-doctor     # ✅ 医生（添加/详情/移除）
    ├── module-report     # ✅ 报表（总览/患者记录/7 张报表/异步导出）
    └── module-appointment / assessment / bladder / diary / inventory
        / notify / training / video（预留占位，待对应端需求）
```

> 接口清单、模块依赖关系、已知占位（短信发送/refreshToken/数据范围等）见 [server/README.md](server/README.md)。

## Git 注意事项

1. **不要提交真实密码**：数据库密码放 `server/pelvic-boot/src/main/resources/application-local.yml`（已被 .gitignore 忽略，模板见同目录 `.example` 文件）；`pelvic.encrypt.aes-key` / `hmac-key` 为开发密钥，生产必须更换。
2. **不要提交生成物**：`node_modules/`、`dist/`、`target/`、`export/`（报表导出目录）、`*.tsbuildinfo`、`admin-web/src` 下的 `*.js`（裸跑 `tsc` 会产生，已加入忽略）均已配置 .gitignore；新增生成目录时请同步补充。
3. **中文文件名**：`docs/` 下文档为中文文件名，Windows 建议 `git config core.quotepath false`，否则 git 输出为八进制转义。
4. **换行符**：仓库中同时存在 LF 与 CRLF 文件。Windows 建议 `git config core.autocrlf true`；不要对已跟踪文件做整体 renormalize（会产生整文件 diff）。
5. **SQL 脚本的可重复性**：`数据库建表语句.sql` 用了 `IF NOT EXISTS` 可重复执行；`数据库种子数据.sql` 与 `数据库管理员账号.sql` 固定主键、一次性执行，重复执行会主键冲突（需先清空相关表）。
6. **提交前自检**：后端 `mvn -q compile -DskipTests`、前端 `npx vue-tsc --noEmit`，通过后再提交；前端代码改动请同步更新 `admin-web/代码结构说明.md` 与 `docs/后端实现逻辑.md` 对应小节。
7. **提交信息**：中文常规前缀（feat/fix/docs/chore…）+ 说明，见仓库历史记录风格。

## 常见问题

| 现象 | 原因与处理 |
|------|-----------|
| 登录报"该用户不存在" | `数据库管理员账号.sql` 未执行（管理员账号单独一份 SQL，种子数据里没有账号） |
| 后端启动报 `CannotGetJdbcConnection` / 登录 500 | 数据库密码不对或 MySQL 未启动；检查 `application-local.yml`（见快速开始第 2 步） |
| 前端请求 404 | 后端没起（8080）或 Vite 代理未生效；后端带 `/api` 上下文，前端代理原样转发 |
| 重新打包报 `Unable to rename ...jar` | Windows 上残留的 java 进程锁住了旧 jar：`taskkill //F //IM java.exe` 后再打包 |
| 端口占用 | 后端 8080、前端 5173；用 `netstat -ano \| grep <端口>` 查占用进程 |
| 登录后刷新页面回到登录页 | 已知占位：accessToken 存内存，refreshToken（httpOnly Cookie）流程未实现（见 server/README.md TODO-2） |
| 患者/日记/量表/报表数据为空 | 执行测试数据脚本：`docs/数据库测试患者账号.sql`（患者）、`docs/数据库测试业务数据.sql`（量表/训练/预约/预警规则） |

## 查看各类日志

系统有三类日志：**应用运行日志**（后端控制台）、**登录日志**（`sys_login_log` 表）、**操作日志**（`sys_operate_log` 表，每个接口的增删改查都会自动记录）。功能文档 xlsx 中"验收标准（应查询哪个日志）"列指向的就是登录日志与操作日志。

### 1. 应用运行日志（验证码 / 异常 / SQL）

| 环境 | 查看方式 |
|------|----------|
| 本地（IDEA） | IDEA 运行面板直接看：验证码打印（`ConsoleSmsSender`，形如"发送至 137\*\*\*\*7000，验证码：123456"）、报错堆栈、mybatis SQL 输出 |
| 服务器 | `ssh root@8.138.170.238 'docker logs pelvic_app --tail 100'`；实时跟随加 `-f`；只看验证码：`docker logs pelvic_app --tail 100 \| grep 验证码` |

### 2. 登录日志（`sys_login_log`）

每次登录（密码/短信/微信）都会记录一行：账号、登录方式（PASSWORD/SMS_CODE/WECHAT）、客户端类型、结果、失败原因、IP。

```sql
-- 最近 20 次登录
SELECT * FROM sys_login_log ORDER BY 登录日志ID DESC LIMIT 20;
-- 某手机号用户的登录记录（先查账号ID，再按账号查）
SELECT * FROM sys_login_log WHERE 账号ID = 3 ORDER BY 登录日志ID DESC;
-- 失败记录排查
SELECT * FROM sys_login_log WHERE 登录结果 = 'FAILED' ORDER BY 登录日志ID DESC LIMIT 20;
-- 账号ID对应 account.账号ID；要看"这个账号是谁"，join 患者/医生表：
SELECT l.登录日志ID, l.登录方式, l.登录结果, l.登录时间,
       COALESCE(p.姓名, d.姓名) AS 姓名,
       COALESCE(p.患者编号, CONCAT('D', LPAD(d.编号, 3, '0'))) AS 身份编号
FROM sys_login_log l
LEFT JOIN patient p ON p.账号ID = l.账号ID
LEFT JOIN doctor  d ON d.账号ID = l.账号ID
ORDER BY l.登录日志ID DESC LIMIT 20;
```

> 测试账号对照：王丽=账号3（患者 P20260003）、张伟=账号4（P20260004）、陈医生=账号2（D002）、管理员=账号1。

### 3. 操作日志（`sys_operate_log`）

小程序全部接口（患者端 + 医生端）经 `@OperateLog` 注解自动记录：操作账号ID、关联患者ID、业务模块、资源类型、操作类型（VIEW 查询 / CREATE 新增 / UPDATE 修改 / DELETE 删除）、操作结果（SUCCESS/FAILED）、失败原因、请求方法与地址、请求参数、耗时毫秒、IP。字段对应关系：`操作账号ID` → `account.账号ID`（可用上面登录日志的 join 方式查到姓名/编号）；`关联患者ID` → `patient.患者ID`。

```sql
-- 最近 50 条操作
SELECT * FROM sys_operate_log ORDER BY 日志ID DESC LIMIT 50;
-- 按业务模块筛选（如 日记、量表、训练、预约、消息、患者档案、患者管理…）
SELECT * FROM sys_operate_log WHERE 业务模块 = '日记' ORDER BY 日志ID DESC LIMIT 50;
-- 只写操作（增删改）
SELECT * FROM sys_operate_log WHERE 操作类型 IN ('CREATE','UPDATE','DELETE') ORDER BY 日志ID DESC LIMIT 50;
-- 只看失败的操作
SELECT * FROM sys_operate_log WHERE 操作结果 = 'FAILED' ORDER BY 日志ID DESC LIMIT 50;
-- 某患者的全部操作（关联患者ID）
SELECT * FROM sys_operate_log WHERE 关联患者ID = 3 ORDER BY 日志ID DESC;
-- 某账号的查询记录（如"该用户查看了哪些数据"）
SELECT * FROM sys_operate_log WHERE 操作账号ID = 3 AND 操作类型 = 'VIEW' ORDER BY 日志ID DESC LIMIT 50;
```

**服务器上一键查询**（把 SQL 里的中文换成表内实际列名即可，或直接进容器）：

```bash
ssh root@8.138.170.238 'cd /opt/pelvic-rehab && PW=$(grep MYSQL_ROOT_PASSWORD .env | cut -d= -f2) && docker exec pelvic_mysql mysql -uroot -p"$PW" --default-character-set=utf8mb4 pelvic_rehab -e "SELECT * FROM sys_operate_log ORDER BY 日志ID DESC LIMIT 20"'
```

> 说明：登录/退出登录本身记在 `sys_login_log`（退出登录另会在 `auth_session.撤销时间` 体现）；未登录的请求（如白名单内的微信登录接口）不写操作日志。

### 4. 错误日志（`sys_error_log`）

系统出现"服务器内部错误，请稍后重试（错误编号：N）"时，该次异常已自动落库：请求方法/地址/参数、操作账号、客户端类型、异常类型、错误消息、**堆栈摘要（前 2000 字符）**、IP、时间。客户报障时只要提供错误编号，即可精准复现：

```sql
-- 按错误编号查（N 换成编号）
SELECT * FROM sys_error_log WHERE 错误日志ID = N;
-- 最近 50 条错误（含堆栈摘要，看 异常类型/错误消息 快速定位）
SELECT 错误日志ID, 操作账号ID, 请求方法, 请求地址, 异常类型, 错误消息, 错误时间
FROM sys_error_log ORDER BY 错误日志ID DESC LIMIT 50;
-- 某类异常的全部记录
SELECT * FROM sys_error_log WHERE 异常类型 LIKE '%NullPointer%' ORDER BY 错误日志ID DESC;
-- 某个时间段内的错误
SELECT * FROM sys_error_log WHERE 错误时间 >= '2026-12-16 00:00:00' ORDER BY 错误日志ID DESC;
```

排查流程：① 拿到错误编号 → ② 按编号查堆栈摘要定位出错代码 → ③ 结合请求参数复现 → ④ 修复后关注同类异常是否再出现。

## 当前进度

- ✅ `admin-web`：16 个页面全部接真实接口（登录/用户管理/患者医生详情/数据总览/7 张报表/个人主页），`vue-tsc` 零错误；退出登录固定在左侧导航栏底部
- ✅ `server`：网页后台接口 + 小程序两端接口（微信登录、日记、量表、训练、通知、预约、患者档案等约 90 个接口），操作审计日志与系统错误日志（错误编号报障）体系
- ✅ `mini-patient` / `mini-doctor`：35 个页面按原型生成并接真实接口（mock 已移除）；真机适配（状态栏避让、input 高度、组件样式隔离）
- ✅ `docs`：ER 图（58 表）、建表/种子 SQL、测试账号与测试业务数据脚本、后端实现逻辑文档（网页后台 29 节 + 患者端 22 节 + 医生端 13 节）
- ✅ `deploy`：Docker Compose 部署（测试服务器 8.138.170.238 已上线，冒烟脚本 25/25 通过）
- 📋 待办：refreshToken 自动续期、医生数据范围授权（患者-医生绑定）、真实短信服务商、COS 视频存储、订阅消息推送、物品交接（医生端 33 页待设计）、量表"预设"选项组
