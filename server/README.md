# server（后端 · 网页后台）

盆底康复管理平台后端。当前实现范围：**网页后台全部接口**（依据 `docs/后端实现逻辑.md` 第 1~28 节），小程序端（mini-doctor / mini-patient）待规划。

## 技术栈

- Java 17 + Spring Boot 3.3.5
- MyBatis-Plus 3.5.7（中文列名映射，见 `docs/数据库建表语句.sql`）
- MySQL 8.0（InnoDB，utf8mb4）
- 轻量会话鉴权：不透明 accessToken（存 SHA-256 哈希于 `auth_session`）+ refreshToken（httpOnly Cookie 联调 TODO），BCrypt 存密码哈希
- EasyExcel 3.3.4（报表异步导出）

## 模块结构

```
server/
├── pelvic-boot/                  # 启动模块：入口 + application.yml
├── pelvic-api/                   # API 层：聚合业务模块
├── pelvic-common/
│   ├── pelvic-common-core/       # Result / PageResult / BizException / AES-HMAC-SHA256 工具
│   ├── pelvic-common-mybatis/    # MyBatis-Plus 配置（分页、Mapper 扫描）
│   ├── pelvic-common-security/   # 登录上下文 / 鉴权拦截器 / @RequirePerm / @RequireRole
│   └── pelvic-common-web/        # 全局异常处理 / MVC 配置
└── pelvic-modules/
    ├── module-auth/              # 发送验证码、密码/短信登录、退出、修改密码（/auth/**）
    ├── module-system/            # 用户列表、角色权限加载、操作审计（/system/**）
    ├── module-patient/           # 患者详情、临床检查补充（/patient/**）
    ├── module-doctor/            # 添加/详情/移除医生（/doctor/**）
    └── module-report/            # 数据总览、患者记录、7 张报表、导出（/report/**）
```

## 快速启动

1. 初始化数据库（按顺序执行）：
   ```sql
   source docs/数据库建表语句.sql;
   source docs/数据库种子数据.sql;
   source docs/数据库管理员账号.sql;   -- 管理员 13900000000 / 123456
   source docs/数据库测试账号.sql;     -- 可选：普通医生 13800138000 / 123456
   ```
   > 建表脚本使用 `CREATE TABLE IF NOT EXISTS`，重跑不会给已有表加/改列。
   > ER 变更后升级已有库：先 `mysqldump` 备份，再 `DROP DATABASE pelvic_rehab`，
   > 然后按上述顺序重跑（详见 `docs/数据库设计说明README.md` 第 11 节）。
2. 配置数据库密码（**不要改 application.yml**，避免把真实密码提交进 git）：
   复制 `pelvic-boot/src/main/resources/application-local.yml.example` 为 `application-local.yml`，
   填入本机 MySQL 密码（该文件已被 .gitignore 忽略），或设置环境变量 `MYSQL_PASSWORD`
3. 编译启动（本机默认 JDK 25 会静默破坏 Lombok 编译，请指定 JDK 22，
   本机路径 `D:\ProgramDownload\Java\jdk-22.0.2`）：
   ```bash
   cd server
   mvn clean package -DskipTests
   java -jar pelvic-boot/target/pelvic-boot-1.0.0-SNAPSHOT.jar
   # 或开发模式
   mvn -pl pelvic-boot spring-boot:run
   ```
4. 接口前缀 `http://localhost:8080/api/admin/v1/**`，前端 `admin-web` 的 Vite 代理已指向 8080

## 接口清单（与 docs/后端实现逻辑.md 章节对应）

| 章节 | 接口 |
|------|------|
| 1 | POST /auth/sms-code |
| 2 | POST /auth/login/password、POST /auth/login/sms |
| 5 | GET /system/users |
| 7 | POST /doctor |
| 8 | POST /system/users/reset-password |
| 10 | GET /patient/{patientId} |
| 11 | PUT /patient/{patientId}/supplement |
| 13 | GET /doctor/{doctorId} |
| 14 | DELETE /doctor/{doctorId} |
| 15/16 | GET /report/overview |
| 19/20/21 | GET /report/patient/{patientId}/records |
| 23/25 | GET /report/{reportType}（female/male/urination/defecation/assessment/training/summary） |
| 26 | POST /report/export-task、GET /report/export-task/{taskId}、GET /report/export-task/{taskId}/download |
| 27 | GET /auth/me（后端已提供，前端暂未联调） |
| 28 | POST /auth/change-password |
| 29 | POST /auth/logout |

## 已知占位 / TODO

1. **短信发送**：`ConsoleSmsSender` 仅打印验证码到日志，生产接入真实短信服务商
2. **refreshToken**：已签发并落库，`/auth/refresh` 与前端 httpOnly Cookie 流程未实现（对应 admin-web TODO-4）
3. **数据范围权限**：角色数据范围（SELF/ALL_PATIENTS/DEPARTMENT/ASSIGNED）除"管理员全部、医生仅患者"外，科室/授权患者级过滤待实现（需配套授权关系设计）
4. **导出**：任务状态在内存、文件落本地 `./export`；生产建议任务表 + 对象存储（OSS）签名 URL
5. **初始账号**：由 `docs/数据库管理员账号.sql`（管理员 13900000000 / 123456）与可选 `docs/数据库测试账号.sql`（普通医生 13800138000 / 123456）提供；账号脚本中的手机号密文/HMAC 依赖开发默认密钥（`pelvic.encrypt.aes-key` / `hmac-key`），若修改密钥需用后端加密组件重新生成
6. **`pelvic-common` 预留模块**（excel/log/mq/oss/redis）与小程序相关业务模块（appointment 等）保持骨架占位，待对应端需求启动后再实现
