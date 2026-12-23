# -*- coding: utf-8 -*-
# TASK_BOARD #20/#21 self-test against test server 8.138.170.238
import json, subprocess, time, hmac, hashlib, base64, urllib.request, urllib.error

urllib.request.install_opener(urllib.request.build_opener(urllib.request.ProxyHandler({})))
BASE = "http://8.138.170.238:8080/api/patient/v1"
APPID = "wx1cc320d739ede7a5"
HMAC_KEY = "pelvic-rehab-hmac-key-2026"
results = []

def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + ((" | " + str(detail)[:180]) if detail else ""))

def http(path, data=None, token=None):
    req = urllib.request.Request(BASE + path, data=json.dumps(data).encode() if data is not None else None,
                                 headers={"Content-Type": "application/json"})
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        r = urllib.request.urlopen(req, timeout=30)
        return r.status, json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode("utf-8"))

def ssh(cmd):
    return subprocess.run(["ssh", "root@8.138.170.238", cmd], capture_output=True, text=True, timeout=180).stdout.strip()

def ssh_raw(cmd):
    return subprocess.run(["ssh", "root@8.138.170.238", cmd], capture_output=True, timeout=180).stdout

MYSQL_PW = ssh_raw("grep -oP '(?<=^MYSQL_ROOT_PASSWORD=).*' /opt/pelvic-rehab/.env").decode().strip()

def sql(q):
    esc = q.replace("\\", "\\\\").replace('"', '\\"')
    return ssh_raw('docker exec pelvic_mysql mysql -uroot -p%s --default-character-set=utf8mb4 pelvic_rehab -N -e "%s" 2>/dev/null' % (MYSQL_PW, esc)).decode("utf-8", errors="replace").strip()

def read_sms(last=60):
    raw = ssh_raw("docker logs --since %ds pelvic_app 2>&1 | tail -40" % last)
    text = raw.decode("utf-8", errors="replace")
    import re
    m = re.findall(r"验证码[:：]\s*(\d{6})", text)
    return m[-1] if m else None

def send_sms(phone, scene, tries=20):
    for i in range(tries):
        st, body = http("/auth/sms-code", {"phone": phone, "scene": scene})
        if body.get("code") == 0:
            time.sleep(2)
            c = read_sms(30)
            if c:
                return c
        elif "频繁" in str(body.get("message", "")):
            time.sleep(5)
            continue
        else:
            return None
        time.sleep(2)
    return None

