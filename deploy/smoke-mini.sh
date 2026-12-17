#!/bin/bash
# 小程序后端端到端冒烟测试（在服务器上执行）
API=http://127.0.0.1:8081/api
PASS=0; FAIL=0
ok()   { PASS=$((PASS+1)); echo "  ✅ $1"; }
bad()  { FAIL=$((FAIL+1)); echo "  ❌ $1"; }
tok()  { grep -oE '"accessToken":"[^"]+"' | sed -E 's/.*:"([^"]+)"/\1/'; }
field(){ grep -oE "\"$1\":\"[^\"]*\"" | head -1; }
# 取某手机号最新一条验证码（从日志中该手机号对应行提取）
lastcode() { docker logs pelvic_app --tail 80 2>&1 | grep "发送至 $1" | tail -1 | grep -oE "[0-9]{6}"; }

echo "== 0. 院区种子检查 =="
N=$(docker exec pelvic_mysql mysql -uroot -p"$(grep MYSQL_ROOT_PASSWORD /opt/pelvic-rehab/.env | cut -d= -f2)" -N -e "SELECT COUNT(*) FROM pelvic_rehab.clinic_location" 2>/dev/null)
if [ "$N" = "0" ]; then
  docker exec pelvic_mysql mysql -uroot -p"$(grep MYSQL_ROOT_PASSWORD /opt/pelvic-rehab/.env | cut -d= -f2)" --default-character-set=utf8mb4 pelvic_rehab -e "INSERT INTO clinic_location (院区名称) VALUES ('东津院区'),('北院区')" 2>/dev/null && echo "  已种入 东津院区/北院区"
fi

echo "== 1. 患者短信验证码 =="
R=$(curl -s -X POST $API/admin/v1/auth/sms-code -H "Content-Type: application/json" -d '{"phone":"13700137000","scene":"LOGIN"}')
echo "$R" | grep -q '"code":0' && ok "发送成功" || { echo "$R" | grep -q "频繁" && echo "  （60秒重发限制，沿用日志中最近一条）"; }
sleep 1
PCODE=$(lastcode "137\*\*\*\*7000")
[ -n "$PCODE" ] && echo "  患者验证码: $PCODE" || bad "日志中未找到验证码"

echo "== 2. 患者短信登录 =="
PAT_T=$(curl -s -X POST $API/admin/v1/auth/login/sms -H "Content-Type: application/json" -d "{\"phone\":\"13700137000\",\"smsCode\":\"$PCODE\"}" | tok)
[ -n "$PAT_T" ] && ok "患者登录 token 获取成功" || { bad "患者登录失败"; exit 1; }

echo "== 3. 患者档案 =="
curl -s $API/patient/v1/profile -H "Authorization: Bearer $PAT_T" | grep -q '"name":"王丽"' && ok "档案返回王丽" || bad "档案异常"

echo "== 4. 排尿日记提交 =="
RID=$(curl -s -X POST $API/patient/v1/diary/urination-records -H "Authorization: Bearer $PAT_T" -H "Content-Type: application/json" -d '{"time":"2026-12-13 10:00","water":250,"urine":300,"catheter":150,"leak":0}' | grep -oE '"data":[0-9]+' | grep -oE '[0-9]+')
[ -n "$RID" ] && ok "记录ID=$RID" || bad "提交失败"
curl -s "$API/patient/v1/diary/records" -H "Authorization: Bearer $PAT_T" | grep -q '"type":"urine"' && ok "历史列表返回排尿记录" || bad "列表异常"
curl -s "$API/patient/v1/diary/records/$RID?type=urine" -H "Authorization: Bearer $PAT_T" | grep -q '排尿记录详情' && ok "详情页数据" || bad "详情异常"

echo "== 5. 医生短信登录 =="
curl -s -X POST $API/admin/v1/auth/sms-code -H "Content-Type: application/json" -d '{"phone":"13800138000","scene":"LOGIN"}' > /dev/null
sleep 1
DCODE=$(lastcode "138\*\*\*\*8000")
DR_T=$(curl -s -X POST $API/admin/v1/auth/login/sms -H "Content-Type: application/json" -d "{\"phone\":\"13800138000\",\"smsCode\":\"$DCODE\"}" | tok)
[ -n "$DR_T" ] && ok "医生登录成功" || { bad "医生登录失败"; exit 1; }

echo "== 6. 医生工作台 =="
curl -s $API/doctor/v1/workbench/summary -H "Authorization: Bearer $DR_T" | grep -q '"doctorName":"陈医生"' && ok "摘要含陈医生" || bad "摘要异常"

