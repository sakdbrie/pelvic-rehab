#!/usr/bin/env bash
# 一键部署后端到测试服务器：本地打包(JDK22) → 上传 jar → 可选执行 SQL 迁移 → 重建重启 app → 等启动完成 → HTTP 探活
# 用法（在仓库根目录或任意目录执行）：
#   deploy/deploy.sh                          打包 + 上传 + 重启 + 等待启动 + 探活
#   deploy/deploy.sh --sql docs/xxx.sql       同上，重启前先在服务器库执行一份 SQL 迁移（可多次传）
#   deploy/deploy.sh --skip-build             跳过打包，直接上传本地现有 jar（快速重部署）
#   deploy/deploy.sh --no-restart             只上传 jar（及执行 SQL），不重启 app
# 环境变量：DEPLOY_HOST（默认 root@8.138.170.238）、DEPLOY_WAIT_SECS（默认 90）、
#          PELVIC_JAVA_HOME（默认 /d/ProgramDownload/Java/jdk-22.0.2，需 JDK 22）
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOST="${DEPLOY_HOST:-root@8.138.170.238}"
SERVER="${HOST#*@}"
APP_DIR="/opt/pelvic-rehab"
JAR="$ROOT/server/pelvic-boot/target/pelvic-boot-1.0.0-SNAPSHOT.jar"
WAIT_SECS="${DEPLOY_WAIT_SECS:-90}"
JDK22_DEFAULT="/d/ProgramDownload/Java/jdk-22.0.2"

usage() { sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'; }

SQL_FILES=()
SKIP_BUILD=0
RESTART=1
while [ $# -gt 0 ]; do
  case "$1" in
    --sql)      [ $# -ge 2 ] || { echo "--sql 需要文件参数" >&2; exit 2; }; SQL_FILES+=("$2"); shift 2 ;;
    --skip-build) SKIP_BUILD=1; shift ;;
    --no-restart) RESTART=0; shift ;;
    -h|--help)  usage; exit 0 ;;
    *) echo "未知参数: $1" >&2; usage >&2; exit 2 ;;
  esac
done

if [ "$SKIP_BUILD" = 0 ]; then
  if [ -n "${PELVIC_JAVA_HOME:-}" ]; then
    BUILD_JAVA_HOME="$PELVIC_JAVA_HOME"
  elif [ -x "$JDK22_DEFAULT/bin/java" ] || [ -x "$JDK22_DEFAULT/bin/java.exe" ]; then
    BUILD_JAVA_HOME="$JDK22_DEFAULT"
  else
    BUILD_JAVA_HOME="${JAVA_HOME:-}"
  fi
  if [ -z "$BUILD_JAVA_HOME" ] || [ ! -d "$BUILD_JAVA_HOME" ]; then
    echo "找不到 JDK 22：请设置 PELVIC_JAVA_HOME=/path/to/jdk-22" >&2; exit 1
  fi
  JVER="$("$BUILD_JAVA_HOME/bin/java" -version 2>&1 | head -1)"
  case "$JVER" in
    *\"22*) ;;
    *) echo "打包需要 JDK 22，当前：$JVER" >&2; exit 1 ;;
  esac

  echo "== 1/5 本地打包 jar =="
  LOG="$(mktemp -t pelvic-mvn.XXXXXX.log 2>/dev/null || echo "/tmp/pelvic-mvn.$$.log")"
  if ! ( cd "$ROOT/server" && JAVA_HOME="$BUILD_JAVA_HOME" mvn -q -DskipTests package -pl pelvic-boot -am ) >"$LOG" 2>&1; then
    echo "打包失败，错误摘要（完整日志：$LOG）：" >&2
    grep -E "ERROR|BUILD FAILURE" "$LOG" | head -30 >&2 || true
    exit 1
  fi
  rm -f "$LOG"
  [ -s "$JAR" ] || { echo "打包后未找到 jar：$JAR" >&2; exit 1; }
  echo "   OK: $(basename "$JAR") ($(du -h "$JAR" | cut -f1))"
else
  [ -s "$JAR" ] || { echo "未找到现成 jar（--skip-build 需要先打包）：$JAR" >&2; exit 1; }
  echo "== 1/5 跳过打包，使用现有 jar =="
fi

echo "== 2/5 上传 jar 到 $HOST:$APP_DIR/app.jar =="
scp -q "$JAR" "$HOST:$APP_DIR/app.jar"
echo "   OK"

if [ "${#SQL_FILES[@]}" -gt 0 ]; then
  for f in "${SQL_FILES[@]}"; do
    [ -f "$f" ] || { echo "SQL 文件不存在: $f" >&2; exit 1; }
    echo "== 执行 SQL 迁移: $f =="
    scp -q "$f" "$HOST:/tmp/pelvic_migrate.sql"
    ssh "$HOST" bash -s <<'REMOTE'
set -e
PW=$(grep '^MYSQL_ROOT_PASSWORD=' /opt/pelvic-rehab/.env | cut -d= -f2-)
docker exec -i -e MYSQL_PWD="$PW" pelvic_mysql mysql -uroot --default-character-set=utf8mb4 pelvic_rehab < /tmp/pelvic_migrate.sql
rm -f /tmp/pelvic_migrate.sql
echo "   OK"
REMOTE
  done
fi

if [ "$RESTART" = 1 ]; then
  echo "== 3/5 重建镜像并重启 app =="
  ssh "$HOST" bash -s -- "$WAIT_SECS" <<'REMOTE'
set -u
WAIT="${1:-90}"
cd /opt/pelvic-rehab || exit 1
SINCE=$(date +%s)
if ! UP_OUT=$(docker compose up -d --build --force-recreate app 2>&1); then
  echo "   docker compose up 失败：" >&2
  printf '%s\n' "$UP_OUT" | tail -30 >&2
  exit 1
fi
printf '%s\n' "$UP_OUT" | grep -E "Started|Recreated|Created" || true
for _ in $(seq 1 $((WAIT / 3 + 1))); do
  LOGS=$(docker logs pelvic_app --since "$SINCE" 2>&1)
  if printf '%s\n' "$LOGS" | grep -q "Started PelvicAdminApplication"; then
    echo "   app 启动成功"
    exit 0
  fi
  if printf '%s\n' "$LOGS" | grep -q "APPLICATION FAILED TO START"; then
    echo "   app 启动失败，关键日志：" >&2
    printf '%s\n' "$LOGS" | grep -B 2 -A 25 "APPLICATION FAILED TO START" | head -45 >&2
    exit 1
  fi
  sleep 3
done
echo "   等待启动超时（${WAIT}s），最后日志：" >&2
docker logs pelvic_app --tail 40 2>&1 >&2
exit 1
REMOTE

  echo "== 4/5 HTTP 探活 =="
  CODE=000
  for _ in 1 2 3 4 5; do
    CODE=$(curl -s -o /dev/null -w '%{http_code}' -m 5 "http://$SERVER:8080/api/doctor/v1/workbench/summary" || true)
    [ "$CODE" != "000" ] && break
    sleep 2
  done
  if [ "$CODE" = "000" ]; then
    echo "   HTTP 无响应（$SERVER:8080）" >&2; exit 1
  fi
  echo "   OK: HTTP $CODE（接口返回 401=服务已就绪）"
else
  echo "== 3/5 跳过重启（--no-restart） =="
fi

echo "== 部署完成 =="