def make_bind_token(openid):
    exp = int(time.time()) + 600
    payload = "%s|%s|%d" % (openid, APPID, exp)
    sig = hmac.new(HMAC_KEY.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return base64.urlsafe_b64encode(payload.encode()).decode().rstrip("=") + "." + sig

def sha256(s):
    return hashlib.sha256(s.encode()).hexdigest()

def login(phone, code):
    st, body = http("/auth/login/sms", {"phone": phone, "smsCode": code})
    if body.get("code") == 0:
        return body["data"]["accessToken"]
    return None

def account_id(token):
    st, body = http("/auth/session", None, token)
    return body["data"]["accountId"] if body.get("code") == 0 else None

WANGLI, ZHANGWEI = "13700137000", "13700137001"
import random
def new_no():
    return "183" + "".join(random.choice("0123456789") for _ in range(8))
C, D, E = new_no(), new_no(), new_no()
while len({C, D, E}) < 3:
    C, D, E = new_no(), new_no(), new_no()

# ---------- 1. sms-code scene ----------
st, b = http("/auth/sms-code", {"phone": "13700137000", "scene": "BAD_SCENE"})
check("sms-code invalid scene -> 400", b.get("code") == 400, b.get("message"))
st, b = http("/auth/sms-code", {"phone": "12345"})
check("sms-code invalid phone -> 400", b.get("code") == 400, b.get("message"))
code_C = send_sms(C, None)  # scene omitted -> default LOGIN
check("sms-code scene omitted -> default LOGIN ok", code_C is not None, code_C)

# ---------- 2. bind-phone mode 1: merge into Wang Li ----------
bt1 = make_bind_token("test-openid-merge-1")
st, b = http("/auth/bind-phone", {"phone": WANGLI, "smsCode": "000000", "bindToken": bt1})
check("bind-phone wrong sms -> 400", b.get("code") == 400, b.get("message"))
st, b = http("/auth/bind-phone", {"phone": WANGLI, "smsCode": "123456", "bindToken": "bad.token.xx"})
check("bind-phone bad bindToken -> 400", b.get("code") == 400, b.get("message"))
code_M = send_sms(WANGLI, "BIND_PHONE")
st, b = http("/auth/bind-phone", {"phone": WANGLI, "smsCode": code_M, "bindToken": bt1})
ok = st == 200 and b.get("code") == 0 and b["data"].get("merged") is True and b["data"].get("accessToken")
check("bind-phone mode1 merge into existing -> merged=true + token", ok, {k: b.get("data", {}).get(k) for k in ("merged", "hasPatientProfile")})
wangli_token = b["data"].get("accessToken") if ok else None
st, b = http("/auth/bind-phone", {"phone": WANGLI, "smsCode": code_M, "bindToken": bt1})
check("bindToken replay -> 400 token used", b.get("code") == 400, b.get("message"))

# ---------- 3. mode 2 rebind: occupied reject (Zhang Wei token -> Wang Li phone) ----------
code_Z = send_sms(ZHANGWEI, "LOGIN")
z_token = login(ZHANGWEI, code_Z)
z_id = account_id(z_token)
check("Zhang Wei login ok", z_token is not None, "accountId=%s" % z_id)
code_O = send_sms(WANGLI, "BIND_PHONE")
st, b = http("/auth/bind-phone", {"phone": WANGLI, "smsCode": code_O}, z_token)
check("rebind to occupied phone -> 400", b.get("code") == 400 and "无法换绑" in str(b.get("message")), b.get("message"))
time.sleep(1)
err = sql("SELECT COUNT(1) FROM sys_error_log WHERE 请求地址 LIKE '%bind-phone' AND 错误消息 LIKE '%占用%' AND 操作账号ID={}".format(z_id))
check("occupied reject -> sys_error_log row", err.strip() == "1", err)

# ---------- 4. mode 2 rebind: change phone (C -> D) ----------
c_token = login(C, code_C)
c_id = account_id(c_token)
check("disposable account C login ok", c_token is not None, "accountId=%s" % c_id)
code_D = send_sms(D, "BIND_PHONE")
st, b = http("/auth/bind-phone", {"phone": D, "smsCode": code_D}, c_token)
ok = st == 200 and b.get("code") == 0 and b["data"].get("accessToken") and b["data"].get("merged") is not True
check("rebind change phone C->D -> new token", ok, {k: b.get("data", {}).get(k) for k in ("merged", "hasPatientProfile")})
d_token = b["data"].get("accessToken") if ok else None
check("rebind keeps same account", account_id(d_token) == c_id, account_id(d_token))
code_D2 = send_sms(D, "LOGIN")
d2_token = login(D, code_D2)
check("login/sms with new phone D -> same account", account_id(d2_token) == c_id, account_id(d2_token))

# ---------- 5. POST /profile: CREATE on disposable D-account ----------
st, b = http("/profile", {"name": "TestC", "gender": "女", "birthday": "1990-01-01"}, d2_token)
check("profile CREATE on new account -> 0", st == 200 and b.get("code") == 0, b)
act = sql("SELECT 操作类型 FROM sys_operate_log WHERE 操作账号ID=%s ORDER BY 日志ID DESC LIMIT 1" % c_id)
check("operate log action=CREATE", act.strip() == "CREATE", act)

# ---------- 6. POST /profile: UPDATE on Zhang Wei (no more 'profile exists') ----------
st, b = http("/profile", None, z_token)
zw = b.get("data") if b.get("code") == 0 else {}
st, b = http("/profile", {"name": zw.get("name"), "gender": zw.get("gender"),
                          "birthday": (zw.get("birthYearMonth") or "1990-01") + "-01",
                          "height": zw.get("heightCm"), "weight": zw.get("weightKg")}, z_token)
check("profile UPDATE on existing -> 0 (no reject)", st == 200 and b.get("code") == 0, b)
act = sql("SELECT 操作类型 FROM sys_operate_log WHERE 操作账号ID=%s ORDER BY 日志ID DESC LIMIT 1" % z_id)
check("operate log action=UPDATE", act.strip() == "UPDATE", act)

# ---------- 7. temp wechat account fixture (no phone, no profile) ----------
ts = int(time.time() * 1000)
sql("INSERT INTO account (账号编号,昵称,账号状态,注册来源) VALUES ('ACC%d','WechatUser','NORMAL','MINI_PROGRAM')" % ts)
temp_id = int(sql("SELECT 账号ID FROM account WHERE 账号编号='ACC%d'" % ts))
TEMP_TOKEN = "temptoken-" + str(ts)
sql("INSERT INTO account_identity (账号ID,身份类型,身份提供方,小程序AppID,身份值密文或标识,身份查询哈希,验证时间,绑定状态) VALUES (%d,'WECHAT_OPENID','WECHAT','%s','x','%s',NOW(),'有效')" % (temp_id, APPID, sha256("test-openid-temp-1")))
sql("INSERT INTO auth_session (账号ID,客户端类型,平台,AccessToken哈希,RefreshToken哈希,过期时间) VALUES (%d,'MINI_PROGRAM','MINI_PATIENT','%s','%s',DATE_ADD(NOW(), INTERVAL 30 DAY))" % (temp_id, sha256(TEMP_TOKEN), sha256("r")))
st, b = http("/auth/session", None, TEMP_TOKEN)
check("temp account session works", b.get("code") == 0 and b["data"]["accountId"] == temp_id, b)

# ---------- 8. #21: POST /profile no-phone -> 400 ----------
st, b = http("/profile", {"name": "Temp", "gender": "女", "birthday": "1990-01-01"}, TEMP_TOKEN)
check("profile no-phone account -> 400", b.get("code") == 400 and "手机号绑定" in str(b.get("message")), b.get("message"))

# ---------- 9. mode 2 merge: temp account -> new phone E ----------
code_E = send_sms(E, "BIND_PHONE")
st, b = http("/auth/bind-phone", {"phone": E, "smsCode": code_E}, TEMP_TOKEN)
ok = st == 200 and b.get("code") == 0 and b["data"].get("merged") is False and b["data"].get("accessToken")
check("temp account merge into new phone E -> merged=false + token", ok, {k: b.get("data", {}).get(k) for k in ("merged", "hasPatientProfile")})
e_token = b["data"].get("accessToken") if ok else None
st2 = sql("SELECT 账号状态 FROM account WHERE 账号ID=%d" % temp_id)
check("old temp account -> CANCELLED", st2.strip() == "CANCELLED", st2)
st, b = http("/auth/session", None, TEMP_TOKEN)
check("old temp token -> HTTP 401", st == 401, (st, b.get("code")))
st, b = http("/auth/session", None, e_token)
check("merged target E token works", b.get("code") == 0, b)

# ---------- 10. regression: Wang Li token from merge works, phoneFull ----------
st, b = http("/profile", None, wangli_token)
ok = b.get("code") == 0 and b["data"].get("phoneFull") == WANGLI
check("regression: merged Wang Li token + phoneFull", ok, b["data"].get("phoneFull"))
st, b = http("/auth/bind-phone", {"phone": E, "smsCode": code_E})
check("bind-phone mode2 without token -> HTTP 401", st == 401, (st, b.get("code")))

# ---------- 11. cleanup test fixtures ----------
sql("DELETE FROM account_identity WHERE 身份查询哈希 IN ('%s','%s')" % (sha256("test-openid-merge-1"), sha256("test-openid-temp-1")))
sql("DELETE FROM auth_session WHERE 账号ID=%d" % temp_id)
sql("DELETE FROM sys_operate_log WHERE 操作账号ID=%d" % temp_id)
sql("DELETE FROM sys_error_log WHERE 操作账号ID=%d" % temp_id)
sql("DELETE FROM account WHERE 账号ID=%d" % temp_id)
left = sql("SELECT COUNT(1) FROM account WHERE 账号ID=%d" % temp_id)
check("cleanup temp fixture", left.strip() == "0", left)

fails = [n for n, ok in results if not ok]
print("\n==== %d/%d passed ====" % (len(results) - len(fails), len(results)))
if fails:
    print("FAILED:", fails)