echo "== 7. 医生建分类与项目 =="
# 固定名称分类，避免每次运行产生"盆底治疗-<时间戳>"类脏数据（历史脏数据 2026-12-16 已停用清理）
QSQL="docker exec pelvic_mysql mysql -uroot -p\"\$(grep MYSQL_ROOT_PASSWORD /opt/pelvic-rehab/.env | cut -d= -f2)\" --default-character-set=utf8mb4 pelvic_rehab -N"
CAT_ID=$(eval "$QSQL -e \"SELECT 分类ID FROM treatment_item_category WHERE 分类名称='冒烟测试分类' LIMIT 1\"" 2>/dev/null)
if [ -n "$CAT_ID" ]; then
  # 复用：上次运行结束时已停用，本次先恢复启用
  eval "$QSQL -e \"UPDATE treatment_item_category SET 是否启用=1 WHERE 分类ID=$CAT_ID\"" > /dev/null 2>&1
  ok "分类ID=$CAT_ID（复用）"
else
  CAT_ID=$(curl -s -X POST $API/doctor/v1/appointment/item-categories -H "Authorization: Bearer $DR_T" -H "Content-Type: application/json" -d '{"name":"冒烟测试分类"}' | grep -oE '"data":[0-9]+' | grep -oE '[0-9]+')
  [ -n "$CAT_ID" ] && ok "分类ID=$CAT_ID（新建）" || { bad "建分类失败"; exit 1; }
fi
ITEM_ID=$(eval "$QSQL -e \"SELECT 项目ID FROM treatment_item WHERE 分类ID=$CAT_ID AND 项目名称='冒烟测试项目' LIMIT 1\"" 2>/dev/null)
if [ -n "$ITEM_ID" ]; then
  eval "$QSQL -e \"UPDATE treatment_item SET 是否启用=1 WHERE 项目ID=$ITEM_ID\"" > /dev/null 2>&1
  ok "项目ID=$ITEM_ID（复用）"
else
  ITEM_ID=$(curl -s -X POST $API/doctor/v1/appointment/items -H "Authorization: Bearer $DR_T" -H "Content-Type: application/json" -d "{\"categoryId\":$CAT_ID,\"name\":\"冒烟测试项目\",\"durationMinutes\":20,\"reservationType\":\"单独预约\",\"capacity\":1}" | grep -oE '"data":[0-9]+' | grep -oE '[0-9]+')
  [ -n "$ITEM_ID" ] && ok "项目ID=$ITEM_ID（新建）" || { bad "建项目失败"; exit 1; }
fi

echo "== 8. 开放预约日 + 患者查时段 =="
# 预约日期动态取「后天」：固定日期会随天数推移变过去、且该日 09:00 时段被历史预约占满
# （已预约人数=可预约人数=1 不退名额），导致预约链路 5 项失败；见 HANDOFF.md 2026-12-17 运维排查
DATE=$(date -d "+2 days" +%F)
curl -s -X POST $API/doctor/v1/schedule/open-day -H "Authorization: Bearer $DR_T" -H "Content-Type: application/json" -d "{\"date\":\"$DATE\"}" | grep -q '"code":0' && ok "开放 $DATE" || bad "开放失败"
curl -s "$API/patient/v1/appointment/slots?itemId=$ITEM_ID&date=$DATE" -H "Authorization: Bearer $PAT_T" | grep -q '"open":true' && ok "时段查询 open=true" || bad "时段异常"
# 从已物化的时段里取一个未约满的（同日重复执行时自动顺延到下一个时段）
SST=$(eval "$QSQL -e \"SELECT TIME_FORMAT(开始时间,'%H:%i') FROM appointment_slot WHERE 项目ID=$ITEM_ID AND 开始时间 >= '$DATE 00:00:00' AND 开始时间 < DATE_ADD('$DATE 00:00:00', INTERVAL 1 DAY) AND 已预约人数 < 可预约人数 AND 时段状态='开放' ORDER BY 开始时间 LIMIT 1\"" 2>/dev/null)
[ -n "$SST" ] && echo "  取时段: $DATE $SST" || bad "未找到可用时段"

echo "== 9. 患者预约 =="
APPT_ID=$(curl -s -X POST $API/patient/v1/appointment -H "Authorization: Bearer $PAT_T" -H "Content-Type: application/json" -d "{\"itemId\":$ITEM_ID,\"date\":\"$DATE\",\"startTime\":\"$SST\",\"area\":\"东津院区\"}" | grep -oE '"data":[0-9]+' | grep -oE '[0-9]+')
[ -n "$APPT_ID" ] && ok "预约ID=$APPT_ID（$DATE $SST）" || bad "预约失败"
curl -s $API/patient/v1/appointment/mine -H "Authorization: Bearer $PAT_T" | grep -q '"status":"待就诊"' && ok "我的预约含待就诊" || bad "我的预约异常"

