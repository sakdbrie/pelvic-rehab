# deploy（部署脚本与配置）

测试/演示服务器部署方案：**本地打包 jar → 上传服务器 → Docker Compose 起 app + MySQL 8.0**。
服务器上不需要装 Maven/JDK，也不需要拉源码；数据库完全容器化，与本地环境隔离。

> 当前测试服务器：`root@8.138.170.238`（Docker 29.8，3.4G 内存，已做 JVM/MySQL 内存约束）。

## 首次部署

**1. 本地打包**（注意必须用 JDK 22，见 server/README.md）：

```bash
cd server
JAVA_HOME=/d/ProgramDownload/Java/jdk-22.0.2 mvn -DskipTests package -pl pelvic-boot -am
```

**2. 打包网页后台**（可选：不部署后台网站可跳过）：

```bash
cd admin-web && npm run build      # 产物在 admin-web/dist/
```

**3. 上传到服务器**（`deploy/` 整个目录 + 建库 SQL + jar + 前端产物）：

```bash
ssh root@8.138.170.238 'mkdir -p /opt/pelvic-rehab'
scp deploy/Dockerfile deploy/docker-compose.yml deploy/nginx.conf deploy/.env.example root@8.138.170.238:/opt/pelvic-rehab/
scp docs/数据库建表语句.sql docs/数据库种子数据.sql docs/数据库管理员账号.sql docs/数据库测试账号.sql root@8.138.170.238:/opt/pelvic-rehab/
scp server/pelvic-boot/target/pelvic-boot-1.0.0-SNAPSHOT.jar root@8.138.170.238:/opt/pelvic-rehab/app.jar
scp -r admin-web/dist root@8.138.170.238:/opt/pelvic-rehab/admin-dist   # 后台网站
```

**4. 服务器上配置密码并启动**：

```bash
ssh root@8.138.170.238
cd /opt/pelvic-rehab
cp .env.example .env && vim .env        # 设置强密码
docker compose up -d --build            # 首次会拉取 mysql:8.0、eclipse-temurin:17-jre、nginx 镜像
docker compose ps                       # 等 mysql 变 healthy、app/nginx 变 running
```

**5. 初始化数据库**（三个脚本按顺序执行，仅首次）：

```bash
cd /opt/pelvic-rehab
docker exec -i pelvic_mysql mysql -uroot -p"<.env里的密码>" --default-character-set=utf8mb4 pelvic_rehab < 数据库建表语句.sql
docker exec -i pelvic_mysql mysql -uroot -p"<.env里的密码>" --default-character-set=utf8mb4 pelvic_rehab < 数据库种子数据.sql
docker exec -i pelvic_mysql mysql -uroot -p"<.env里的密码>" --default-character-set=utf8mb4 pelvic_rehab < 数据库管理员账号.sql
docker exec -i pelvic_mysql mysql -uroot -p"<.env里的密码>" --default-character-set=utf8mb4 pelvic_rehab < 数据库测试账号.sql   # 可选：普通医生 13800138000 / 123456
```

**6. 冒烟验证**（本地执行，或服务器上 curl 127.0.0.1）：

```bash
curl -X POST http://8.138.170.238/api/admin/v1/auth/login/password \
  -H "Content-Type: application/json" \
  -d '{"phone":"13900000000","password":"123456"}'
# 返回 code=0 且带 accessToken 即部署成功
# 浏览器打开 http://8.138.170.238:8081/ 即网页后台（nginx 静态站点 + /api 反代）
```

## 日常更新（改了后端代码后）

```bash
cd server && JAVA_HOME=/d/ProgramDownload/Java/jdk-22.0.2 mvn -DskipTests package -pl pelvic-boot -am
scp server/pelvic-boot/target/pelvic-boot-1.0.0-SNAPSHOT.jar root@8.138.170.238:/opt/pelvic-rehab/app.jar
ssh root@8.138.170.238 'cd /opt/pelvic-rehab && docker compose up -d --build app'
```

改了后台前端后：

```bash
cd admin-web && npm run build
scp -r admin-web/dist/* root@8.138.170.238:/opt/pelvic-rehab/admin-dist/
# nginx 静态文件热生效，无需重启
```

## 常用运维

```bash
ssh root@8.138.170.238 'cd /opt/pelvic-rehab && docker compose logs -f --tail=100 app'
ssh root@8.138.170.238 'cd /opt/pelvic-rehab && docker compose restart app'
# 备份数据库（导出到宿主机）：
ssh root@8.138.170.238 'cd /opt/pelvic-rehab && docker exec pelvic_mysql mysqldump -uroot -p"<密码>" pelvic_rehab > backup.sql'
# 重置数据库（重建所有表+数据）：
# 先 docker compose down -v（删数据卷），再 docker compose up -d，重跑第 4 步三个脚本
```

## 注意事项

1. **公网端口**：网页后台走 8081（`http://8.138.170.238:8081/`，因宿主机 80/443 被系统 nginx 的 listenwords.cn ASR 服务占用）；小程序/真机联调可走 8080 直连 app（`http://8.138.170.238:8080/api`）或 8081 经容器 nginx（`http://8.138.170.238:8081/api`）。阿里云安全组需放行对应端口的入方向。
2. **MySQL 不对公网开放**：compose 里未映射 MySQL 端口，只有 app 容器内网可达。临时本机调试用 `127.0.0.1:3307` 绑定（文件里有注释）。
3. **生产上线前必须做**（README.md 常见约定）：
   - 换掉 `application.yml` 里的开发密钥 `pelvic.encrypt.aes-key` / `hmac-key`（注意：换密钥后已存手机号密文将无法解析，需在换密钥后重建账号数据或提供迁移方案）
   - 管理员初始账号 13900000000 必须改密
   - 配置 HTTPS + ICP 备案域名（微信小程序正式环境要求），Nginx 反代到 8080
   - `mybatis-plus` 的 SQL 日志打印生产应移除
4. **服务器只有 3.4G 内存**：JVM 已限制 512M、MySQL 已关 performance_schema。不要在它上面再跑别的重服务。
5. **本机打包会把 `application-local.yml` 打进 jar**（gitignore 只防提交、不防 Maven 打包，里面含本机 MySQL 密码）。compose 已用 `SPRING_PROFILES_ACTIVE=prod` 让它在容器中不生效，容器密码一律以 `.env` 为准；但该文件仍存在于 jar 内，若担心泄露可在打包前临时移走本机文件或后续改为构建期排除。