echo "== 10. 二维码令牌与医生核销 =="
QR=$(curl -s $API/patient/v1/appointment/$APPT_ID/qr-token -H "Authorization: Bearer $PAT_T" | grep -oE '"token":"[^"]+"' | sed -E 's/.*:"([^"]+)"/\1/')
[ -n "$QR" ] && ok "令牌获取成功" || bad "令牌失败"
curl -s -X POST $API/doctor/v1/appointments/verify-by-token -H "Authorization: Bearer $DR_T" -H "Content-Type: application/json" -d "{\"qrToken\":\"$QR\"}" | grep -q '"code":0' && ok "按令牌核销成功" || bad "核销失败"
curl -s $API/patient/v1/appointment/mine -H "Authorization: Bearer $PAT_T" | grep -q '"status":"已核销"' && ok "状态已变已核销" || bad "状态未更新"

echo "== 11. 消息与预警闭环 =="
NOTIF_N=$(docker exec pelvic_mysql mysql -uroot -p"$(grep MYSQL_ROOT_PASSWORD /opt/pelvic-rehab/.env | cut -d= -f2)" --default-character-set=utf8mb4 -N -e "SELECT COUNT(*) FROM pelvic_rehab.notification WHERE 预约ID = $APPT_ID" 2>/dev/null)
[ "$NOTIF_N" = "1" ] && ok "预约提醒通知已落库（计划发送时间=就诊前30分钟，设计如此）" || bad "预约通知缺失"
# 预警闭环：种一条规则（饮水量>=300 提示）→ 提交饮水 300 的排尿记录 → alert + 异常提醒通知（计划时间=NOW，立即可见）
docker exec pelvic_mysql mysql -uroot -p"$(grep MYSQL_ROOT_PASSWORD /opt/pelvic-rehab/.env | cut -d= -f2)" --default-character-set=utf8mb4 pelvic_rehab -e "INSERT INTO alert_rule (规则名称, 指标类型, 比较条件, 阈值, 统计窗口分钟, 预警级别, 是否启用) SELECT '饮水量超标测试','饮水量','>=',300,0,'提示',1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM alert_rule WHERE 规则名称='饮水量超标测试')" 2>/dev/null
curl -s -X POST $API/patient/v1/diary/urination-records -H "Authorization: Bearer $PAT_T" -H "Content-Type: application/json" -d '{"time":"2026-12-13 11:00","water":300,"urine":0,"catheter":0,"leak":0}' | grep -q '"code":0' && ok "预警触发记录提交成功" || bad "预警提交失败"
curl -s $API/patient/v1/messages -H "Authorization: Bearer $PAT_T" | grep -q '"type":"异常提醒"' && ok "患者消息含异常提醒（预警闭环）" || bad "异常提醒消息缺失"
curl -s $API/doctor/v1/messages/unread-count -H "Authorization: Bearer $DR_T" | grep -q '"code":0' && ok "未读数接口正常（待发送不计入，符合设计）" || bad "未读数异常"

echo "== 12. 医生患者管理与统计 =="
curl -s "$API/doctor/v1/patients?name=%E7%8E%8B%E4%B8%BD" -H "Authorization: Bearer $DR_T" | grep -q '"name":"王丽"' && ok "患者列表查到王丽" || bad "患者列表异常"
curl -s $API/doctor/v1/patients/3 -H "Authorization: Bearer $DR_T" | grep -q '"basic"' && ok "患者详情返回三组字段" || bad "详情异常"
curl -s $API/patient/v1/training/stats -H "Authorization: Bearer $PAT_T" | grep -q '"days"' && ok "训练统计接口正常" || bad "统计异常"
curl -s $API/patient/v1/assessment/scales -H "Authorization: Bearer $PAT_T" | grep -q '"code":0' && ok "量表列表接口正常" || bad "量表列表异常"

echo "== 13. 冒烟数据收敛（停用冒烟分类与项目，避免污染患者端预约项目列表） =="
eval "$QSQL -e \"UPDATE treatment_item_category SET 是否启用=0 WHERE 分类名称='冒烟测试分类'; UPDATE treatment_item ti JOIN treatment_item_category tc ON ti.分类ID=tc.分类ID SET ti.是否启用=0 WHERE tc.分类名称='冒烟测试分类';\"" > /dev/null 2>&1 && ok "已停用冒烟分类与项目（预约/时段历史保留）" || bad "停用失败"

echo ""
echo "======== 冒烟结果: 通过 $PASS / 失败 $FAIL ========"
